import { NextRequest, NextResponse } from 'next/server';

import { getConfig } from '@/lib/config';
import {
  normalizeEmail,
  requiresEmail,
  sendRegistrationCode,
} from '@/lib/registration-email';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const fail = (error: string, status: number) =>
    NextResponse.json({ error }, { status });
  if (!requiresEmail() || process.env.NEXT_PUBLIC_STORAGE_TYPE !== 'd1')
    return fail('未启用邮箱验证', 403);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return fail('请求格式错误', 415);
  const data = await req.json().catch(() => null);
  const email = normalizeEmail(data?.email);
  if (!email) return fail('请填写有效邮箱', 400);
  try {
    const config = await getConfig();
    if (!config.UserConfig.AllowRegister) return fail('当前未开放注册', 403);
    const sent = await sendRegistrationCode(
      email,
      req.headers.get('cf-connecting-ip') || 'unknown'
    );
    if (!sent) return fail('请求过于频繁，请稍后重试', 429);
    return NextResponse.json({ ok: true });
  } catch {
    return fail('验证码发送失败，请稍后重试或联系站长', 503);
  }
}
