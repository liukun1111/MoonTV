/* eslint-disable no-console */

import { NextResponse } from 'next/server';

import { getConfig } from '@/lib/config';
import { allowGuest } from '@/lib/guest';
import { requiresEmail } from '@/lib/registration-email';

export const runtime = 'edge';

export const dynamic = 'force-dynamic';
export async function GET() {
  const config = await getConfig();
  const result = {
    AllowGuest: allowGuest(config.UserConfig.AllowRegister),
    AllowRegister:
      (process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage') !==
        'localstorage' && config.UserConfig.AllowRegister,
    RequireEmail: requiresEmail(),
    SiteName: config.SiteConfig.SiteName,
    StorageType: process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage',
  };
  return NextResponse.json(result, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
