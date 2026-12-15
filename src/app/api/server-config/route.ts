/* eslint-disable no-console */

import { NextResponse } from 'next/server';

import { getConfig } from '@/lib/config';

export const runtime = 'edge';

export const dynamic = 'force-dynamic';
export async function GET() {
  const config = await getConfig();
  const result = {
    AllowRegister:
      (process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage') !==
        'localstorage' && config.UserConfig.AllowRegister,
    SiteName: config.SiteConfig.SiteName,
    StorageType: process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage',
  };
  return NextResponse.json(result, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
