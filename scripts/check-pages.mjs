// 使用真实 Pages 构建产物和临时 D1，拦截所有外部请求，不向真实邮箱发信。
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const require = createRequire(import.meta.url);
const { Miniflare, Response } = createRequire(require.resolve('wrangler'))(
  'miniflare'
);
const root = resolve('.vercel/output/static/_worker.js');
const files = readdirSync(root, { recursive: true }).filter(
  (f) => f.endsWith('.js') && f !== 'index.js'
);
const mailbox = new Map();
const poster = readFileSync('public/art/road.webp');
const posterHost = 'https://img1.doubanio.com';
const posterUrl =
  'https://img3.doubanio.com/view/photo/m_ratio_poster/public/p1.webp';
const imageRequests = [];
const account = 'a'.repeat(32);
const options = {
  modulesRoot: root,
  modules: ['index.js', ...files].map((path) => ({
    type: 'ESModule',
    path: resolve(root, path),
  })),
  compatibilityDate: '2025-06-01',
  compatibilityFlags: ['nodejs_compat'],
  d1Databases: ['DB'],
  bindings: {
    USERNAME: 'owner',
    PASSWORD: randomUUID(),
    NEXT_PUBLIC_STORAGE_TYPE: 'd1',
    NEXT_PUBLIC_ENABLE_REGISTER: 'true',
    NEXT_PUBLIC_DISABLE_YELLOW_FILTER:
      process.env.NEXT_PUBLIC_DISABLE_YELLOW_FILTER || 'false',
    CF_EMAIL_FROM: 'sender@example.org',
    CF_EMAIL_ACCOUNT_ID: account,
    CF_EMAIL_TOKEN: randomUUID(),
  },
  outboundService: async (req) => {
    if (new URL(req.url).hostname !== 'api.cloudflare.com') {
      imageRequests.push(req.url);
      switch (req.url) {
        case posterUrl:
          return new Response(poster, {
            headers: { 'Content-Type': 'image/webp' },
          });
        case posterHost + '/moved':
          return Response.redirect(posterUrl, 302);
        case posterHost + '/external':
          return Response.redirect('https://example.org/cover.jpg', 302);
        case posterHost + '/loop':
          return Response.redirect(posterHost + '/loop', 307);
        case posterHost + '/html':
          return new Response('not an image', {
            headers: { 'Content-Type': 'text/html' },
          });
        default:
          throw new Error('Unexpected image fetch: ' + req.url);
      }
    }
    assert.equal(
      req.url,
      'https://api.cloudflare.com/client/v4/accounts/' +
        account +
        '/email/sending/send'
    );
    assert.equal(
      req.headers.get('authorization'),
      'Bearer ' + options.bindings.CF_EMAIL_TOKEN
    );
    const { to, text } = await req.json();
    mailbox.set(to, text.match(/\d{6}/)[0]);
    return Response.json({
      success: true,
      result: { queued: to.startsWith('bounce') ? [] : [to] },
    });
  },
};
const mf = new Miniflare(options);
async function request(path, body, status = 200) {
  const res = await mf.dispatchFetch('http://127.0.0.1/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.status !== status)
    assert.fail(
      path +
        ' got ' +
        res.status +
        ' expected ' +
        status +
        ' ' +
        (await res.text()).slice(0, 200)
    );
  return res;
}
const issue = (email, status) => request('register/code', { email }, status);
const register = (email, code, status, username = 'viewer') =>
  request(
    'register',
    { username, email, code, password: 'a-test-password' },
    status
  );
try {
  let db = await mf.getD1Database('DB');
  for (const file of readdirSync('migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    const sql = readFileSync('migrations/' + file, 'utf8').replace(
      /^--.*$/gm,
      ''
    );
    await db.batch(
      sql
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => db.prepare(s))
    );
  }
  // 访客不新建账号，只能读取内容。关闭入口后旧会话也失效。
  assert.equal(
    (await (await request('server-config')).json()).AllowGuest,
    true
  );
  const guest = await request('login', { mode: 'guest' });
  const cookie = guest.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const readAsGuest = (path, method = 'GET') =>
    mf.dispatchFetch('http://127.0.0.1/api/' + path, {
      method,
      headers: { cookie },
    });
  assert.equal((await readAsGuest('search')).status, 200);
  for (const path of [
    'favorites',
    'playrecords',
    'searchhistory',
    'skipconfigs',
    'admin/config',
  ]) {
    for (const method of ['GET', 'POST', 'DELETE'])
      assert.equal(
        (await readAsGuest(path, method)).status,
        401,
        path + ' ' + method
      );
  }
  assert.equal((await readAsGuest('change-password', 'POST')).status, 401);
  assert.equal(
    (await readAsGuest('image-proxy?url=https://example.org/cover.jpg')).status,
    403
  );
  // 使用真正的 workerd fetch，避免 Node 支持的 redirect 选项在 Pages 报错。
  const readPoster = (url) =>
    readAsGuest('image-proxy?url=' + encodeURIComponent(url));
  for (const url of [posterUrl, posterHost + '/moved']) {
    const result = await readPoster(url);
    assert.equal(result.status, 200, url);
    assert.equal(result.headers.get('content-type'), 'image/webp');
    assert.deepEqual(Buffer.from(await result.arrayBuffer()), poster);
  }
  assert.equal((await readPoster(posterHost + '/external')).status, 403);
  assert.deepEqual(imageRequests, [
    posterUrl,
    posterHost + '/moved',
    posterUrl,
    posterHost + '/external',
  ]);
  assert.equal((await readPoster(posterHost + '/loop')).status, 502);
  assert.equal((await readPoster(posterHost + '/html')).status, 415);
  console.log('PASS guest image proxy, safe redirects and content type checks');
  assert.equal(
    (await db.prepare('SELECT count(*) AS n FROM users').first()).n,
    0
  );
  await mf.setOptions({
    ...options,
    bindings: { ...options.bindings, ENABLE_GUEST: 'false' },
  });
  assert.equal(
    (await (await request('server-config')).json()).AllowGuest,
    false
  );
  await request('login', { mode: 'guest' }, 403);
  assert.equal((await readAsGuest('search')).status, 401);
  await mf.setOptions(options);
  console.log(
    'PASS signed guest session, no D1 account, access restrictions and guest shutdown'
  );
  const email = 'viewer@example.org';
  await issue(email, 403);
  const { stdout } = await promisify(execFile)(process.execPath, [
    'scripts/check-sync.mjs',
    (await mf.ready).href,
  ]);
  process.stdout.write(stdout);
  await mf.setOptions({
    ...options,
    bindings: { ...options.bindings, REQUIRE_EMAIL_VERIFICATION: 'true' },
  });
  assert.equal(
    (await (await request('server-config')).json()).RequireEmail,
    true
  );
  db = await mf.getD1Database('DB');
  await register(undefined, undefined, 400);
  await issue('bad-address', 400);
  await issue(email);
  await issue(email, 429);
  const code = mailbox.get(email);
  assert.match(code, /^\d{6}$/);
  await register('different@example.org', code, 400);
  const attempts = await Promise.all(
    ['account1', 'account2'].map((username) =>
      mf.dispatchFetch('http://127.0.0.1/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email: email.toUpperCase(),
          code,
          password: 'a-test-password',
        }),
      })
    )
  );
  assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 400]);
  await register(email, code, 400);
  await issue(email);
  await register(email, mailbox.get(email), 409);
  assert.equal(
    await db
      .prepare("SELECT username FROM users WHERE username='viewer'")
      .first(),
    null
  );
  const expired = 'expired@example.org';
  await issue(expired);
  await db
    .prepare('UPDATE registration_codes SET sent_at=unixepoch()-601')
    .run();
  await register(expired, mailbox.get(expired), 400);
  const locked = 'locked@example.org';
  await issue(locked);
  const correct = mailbox.get(locked);
  for (let i = 0; i < 5; i++)
    await register(locked, correct === '000000' ? '111111' : '000000', 400);
  await register(locked, correct, 400);
  const rejected = 'bounce@example.org';
  await issue(rejected, 503);
  await register(rejected, mailbox.get(rejected), 400);
  assert.equal(
    (await db.prepare('SELECT count(*) AS n FROM user_emails').first()).n,
    1
  );
  console.log(
    'PASS D1 email verification, cooldown, concurrent consumption, rollback, expiration, attempt limit and failed delivery'
  );
} finally {
  await mf.dispose();
}
