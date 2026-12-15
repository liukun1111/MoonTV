import { getD1Database } from './d1.db';

export function requiresEmail() {
  return process.env.REQUIRE_EMAIL_VERIFICATION === 'true';
}

export function normalizeEmail(value: unknown) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 &&
    /^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
      email
    )
    ? email
    : null;
}

function mailConfig() {
  const account = process.env.CF_EMAIL_ACCOUNT_ID;
  const token = process.env.CF_EMAIL_TOKEN;
  const from = normalizeEmail(process.env.CF_EMAIL_FROM);
  if (
    process.env.NEXT_PUBLIC_STORAGE_TYPE !== 'd1' ||
    !process.env.PASSWORD ||
    !account ||
    !/^[0-9a-f]{32}$/i.test(account) ||
    !token ||
    !from
  )
    throw new Error('邮箱验证服务尚未配置');
  return { account, token, from };
}

async function digest(...parts: string[]) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(process.env.PASSWORD),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signed = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(JSON.stringify(['registration-v1', ...parts]))
  );
  return btoa(String.fromCharCode(...Array.from(new Uint8Array(signed))));
}

function randomCode() {
  const sample = new Uint32Array(1);
  do crypto.getRandomValues(sample);
  while (sample[0] >= 4294000000);
  return String(sample[0] % 1000000).padStart(6, '0');
}

async function reserve(bucket: string, limit: number) {
  const result = await getD1Database()
    .prepare(
      `
    INSERT INTO registration_limits(bucket, count, expires_at)
    VALUES (?, 1, unixepoch() + 3600)
    ON CONFLICT(bucket) DO UPDATE SET count = count + 1 WHERE count < ?
  `
    )
    .bind(bucket, limit)
    .run();
  return result.meta.changes === 1;
}

export async function sendRegistrationCode(email: string, ip: string) {
  const { account, token, from } = mailConfig();
  const db = getD1Database();
  const recipient = await digest('email', email);
  const code = randomCode();
  const hash = await digest('code', email, code);
  // 清除过期数据。限额不随验证码消费、重发或发信失败而重置。
  await db.batch([
    db.prepare(
      'DELETE FROM registration_limits WHERE expires_at <= unixepoch()'
    ),
    db.prepare(
      'DELETE FROM registration_codes WHERE sent_at <= unixepoch() - 600'
    ),
  ]);
  if (
    !(await reserve(await digest('ip', ip), 10)) ||
    !(await reserve(recipient, 5))
  )
    return false;
  const result = await db
    .prepare(
      `
    INSERT INTO registration_codes(recipient,digest,sent_at) VALUES (?,?,unixepoch())
    ON CONFLICT(recipient) DO UPDATE SET digest=excluded.digest, sent_at=excluded.sent_at, attempts=0
    WHERE sent_at <= unixepoch() - 60
  `
    )
    .bind(recipient, hash)
    .run();
  if (!result.meta.changes) return false;
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${account}/email/sending/send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: email,
          subject: 'MoonTV 注册验证码',
          text: `你的注册验证码是 ${code}，10 分钟内有效。请勿转发。如果不是你本人操作，请忽略此邮件。`,
        }),
        signal: AbortSignal.timeout(10000),
      }
    );
    const data = await response.json();
    if (
      !response.ok ||
      !data.success ||
      !(
        data.result?.delivered?.includes(email) ||
        data.result?.queued?.includes(email)
      )
    )
      throw new Error('邮件发送失败');
    return true;
  } catch (error) {
    await db
      .prepare('DELETE FROM registration_codes WHERE recipient=? AND digest=?')
      .bind(recipient, hash)
      .run();
    throw error;
  }
}

export async function consumeRegistrationCode(email: string, code: unknown) {
  mailConfig();
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return false;
  const db = getD1Database();
  const recipient = await digest('email', email);
  const hash = await digest('code', email, code);
  // D1 batch 在同一事务中计错并消费，两个并发请求只会有一个删除成功。
  const [, used] = await db.batch([
    db
      .prepare(
        `UPDATE registration_codes SET attempts=attempts+1
      WHERE recipient=? AND digest<>? AND attempts<5`
      )
      .bind(recipient, hash),
    db
      .prepare(
        `DELETE FROM registration_codes WHERE recipient=? AND digest=?
      AND attempts<5 AND sent_at>unixepoch()-600`
      )
      .bind(recipient, hash),
  ]);
  return used.meta.changes === 1;
}
