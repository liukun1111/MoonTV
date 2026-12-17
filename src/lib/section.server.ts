import { NextResponse } from 'next/server';

import { getConfig } from './config';

// 在已有的 source+id 键上分区，兼容现有 D1、Redis 和 Upstash 数据。
export const adultPrefix = '@adult/';

export async function getSection(request: Request) {
  const scope = new URL(request.url).searchParams.get('scope');
  const adult = scope === 'adult';
  if (scope !== null && scope !== 'main' && !adult) return null;
  if (adult && !(await getConfig()).SiteConfig.DisableYellowFilter) return null;
  return {
    adult,
    source(source: string) {
      if (!source || source.startsWith(adultPrefix) || source.includes('+'))
        return '';
      return adult ? adultPrefix + source : source;
    },
    entries<T>(all: Record<string, T>): Record<string, T> {
      return Object.fromEntries(
        Object.entries(all)
          .filter(([key]) => key.startsWith(adultPrefix) === adult)
          .map(([key, item]) => [
            adult ? key.slice(adultPrefix.length) : key,
            item,
          ])
      );
    },
  };
}

export function unavailable() {
  return NextResponse.json(
    { error: '分区不可用' },
    { status: 403, headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export function resultHeaders(
  adult: boolean,
  seconds: number
): Record<string, string> {
  if (adult) return { 'Cache-Control': 'private, no-store' };
  return {
    'Cache-Control': `public, max-age=${seconds}, s-maxage=${seconds}`,
    'CDN-Cache-Control': `public, s-maxage=${seconds}`,
    'Vercel-CDN-Cache-Control': `public, s-maxage=${seconds}`,
  };
}
