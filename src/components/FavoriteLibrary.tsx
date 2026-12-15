'use client';

import { Bookmark, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import {
  clearAllFavorites,
  Favorite,
  getAllFavorites,
  getAllPlayRecords,
  PlayRecord,
  subscribeToDataUpdates,
} from '@/lib/db.client';

import VideoCard from './VideoCard';

export default function FavoriteLibrary() {
  const [favorites, setFavorites] = useState<Record<string, Favorite>>();
  const [records, setRecords] = useState<Record<string, PlayRecord>>({});
  const [filter, setFilter] = useState('');
  const [order, setOrder] = useState('recent');
  useEffect(() => {
    const stopFavorites = subscribeToDataUpdates<Record<string, Favorite>>(
      'favoritesUpdated',
      setFavorites
    );
    const stopRecords = subscribeToDataUpdates<Record<string, PlayRecord>>(
      'playRecordsUpdated',
      setRecords
    );
    getAllFavorites().then(setFavorites);
    getAllPlayRecords().then(setRecords);
    return () => {
      stopFavorites();
      stopRecords();
    };
  }, []);
  if (!favorites) return <p role='status'>正在加载收藏…</p>;
  const all = Object.entries(favorites);
  if (!all.length)
    return (
      <div className='flex flex-col items-center gap-4 py-14'>
        <Bookmark className='text-teal-600' size={35} />
        <p>还没有收藏，遇到喜欢的影片就点一下收藏。</p>
        <Link href='/search' className='text-teal-700 dark:text-teal-300'>
          去搜索影片
        </Link>
      </div>
    );
  const list = all
    .filter(([, f]) =>
      [f.title, f.source_name, f.year]
        .join(' ')
        .toLowerCase()
        .includes(filter.trim().toLowerCase())
    )
    .sort(([, a], [, b]) =>
      order === 'recent'
        ? b.save_time - a.save_time
        : a.title.localeCompare(b.title, 'zh-CN')
    );
  return (
    <section>
      <div className='mb-6 flex flex-wrap items-center gap-3 text-sm'>
        <input
          aria-label='筛选收藏'
          placeholder='按片名、来源或年份筛选'
          className='min-w-0 flex-1 basis-52 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800'
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <select
          aria-label='收藏排序'
          className='rounded-lg bg-transparent p-2'
          value={order}
          onChange={(e) => setOrder(e.target.value)}
        >
          <option value='recent'>最近收藏</option>
          <option value='name'>片名排序</option>
        </select>
        <span>
          {list.length} / {all.length} 部
        </span>
        <button
          onClick={() => {
            if (window.confirm('确定清空全部收藏？此操作无法撤销。'))
              clearAllFavorites().catch(() => undefined);
          }}
          className='flex items-center gap-1 p-2 text-rose-600 dark:text-rose-300'
        >
          <Trash2 size={16} />
          清空全部
        </button>
      </div>
      {!list.length && <p className='text-center'>没有匹配的收藏</p>}
      <div className='grid grid-cols-3 gap-x-3 gap-y-16 sm:grid-cols-[repeat(auto-fill,_minmax(10rem,_1fr))] sm:gap-x-6'>
        {list.map(([key, f]) => {
          const split = key.indexOf('+');
          return (
            <VideoCard
              key={key}
              from='favorite'
              id={key.slice(split + 1)}
              source={key.slice(0, split)}
              title={f.title}
              year={f.year}
              query={f.search_title}
              poster={f.cover}
              episodes={f.total_episodes}
              source_name={f.source_name}
              currentEpisode={records[key]?.index}
              type={f.total_episodes > 1 ? 'tv' : ''}
            />
          );
        })}
      </div>
    </section>
  );
}
