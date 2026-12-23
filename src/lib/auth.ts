import type { NextRequest } from 'next/server';

export interface Profile {
  username?: string;
  role: 'owner' | 'admin' | 'user' | 'guest';
  timestamp: number;
  version?: string;
}

function parseProfile(value?: string): Profile | null {
  if (!value) return null;
  try {
    const data = JSON.parse(value);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

// NextRequest 已解码 Cookie。受保护路由先由 middleware 验证签名。
export function getAuthInfoFromCookie(request: NextRequest) {
  return parseProfile(request.cookies.get('auth')?.value);
}

export function getAuthInfoFromBrowserCookie() {
  if (typeof document === 'undefined') return null;
  const raw = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('auth='));
  try {
    return raw ? parseProfile(decodeURIComponent(raw.slice(5))) : null;
  } catch {
    return null;
  }
}
