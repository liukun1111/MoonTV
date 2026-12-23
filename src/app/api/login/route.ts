import { NextRequest, NextResponse } from 'next/server';

import { getConfig } from '@/lib/config';
import { db } from '@/lib/db';
import { allowGuest } from '@/lib/guest';
import { createSession } from '@/lib/session';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const secret = process.env.PASSWORD;
  if (!secret)
    return NextResponse.json({ error: '请先配置站点密码' }, { status: 503 });
  const { mode, username, password } =
    (await req.json().catch(() => null)) ?? {};
  if (mode === 'guest') {
    if (
      !req.headers.get('content-type')?.startsWith('application/json') ||
      req.headers.get('sec-fetch-site') === 'cross-site' ||
      !allowGuest((await getConfig()).UserConfig.AllowRegister)
    )
      return NextResponse.json(
        { error: '本站未开放访客模式' },
        { status: 403 }
      );
    return createSession(req, undefined, 'guest');
  }
  const denied = () =>
    NextResponse.json({ error: '账号或密码错误' }, { status: 401 });
  if (typeof password !== 'string' || !password) return denied();
  const storage = process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage';
  if (storage === 'localstorage')
    return password === secret ? createSession(req) : denied();
  if (typeof username !== 'string' || !username) return denied();
  if (username === process.env.USERNAME)
    return password === secret
      ? createSession(req, username, 'owner')
      : denied();
  try {
    const config = await getConfig();
    const user = config.UserConfig.Users.find((u) => u.username === username);
    if (user?.banned) return denied();
    const version = await db.getUserVersion(username, password);
    if (!version) return denied();
    return await createSession(
      req,
      username,
      user?.role === 'admin' ? 'admin' : 'user',
      version
    );
  } catch {
    return NextResponse.json(
      { error: '暂时无法连接账号服务，请稍后重试' },
      { status: 503 }
    );
  }
}
