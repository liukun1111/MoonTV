import { NextRequest, NextResponse } from 'next/server';

import { getAuthInfoFromCookie, Profile } from './auth';

const lifetime = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();

function key(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function payload(
  username: string | undefined,
  role: string,
  timestamp: number,
  version?: string
) {
  return encoder.encode(
    JSON.stringify(['moontv-v2', username, role, timestamp, version])
  );
}

export async function createSession(
  req: NextRequest,
  username?: string,
  role: Profile['role'] = 'user',
  version?: string
) {
  const secret = process.env.PASSWORD;
  if (!secret) throw new Error('尚未配置站点密码');
  const timestamp = Date.now();
  const signature = await crypto.subtle.sign(
    'HMAC',
    await key(secret),
    payload(username, role, timestamp, version)
  );
  const options = {
    path: '/',
    sameSite: 'lax' as const,
    maxAge: lifetime,
    secure:
      req.nextUrl.protocol === 'https:' ||
      req.headers.get('x-forwarded-proto') === 'https',
  };
  const response = NextResponse.json({ ok: true });
  // 页面仅需要展示信息。签名不可从浏览器脚本读取。
  response.cookies.set(
    'auth',
    JSON.stringify({ username, role, timestamp, version }),
    options
  );
  response.cookies.set(
    'session',
    btoa(String.fromCharCode(...Array.from(new Uint8Array(signature)))),
    { ...options, httpOnly: true }
  );
  return response;
}

export async function validSession(
  req: NextRequest,
  secret: string,
  local: boolean,
  acceptGuest = false
) {
  const auth = getAuthInfoFromCookie(req);
  const signature = req.cookies.get('session')?.value;
  if (
    !auth?.timestamp ||
    !auth.role ||
    !signature ||
    !Number.isSafeInteger(auth.timestamp)
  )
    return false;
  const age = Date.now() - auth.timestamp;
  if (age < 0 || age >= lifetime * 1000) return false;
  if (auth.role === 'guest') {
    if (
      !acceptGuest ||
      auth.username !== undefined ||
      auth.version !== undefined
    )
      return false;
  } else if (
    local
      ? auth.username !== undefined
      : typeof auth.username !== 'string' || !auth.username
  )
    return false;
  try {
    return await crypto.subtle.verify(
      'HMAC',
      await key(secret),
      Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)),
      payload(auth.username, auth.role, auth.timestamp, auth.version)
    );
  } catch {
    return false;
  }
}
