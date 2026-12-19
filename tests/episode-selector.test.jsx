/* eslint-env jest */
import { act, fireEvent, render, screen } from '@testing-library/react';

import { getVideoResolutionFromM3u8 } from '@/lib/utils';

import EpisodeSelector from '@/components/EpisodeSelector';

jest.mock('@/lib/utils', () => ({ getVideoResolutionFromM3u8: jest.fn() }));
jest.mock(
  '@/components/Poster',
  () =>
    function Poster() {
      return null;
    }
);

const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

afterEach(() => {
  localStorage.clear();
  getVideoResolutionFromM3u8.mockReset();
});

test('切换选集和换源时复用测速结果，最多并行检测四个新片源', async () => {
  const done = [];
  getVideoResolutionFromM3u8.mockImplementation(
    () => new Promise((resolve) => done.push(resolve))
  );
  const sources = Array.from({ length: 9 }, (_, i) => ({
    id: String(i),
    title: '电影' + i,
    source: 'src',
    source_name: '片源' + i,
    episodes: ['a' + i, 'b' + i],
  }));
  const info = { quality: '1080p', loadSpeed: '1.2 MB/s', pingTime: 80 };
  render(
    <EpisodeSelector
      totalEpisodes={2}
      availableSources={sources}
      precomputedVideoInfo={new Map([['src-0', info]])}
    />
  );
  expect(getVideoResolutionFromM3u8).not.toHaveBeenCalled();
  click(/换源/);
  expect(done).toHaveLength(4);
  expect(screen.getByText(/1080p/)).toBeInTheDocument();
  await act(async () => done[0](info));
  expect(done).toHaveLength(5);
  click(/选集/);
  await act(async () => done[1](info));
  expect(done).toHaveLength(5);
  click(/换源/);
  expect(done).toHaveLength(6);
  await act(async () => done.slice(2).forEach((finish) => finish(info)));
  await act(async () => done.slice(6).forEach((finish) => finish(info)));
  expect(getVideoResolutionFromM3u8.mock.calls.map(([url]) => url)).toEqual(
    sources.slice(1).map((s) => s.episodes[1])
  );
  expect(screen.getAllByText(/1080p/)).toHaveLength(sources.length);
});

test('倒序翻页和跳转选集保留真实集号与当前进度', () => {
  const original = window.matchMedia;
  const scroll = HTMLElement.prototype.scrollTo;
  try {
    window.matchMedia = () => ({ matches: true });
    HTMLElement.prototype.scrollTo = jest.fn();
    const change = jest.fn();
    const view = render(
      <EpisodeSelector totalEpisodes={64} value={51} onChange={change} />
    );
    expect(screen.getByRole('button', { name: '第 51 集' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    click('按倒序排列');
    expect(
      screen.getAllByRole('button', { name: /^第 / })[0]
    ).toHaveTextContent('64');
    click('50–1');
    click('第 49 集');
    expect(change).toHaveBeenCalledWith(48);
    view.rerender(
      <EpisodeSelector totalEpisodes={12} value={1} onChange={change} />
    );
    expect(screen.getByRole('button', { name: '第 1 集' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(screen.queryByText('49')).toBeNull();
  } finally {
    window.matchMedia = original;
    HTMLElement.prototype.scrollTo = scroll;
  }
});

test('选集栏方向键按实际列数移动，回车前不换集，Alt 组合键交还播放器', () => {
  const change = jest.fn();
  const { container } = render(
    <EpisodeSelector totalEpisodes={10} value={2} onChange={change} />
  );
  const grid = container.querySelector('.episode-grid');
  const buttons = Array.from(grid.querySelectorAll('button'));
  buttons.forEach((button, index) =>
    Object.defineProperty(button, 'offsetTop', {
      value: Math.floor(index / 3) * 52,
    })
  );
  buttons[1].focus();
  const key = (key) => fireEvent.keyDown(document.activeElement, { key });
  key('ArrowDown');
  expect(buttons[4]).toHaveFocus();
  key('ArrowLeft');
  expect(buttons[3]).toHaveFocus();
  key('ArrowUp');
  expect(buttons[0]).toHaveFocus();
  key('ArrowRight');
  expect(buttons[1]).toHaveFocus();
  key('End');
  expect(buttons[9]).toHaveFocus();
  key('Home');
  expect(buttons[0]).toHaveFocus();
  expect(
    fireEvent.keyDown(buttons[0], { key: 'ArrowRight', altKey: true })
  ).toBe(true);
  expect(change).not.toHaveBeenCalled();
});

test('自动连播只滚动选集列表，保持当前按钮在视野内', () => {
  const view = render(<EpisodeSelector totalEpisodes={45} value={1} />);
  const grid = view.container.querySelector('.episode-grid');
  const last = grid.querySelector('button:last-child');
  grid.getBoundingClientRect = () => ({ top: 300, bottom: 500 });
  last.getBoundingClientRect = () => ({ top: 610, bottom: 652 });
  view.rerender(<EpisodeSelector totalEpisodes={45} value={45} />);
  expect(grid.scrollTop).toBe(152);
});
