/** @jest-environment node */
/* eslint-env jest */

import { getConfig } from '@/lib/config';
import { getDetailFromApi, searchFromApi } from '@/lib/downstream';
import { getSection } from '@/lib/section.server';
import { isAdult } from '@/lib/yellow';

import { GET as detail } from '@/app/api/detail/route';
import { GET as one } from '@/app/api/search/one/route';
import { GET as search } from '@/app/api/search/route';

// Jest 27 未提供 Web Request/Response。只替换响应封装，运行真实的路由分支。
jest.mock('next/server', () => ({
  NextResponse: {
    json: (body, init = {}) => ({
      status: init.status ?? 200,
      json: async () => body,
      headers: { get: (name) => init.headers?.[name] },
    }),
  },
}));

jest.mock('@/lib/config', () => ({
  getConfig: jest.fn(),
  getCacheTime: async () => 60,
  getAvailableApiSites: async () => [{ key: 'demo' }],
}));
jest.mock('@/lib/downstream', () => ({
  searchFromApi: jest.fn(),
  getDetailFromApi: jest.fn(),
}));

const ordinary = { title: '样片', type_name: '剧情片', id: '1' };
const separate = { title: '样片', type_name: '伦理片', id: '2' };
function request(scope = '') {
  return {
    url:
      'https://site.example/api/search?q=样片&id=2&source=demo&resourceId=demo' +
      (scope ? '&scope=' + scope : ''),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  getConfig.mockResolvedValue({
    SiteConfig: { DisableYellowFilter: true },
    SourceConfig: [{ key: 'demo' }],
  });
  searchFromApi.mockResolvedValue([ordinary, separate]);
  getDetailFromApi.mockResolvedValue(separate);
});

test.each([search, one])(
  '同名结果按片源分类分区，默认和普通请求都不返回专区内容',
  async (route) => {
    for (const scope of ['', 'main', 'adult']) {
      const res = await route(request(scope));
      expect(res.status).toBe(200);
      expect((await res.json()).results).toEqual([
        scope === 'adult' ? separate : ordinary,
      ]);
      if (scope === 'adult')
        expect(res.headers.get('Cache-Control')).toContain('no-store');
    }
  }
);

test('关闭专区时直接访问也不查询外部源，未知分区不回退到普通区', async () => {
  getConfig.mockResolvedValue({
    SiteConfig: { DisableYellowFilter: false },
    SourceConfig: [{ key: 'demo' }],
  });
  for (const route of [search, one, detail]) {
    expect((await route(request('adult'))).status).toBe(403);
    expect((await route(request('other'))).status).toBe(403);
  }
  expect(searchFromApi).not.toHaveBeenCalled();
  expect(getDetailFromApi).not.toHaveBeenCalled();
  expect((await (await search(request())).json()).results).toEqual([ordinary]);
});

test('播放回退详情不会跨区', async () => {
  expect((await detail(request())).status).toBe(404);
  expect((await detail(request('adult'))).status).toBe(200);
  getDetailFromApi.mockResolvedValue(ordinary);
  expect((await detail(request('adult'))).status).toBe(404);
  expect((await detail(request())).status).toBe(200);
});

test('区分片源标签和片名，兼容大小写及全角字符', () => {
  expect(isAdult({ title: '福利', type_name: '剧情片' })).toBe(false);
  expect(isAdult({ class: '１８＋' })).toBe(true);
  expect(isAdult({ type_name: 'swag' })).toBe(true);
  expect(isAdult({ type_name: '成人' })).toBe(true);
  expect(isAdult({ type_name: '家庭伦理剧' })).toBe(false);
  expect(isAdult({})).toBe(false);
});

test('相同来源和编号可以分别收藏，普通请求不得指定保留前缀', async () => {
  const main = await getSection(request());
  const adult = await getSection(request('adult'));
  const data = {
    'demo+12': ordinary,
    [adult.source('demo') + '+12']: separate,
  };
  expect(main.entries(data)).toEqual({ 'demo+12': ordinary });
  expect(adult.entries(data)).toEqual({ 'demo+12': separate });
  expect(main.source(adult.source('demo'))).toBe('');
});
