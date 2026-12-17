import { NextResponse } from 'next/server';

import { getCacheTime, getConfig } from '@/lib/config';
import { searchFromApi } from '@/lib/downstream';
import { getSection, resultHeaders, unavailable } from '@/lib/section.server';
import { isAdult } from '@/lib/yellow';

export const runtime = 'edge';

export async function GET(request: Request) {
  const section = await getSection(request);
  if (!section) return unavailable();
  const { adult } = section;
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) {
    const cacheTime = await getCacheTime();
    return NextResponse.json(
      { results: [] },
      {
        headers: resultHeaders(adult, cacheTime),
      }
    );
  }

  const config = await getConfig();
  const apiSites = config.SourceConfig.filter((site) => !site.disabled);
  const searchPromises = apiSites.map((site) => searchFromApi(site, query));

  try {
    const results = await Promise.all(searchPromises);
    const flattenedResults = results
      .flat()
      .filter((item) => isAdult(item) === adult);
    const cacheTime = await getCacheTime();

    return NextResponse.json(
      { results: flattenedResults },
      {
        headers: resultHeaders(adult, cacheTime),
      }
    );
  } catch (error) {
    return NextResponse.json({ error: '搜索失败' }, { status: 500 });
  }
}
