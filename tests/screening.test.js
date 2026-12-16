/* eslint-env jest */
import { act, renderHook } from '@testing-library/react';

import {
  buildPool,
  choose,
  curated,
  identity,
  playbackUrl,
} from '@/lib/screening';

import { useSleepTimer } from '@/components/SleepTimer';

test('每轮抽取不重复，换轮后也不连续重复', () => {
  const items = buildPool('治愈', {}, {}, {}, true);
  expect(items.every((x) => x.mood === '治愈')).toBe(true);
  let history = [];
  for (let i = 0; i < items.length; i++) {
    history = choose(items, history);
    expect(history).toHaveLength(i + 1);
  }
  expect(new Set(history)).toEqual(new Set(items.map(identity)));
  const again = choose(items, history);
  expect(again.at(-1)).not.toBe(history.at(-1));
  expect(choose([], [])).toEqual([]);
});

test('混合实时榜单和精选，去掉重复影片及已看影片', () => {
  const film = { title: '夜 航', year: '2026' };
  const feed = { movie: [film, film], tv: [] };
  const items = buildPool('随心', feed, {}, {}, true);
  expect(items.filter((x) => x.category === 'movie')).toHaveLength(1);
  expect(items.filter((x) => x.category === 'tv')).toEqual(
    curated.filter((x) => x.category === 'tv')
  );
  const next = buildPool('随心', feed, {}, { a: film }, true);
  expect(next.some((x) => x.title === film.title)).toBe(false);
});

test('收藏按源和观看记录筛选，播放链接保留特殊字符', () => {
  const key = 'demo+1+2';
  const film = {
    title: '海 & 风',
    year: '2026',
    total_episodes: 3,
    search_title: '海?风',
  };
  const args = [
    '收藏',
    {},
    { [key]: film },
    { [key]: { ...film, year: 'unknown' } },
  ];
  expect(buildPool(...args, true)).toEqual([]);
  const [item] = buildPool(...args, false);
  const url = new URL(playbackUrl(item), 'http://localhost');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    source: 'demo',
    id: '1+2',
    title: film.title,
    year: film.year,
    stype: 'tv',
    stitle: film.search_title,
  });
});

test('定时取消、暂停、手动恢复与自动连播相互独立', () => {
  jest.useFakeTimers();
  const player = { current: { pause: jest.fn(), notice: {} } };
  const { result, unmount } = renderHook(() => useSleepTimer(player));
  try {
    act(() => result.current.change(Date.now() + 500));
    act(() => result.current.change('off'));
    act(() => {
      jest.advanceTimersByTime(600);
    });
    expect(player.current.pause).not.toHaveBeenCalled();
    act(() => result.current.change(Date.now() + 500));
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(player.current.pause).toHaveBeenCalledTimes(1);
    expect(result.current.stopIfDue(true)).toBe(true);
    result.current.resume();
    expect(result.current.stopIfDue(true)).toBe(false);
    act(() => result.current.change('episode'));
    expect(result.current.stopIfDue()).toBe(false);
    act(() => {
      expect(result.current.stopIfDue(true)).toBe(true);
    });
    expect(player.current.pause).toHaveBeenCalledTimes(2);
    expect(result.current.timer).toBe('off');
  } finally {
    unmount();
    jest.useRealTimers();
  }
});
