import { NextRequest, NextResponse } from 'next/server';

import { getAuthInfoFromCookie } from '@/lib/auth';
import { isGuestPoster } from '@/lib/proxy';

export const runtime = 'edge';

const redirectStatuses = new Set([301, 302, 303, 307, 308]);
const maxGuestRedirects = 2;

// OrionTV 兼容接口
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');

  if (!imageUrl) {
    return NextResponse.json({ error: 'Missing image URL' }, { status: 400 });
  }

  const guest = getAuthInfoFromCookie(request)?.role === 'guest';
  try {
    let url = imageUrl;
    let imageResponse: Response;
    // Workers 不支持 redirect: 'error'。访客每次请求前都要验证目标图床。
    for (let redirects = 0; ; redirects++) {
      if (guest && !isGuestPoster(url))
        return NextResponse.json(
          { error: '访客仅可代理豆瓣封面' },
          { status: 403 }
        );

      imageResponse = await fetch(url, {
        redirect: guest ? 'manual' : 'follow',
        headers: {
          Referer: 'https://movie.douban.com/',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
        },
      });
      if (!guest || !redirectStatuses.has(imageResponse.status)) break;

      const location = imageResponse.headers.get('location');
      await imageResponse.body?.cancel();
      if (!location || redirects >= maxGuestRedirects)
        return NextResponse.json({ error: '无效的封面跳转' }, { status: 502 });
      url = new URL(location, url).href;
    }

    if (!imageResponse.ok) {
      return NextResponse.json(
        { error: imageResponse.statusText },
        { status: imageResponse.status }
      );
    }

    const contentType = imageResponse.headers.get('content-type');

    if (
      guest &&
      !/^image\/(jpeg|png|gif|webp|avif)(;|$)/i.test(contentType || '')
    )
      return NextResponse.json({ error: '不支持的图片类型' }, { status: 415 });

    if (!imageResponse.body) {
      return NextResponse.json(
        { error: 'Image response has no body' },
        { status: 500 }
      );
    }

    // 创建响应头
    const headers = new Headers();
    if (contentType) {
      headers.set('Content-Type', contentType);
    }

    // 设置缓存头（可选）
    headers.set('Cache-Control', 'public, max-age=15720000, s-maxage=15720000'); // 缓存半年
    headers.set('CDN-Cache-Control', 'public, s-maxage=15720000');
    headers.set('Vercel-CDN-Cache-Control', 'public, s-maxage=15720000');

    // 直接返回图片流
    return new Response(imageResponse.body, {
      status: 200,
      headers,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Error fetching image' },
      { status: 500 }
    );
  }
}
