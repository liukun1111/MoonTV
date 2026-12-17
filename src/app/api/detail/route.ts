import { NextResponse } from 'next/server';

import { getAvailableApiSites, getCacheTime } from '@/lib/config';
import { getDetailFromApi } from '@/lib/downstream';
import { getSection, resultHeaders, unavailable } from '@/lib/section.server';
import { isAdult } from '@/lib/yellow';

export const runtime = 'edge';

export async function GET(request: Request) {
  const section = await getSection(request);
  if (!section) return unavailable();
  const { adult } = section;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const sourceCode = searchParams.get('source');

  if (!id || !sourceCode) {
    return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
  }

  if (!/^[\w-]+$/.test(id)) {
    return NextResponse.json({ error: '无效的视频ID格式' }, { status: 400 });
  }

  try {
    const apiSites = await getAvailableApiSites();
    const apiSite = apiSites.find((site) => site.key === sourceCode);

    if (!apiSite) {
      return NextResponse.json({ error: '无效的API来源' }, { status: 400 });
    }

    const result = await getDetailFromApi(apiSite, id);
    if (isAdult(result) !== adult)
      return NextResponse.json({ error: '未找到结果' }, { status: 404 });
    const cacheTime = await getCacheTime();

    return NextResponse.json(result, {
      headers: resultHeaders(adult, cacheTime),
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
