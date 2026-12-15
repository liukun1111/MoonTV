import { NextRequest, NextResponse } from 'next/server';

import { getConfig } from '@/lib/config';
import { db } from '@/lib/db';
import { DuplicateUser, validPassword, validUsername } from '@/lib/password';
import {
  consumeRegistrationCode,
  normalizeEmail,
  requiresEmail,
} from '@/lib/registration-email';
import { createSession } from '@/lib/session';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const fail = (error: string, status = 400) =>
    NextResponse.json({ error }, { status });
  const storage = process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage';
  if (storage === 'localstorage') return fail('本地模式不支持注册', 403);
  if (!process.env.PASSWORD) return fail('请先配置站点密码', 503);
  const { username, password, email, code } =
    (await req.json().catch(() => null)) ?? {};
  if (typeof username !== 'string' || !validUsername(username))
    return fail('用户名应为 2–32 位文字、数字、下划线或短横线');
  if (!validPassword(password)) return fail('密码长度应为 8–128 位');
  try {
    const config = await getConfig();
    if (!config.UserConfig.AllowRegister) return fail('当前未开放注册', 403);
    if (
      username === process.env.USERNAME ||
      config.UserConfig.Users.some((u) => u.username === username) ||
      (await db.checkUserExist(username))
    )
      return fail('用户名已被使用', 409);
    // 账号以存储层为准，避免并发注册覆盖管理员配置。
    let verifiedEmail: string | undefined;
    if (requiresEmail()) {
      const address = normalizeEmail(email);
      if (!address || !(await consumeRegistrationCode(address, code)))
        return fail('邮箱或验证码不正确，请检查或重新获取');
      verifiedEmail = address;
    }
    await db.registerUser(username, password, verifiedEmail);
    const version = await db.getUserVersion(username);
    if (!version) return fail('请重新登录', 401);
    return await createSession(req, username, 'user', version);
  } catch (error) {
    if (error instanceof DuplicateUser)
      return fail('用户名或邮箱已被使用', 409);
    return fail('注册服务暂时不可用，请稍后重试', 503);
  }
}
