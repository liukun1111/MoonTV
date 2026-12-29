/* eslint-env jest */
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { toDoubanItem } from '@/lib/douban';
import { getDoubanCategories, getDoubanList } from '@/lib/douban.client';
import {
  getProxyUrl,
  processImageUrl,
  readProxy,
  resetProxies,
  setProxy,
} from '@/lib/proxy';

import Poster from '@/components/Poster';
import ProxyChoice from '@/components/ProxyChoice';
import { SiteProvider, useProxyUrl } from '@/components/SiteProvider';

const builtin = '/api/image-proxy?url=';
const custom = 'https://example.org/fetch?url=';
const originalFetch = global.fetch;

afterEach(() => {
  localStorage.clear();
  delete window.RUNTIME_CONFIG;
  global.fetch = originalFetch;
});

test('默认由本站获取豆瓣分类和片单，切回内置不会拼接目标地址', async () => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ items: [] }),
  }));
  const params = { kind: 'movie', category: '热门', type: '全部' };
  expect(readProxy('douban').mode).toBe('builtin');
  await getDoubanCategories(params);
  expect(global.fetch.mock.calls[0][0]).toMatch(
    /^\/api\/douban\/categories\?kind=movie/
  );
  setProxy('douban', 'custom', custom);
  await getDoubanCategories(params);
  expect(global.fetch.mock.calls[1][0]).toContain(
    custom + encodeURIComponent('https://m.douban.com/')
  );
  setProxy('douban', 'builtin');
  await getDoubanList({ tag: '剧情', type: 'movie' });
  expect(global.fetch.mock.calls[2][0]).toMatch(/^\/api\/douban\?tag=/);
  expect(readProxy('douban').customUrl).toBe(custom);
});

test('旧版开启图片代理但未填地址时走本站，兼容复制过的本站地址和手动关闭', () => {
  expect(getProxyUrl('image')).toBeNull();
  localStorage.setItem('enableImageProxy', 'true');
  localStorage.setItem('imageProxyUrl', '');
  expect(getProxyUrl('image')).toBe(builtin);
  localStorage.setItem('imageProxyUrl', window.location.origin + builtin);
  expect(readProxy('image').mode).toBe('builtin');
  localStorage.setItem('imageProxyUrl', custom);
  expect(getProxyUrl('image')).toBe(custom);
  localStorage.setItem('enableImageProxy', 'false');
  expect(getProxyUrl('image')).toBeNull();
  expect(readProxy('image').customUrl).toBe(custom);
});

test('本地选择覆盖站点配置，重置后恢复管理员默认值', () => {
  window.RUNTIME_CONFIG = { IMAGE_PROXY: custom, DOUBAN_PROXY: custom };
  expect(getProxyUrl('image')).toBe(custom);
  setProxy('image', 'builtin');
  setProxy('douban', 'builtin');
  expect(getProxyUrl('image')).toBe(builtin);
  expect(getProxyUrl('douban')).toBeNull();
  resetProxies();
  expect(getProxyUrl('image')).toBe(custom);
  expect(getProxyUrl('douban')).toBe(custom);
});

test('只代理外部图片，查询参数编码一次', () => {
  const src = 'https://img.example.org/p.jpg?a=1&b=%20';
  const result = builtin + encodeURIComponent(src);
  expect(processImageUrl(src, builtin)).toBe(result);
  expect(processImageUrl(result, builtin)).toBe(result);
  expect(processImageUrl('/logo.png', builtin)).toBe('/logo.png');
  expect(processImageUrl(src, null)).toBe(src);
});

function Preview() {
  const prefix = useProxyUrl('image');
  return <output data-testid='preview'>{prefix || 'direct'}</output>;
}

test('选择内置立即生效，只有确认的自定义地址才参与请求', () => {
  render(
    <SiteProvider siteName='MoonTV'>
      <ProxyChoice kind='image' />
      <Preview />
    </SiteProvider>
  );
  const controls = within(screen.getByRole('group', { name: '图片代理' }));
  const select = (name) =>
    fireEvent.click(controls.getByRole('radio', { name }));
  const preview = screen.getByTestId('preview');
  expect(preview).toHaveTextContent('direct');
  select('本站内置');
  expect(preview).toHaveTextContent(builtin);
  expect(controls.queryByRole('textbox')).toBeNull();
  select('自定义');
  const input = controls.getByRole('textbox');
  fireEvent.change(input, { target: { value: 'data:text/plain,' } });
  expect(controls.getByRole('button')).toBeDisabled();
  fireEvent.change(input, { target: { value: custom } });
  expect(preview).toHaveTextContent(builtin);
  fireEvent.click(controls.getByRole('button'));
  expect(preview).toHaveTextContent(custom);
  select('直连');
  select('自定义');
  expect(controls.getByRole('textbox')).toHaveValue(custom);
  expect(preview).toHaveTextContent(custom);
});

test('自定义线路读取片单的 subjects 格式，带特殊字符的分类词保持完整', async () => {
  setProxy('douban', 'custom', custom);
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({
      subjects: [
        {
          id: '1',
          title: '测试',
          rate: '8.2',
          cover: 'https://example.org/1.jpg',
        },
      ],
    }),
  }));
  const data = await getDoubanList({ tag: '电影 & 剧集', type: 'movie' });
  const target = new URL(
    decodeURIComponent(global.fetch.mock.calls[0][0].slice(custom.length))
  );
  expect(target.searchParams.get('tag')).toBe('电影 & 剧集');
  expect(data.list).toEqual([
    {
      title: '测试',
      year: '',
      id: '1',
      poster: 'https://example.org/1.jpg',
      rate: '8.2',
    },
  ]);
});

test('同一张豆瓣封面只加载一次，仅有大图时直接使用大图', () => {
  const large = 'https://img3.doubanio.com/large.webp';
  const item = { id: '1', title: '测试' };
  for (const pic of [{ large }, { normal: large, large }]) {
    const mapped = toDoubanItem({ ...item, pic });
    expect(mapped.poster).toBe(large);
    expect(mapped.alternatePoster).toBeUndefined();
  }
  expect(toDoubanItem(item).poster).toBe('');
});

test('普通封面失败后沿用所选代理加载大图，两张都失败才使用插画，切换线路后重试', () => {
  const normal = 'https://img1.doubanio.com/normal.webp';
  const large = 'https://img9.doubanio.com/large.webp';
  const item = toDoubanItem({ id: '1', title: '测试', pic: { normal, large } });
  setProxy('image', 'builtin');
  const { container } = render(
    <SiteProvider siteName='MoonTV'>
      <Poster
        title={item.title}
        src={item.poster}
        alternateSrc={item.alternatePoster}
      />
    </SiteProvider>
  );
  const image = () => screen.getByRole('img', { name: item.title });
  const expected = (url) =>
    window.location.origin + builtin + encodeURIComponent(url);
  expect(image().src).toBe(expected(normal));
  fireEvent.error(image());
  expect(image().src).toBe(expected(large));
  fireEvent.error(image());
  expect(screen.queryByRole('img')).toBeNull();
  expect(container.querySelector('svg')).toBeInTheDocument();
  act(() => setProxy('image', 'custom', custom));
  expect(image().src).toBe(custom + encodeURIComponent(normal));
  act(() => setProxy('image', 'builtin'));
  expect(image().src).toBe(expected(normal));
});
