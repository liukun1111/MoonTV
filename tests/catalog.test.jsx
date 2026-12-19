/* eslint-env jest */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';

import { getDoubanCategories } from '@/lib/douban.client';

import ScrollableRow from '@/components/ScrollableRow';

import DoubanPage from '@/app/douban/page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('type=movie'),
}));
jest.mock(
  '@/components/PageLayout',
  () =>
    ({ children }) =>
      children
);
jest.mock('@/components/VideoCard', () => ({ title }) => <span>{title}</span>);
jest.mock('@/components/SiteProvider', () => ({ useProxyUrl: () => null }));
jest.mock('@/lib/douban.client', () => ({ getDoubanCategories: jest.fn() }));

const result = (first, length) => ({
  code: 200,
  list: Array.from({ length }, (_, i) => ({
    title: '示例电影' + (first + i),
    id: String(first + i),
  })),
});
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

afterEach(() => {
  getDoubanCategories.mockReset();
  jest.restoreAllMocks();
});

test('旧地区的慢请求不会覆盖切换后的筛选结果', async () => {
  let finish;
  getDoubanCategories
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    )
    .mockResolvedValueOnce(result(2, 1));
  render(<DoubanPage />);
  await waitFor(() => expect(getDoubanCategories).toHaveBeenCalledTimes(1));
  click('华语');
  await screen.findByText('示例电影2');
  await act(async () => finish(result(1, 1)));
  expect(screen.queryByText('示例电影1')).toBeNull();
  expect(screen.getByText('示例电影2')).toBeVisible();
  expect(getDoubanCategories).toHaveBeenLastCalledWith(
    expect.objectContaining({ type: '华语', category: '热门', pageStart: 0 })
  );
});

test('翻页失败保留当前内容，重试仍从未加载的页开始', async () => {
  getDoubanCategories
    .mockResolvedValueOnce(result(1, 25))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(result(26, 2));
  render(<DoubanPage />);
  await screen.findByText('示例电影25');
  click('加载更多');
  await screen.findByText('重新加载');
  expect(screen.getByText('示例电影1')).toBeVisible();
  click('重新加载');
  await screen.findByText('示例电影27');
  expect(screen.getAllByText(/^示例电影/)).toHaveLength(27);
  expect(getDoubanCategories.mock.calls.map(([p]) => p.pageStart)).toEqual([
    0, 25, 25,
  ]);
});

test('离线时默认显示精选，非默认筛选不会用不匹配的精选填充', async () => {
  getDoubanCategories.mockRejectedValue(new Error('offline'));
  render(<DoubanPage />);
  await screen.findByText('星际穿越');
  click('最新电影');
  await screen.findByText('暂时无法获取片单');
  expect(screen.queryByText('星际穿越')).toBeNull();
});

test('横向翻页按完整的卡片宽度移动，尊重减少动态效果设置', () => {
  const oldObserver = window.ResizeObserver;
  const oldMatchMedia = window.matchMedia;
  try {
    window.ResizeObserver = class {
      observe = jest.fn();
      disconnect = jest.fn();
    };
    window.matchMedia = () => ({ matches: true });
    const { container, unmount } = render(
      <ScrollableRow title='精选电影'>
        <div />
        <div />
      </ScrollableRow>
    );
    const row = container.querySelector('.shelf-track');
    Object.defineProperties(row, {
      clientWidth: { value: 800 },
      scrollWidth: { value: 2400 },
    });
    Object.defineProperty(row.children[1], 'offsetLeft', { value: 205 });
    row.scrollBy = jest.fn();
    fireEvent.scroll(row);
    click('精选电影下一组');
    expect(row.scrollBy).toHaveBeenCalledWith({ left: 820, behavior: 'auto' });
    unmount();
  } finally {
    window.ResizeObserver = oldObserver;
    window.matchMedia = oldMatchMedia;
  }
});
