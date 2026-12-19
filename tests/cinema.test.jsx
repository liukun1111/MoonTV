/* eslint-env jest */
import { fireEvent, render, screen } from '@testing-library/react';

import { features, localPoster } from '@/lib/features';
import { curated } from '@/lib/screening';

import ParticleLoader from '@/components/ParticleLoader';
import { SectionContext } from '@/components/SectionContext';
import Showcase from '@/components/Showcase';
import { WatchButton, WatchlistProvider } from '@/components/Watchlist';

const feature = features[0];
const laterKey = 'moontv:watchlist:local';
const add = () => screen.getByRole('button', { name: '加入想看《星际穿越》' });

afterEach(() => {
  localStorage.clear();
  document.cookie = 'auth=; max-age=0; path=/';
  jest.restoreAllMocks();
});

test('每个精选片目都有独立的备用封面，不匹配继承属性', () => {
  const pictures = curated.map((item) => localPoster(item.title));
  expect(pictures.every((p) => p.startsWith('/art/'))).toBe(true);
  expect(new Set(pictures).size).toBe(curated.length);
  expect(localPoster('constructor')).toBe('');
});

test('方向键和横向滑动同步更新放映画面与播放参数，竖向滚动不切片', () => {
  const draw = jest.fn();
  const { container } = render(
    <WatchlistProvider>
      <Showcase onDraw={draw} />
    </WatchlistProvider>
  );
  const stage = container.querySelector('.showcase');
  const chosen = screen.getByRole('button', { name: '切换到《星际穿越》' });
  fireEvent.keyDown(chosen, { key: 'ArrowLeft' });
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    '盗梦空间'
  );
  const swipe = (x, y) => {
    fireEvent.touchStart(stage, { touches: [{ clientX: 220, clientY: 200 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: x, clientY: y }] });
  };
  swipe(150, 350);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    '盗梦空间'
  );
  swipe(90, 210);
  expect(chosen).toHaveAttribute('aria-pressed', 'true');
  const href = screen
    .getByRole('link', { name: '立即播放' })
    .getAttribute('href');
  const url = new URL(href, location.href);
  expect(url.pathname).toBe('/play');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    title: '星际穿越',
    year: '2014',
    stype: 'movie',
  });
  fireEvent.click(screen.getByRole('button', { name: '随机抽片' }));
  expect(draw).toHaveBeenCalledTimes(1);
});

test('想看以片名和年份去重，同步另一标签页的变更，不记录虚构片源', () => {
  render(
    <WatchlistProvider>
      <WatchButton item={feature} />
      <WatchButton item={{ ...feature, year: '2020' }} compact />
    </WatchlistProvider>
  );
  fireEvent.click(screen.getAllByRole('button', { pressed: false })[0]);
  expect(JSON.parse(localStorage.getItem(laterKey))).toEqual([
    { title: '星际穿越', year: '2014', category: 'movie' },
  ]);
  expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { pressed: false }));
  expect(JSON.parse(localStorage.getItem(laterKey))).toHaveLength(2);
  fireEvent.click(screen.getAllByRole('button', { pressed: true })[0]);
  expect(JSON.parse(localStorage.getItem(laterKey))).toHaveLength(1);
  localStorage.removeItem(laterKey);
  fireEvent(window, new StorageEvent('storage', { key: laterKey }));
  expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
});

test('想看按账号隔离，专区内不显示普通片单操作', () => {
  const view = (
    <WatchlistProvider>
      <WatchButton item={feature} />
    </WatchlistProvider>
  );
  document.cookie =
    'auth=' +
    encodeURIComponent(JSON.stringify({ username: 'alice' })) +
    ';path=/';
  const first = render(view);
  fireEvent.click(add());
  first.unmount();
  expect(localStorage.getItem(laterKey)).toBeNull();
  document.cookie =
    'auth=' +
    encodeURIComponent(JSON.stringify({ username: 'bob' })) +
    ';path=/';
  const second = render(view);
  expect(add()).toHaveAttribute('aria-pressed', 'false');
  second.unmount();
  render(
    <SectionContext.Provider value={{ adult: true }}>
      {view}
    </SectionContext.Provider>
  );
  expect(screen.queryByRole('button')).toBeNull();
});

test('浏览器拒绝写入时提示用户，不会错误地显示已保存', () => {
  render(
    <WatchlistProvider>
      <WatchButton item={feature} />
    </WatchlistProvider>
  );
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota');
  });
  fireEvent.click(add());
  expect(screen.getByRole('status')).toHaveTextContent('无法保存');
  expect(add()).toHaveAttribute('aria-pressed', 'false');
});

test('不支持 Canvas 动画时仍有静态标记和可读的加载阶段', () => {
  const { container, rerender } = render(
    <ParticleLoader label='正在搜索片源' title='开端' />
  );
  expect(container.querySelector('svg')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('开端正在搜索片源');
  rerender(<ParticleLoader compact label='正在缓冲' />);
  expect(screen.getByRole('status')).toHaveTextContent('正在缓冲');
});
