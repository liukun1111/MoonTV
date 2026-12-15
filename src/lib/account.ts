import type { NextRequest } from 'next/server';

import { getAuthInfoFromCookie } from './auth';
import { getConfig } from './config';
import { db } from './db';
import { validSession } from './session';

// 只在服务端 API 查询账号状态，避免 Edge 中间件连接 TCP Redis。
export async function getActiveAccount(request: NextRequest) {
  const secret = process.env.PASSWORD;
  if (
    !secret ||
    (process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage') ===
      'localstorage' ||
    !(await validSession(request, secret, false))
  )
    return null;
  const profile = getAuthInfoFromCookie(request);
  if (!profile?.username) return null;
  if (profile.role === 'owner')
    return profile.username === process.env.USERNAME ? profile : null;
  if (!profile.version || profile.username === process.env.USERNAME)
    return null;
  const [version, config] = await Promise.all([
    db.getUserVersion(profile.username),
    getConfig(),
  ]);
  if (
    version !== profile.version ||
    config.UserConfig.Users.some(
      (user) => user.username === profile.username && user.banned
    )
  )
    return null;
  return profile;
}
