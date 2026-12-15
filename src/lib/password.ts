// Web Crypto 同时支持 Node 和 Edge。Cloudflare Workers 的 PBKDF2 上限为 100000。
const prefix = 'pbkdf2-sha256';
const encoder = new TextEncoder();

function base64(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...Array.from(bytes)));
}

async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
      key,
      256
    )
  );
}

export function validUsername(name: string) {
  return /^[\p{L}\p{N}_-]{2,32}$/u.test(name);
}

export function validPassword(password: unknown): password is string {
  return (
    typeof password === 'string' &&
    password.trim().length >= 8 &&
    password.length <= 128
  );
}

export async function hashPassword(password: string) {
  const iterations =
    process.env.NEXT_PUBLIC_STORAGE_TYPE === 'd1' ? 100000 : 600000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return [
    prefix,
    iterations,
    base64(salt),
    base64(await derive(password, salt, iterations)),
  ].join('$');
}

export async function verifyPassword(password: string, stored: string) {
  if (!stored.startsWith(prefix + '$')) return password === stored;
  const [, count, salt, digest] = stored.split('$');
  if (!['100000', '600000'].includes(count) || !salt || !digest) return false;
  const actual = base64(
    await derive(
      password,
      Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)),
      Number(count)
    )
  );
  if (actual.length !== digest.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++)
    diff |= actual.charCodeAt(i) ^ digest.charCodeAt(i);
  return diff === 0;
}

export class DuplicateUser extends Error {}

// 版本只取随机盐，密码修改和同名重建都会产生新的版本。旧明文账号改密后自动切换。
export async function credentialVersion(stored: string, password?: string) {
  if (password !== undefined && !(await verifyPassword(password, stored)))
    return null;
  return stored.startsWith(prefix + '$')
    ? stored.split('$')[2] || null
    : 'legacy';
}
