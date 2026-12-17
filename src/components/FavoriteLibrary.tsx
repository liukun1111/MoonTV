'use client';

import { Bookmark, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Favorite, PlayRecord } from '@/lib/db.client';

import { useSection } from '@/components/SectionContext';

import VideoCard from './VideoCard';

function watchState(record?: PlayRecord) {
  if (!record) return '想看';
  return record.total_time > 0 &&
    record.index >= record.total_episodes &&
    record.play_time / record.total_time >= 0.95
    ? '已看完'
    : '在看';
}

export default function FavoriteLibrary({
  favorites,
  records,
}: {
  favorites?: Record<string, Favorite>;
  records: Record<string, PlayRecord>;
}) {
  const { adult, library } = useSection();
  const { clearAllFavorites } = library;
  const [status, setStatus] = useState('全部');
  const [filter, setFilter] = useState('');
  const [order, setOrder] = useState('recent');
  if (!favorites) return <p role='status'>正在加载收藏…</p>;
  const all = Object.entries(favorites);
  if (!all.length)
    return (
      <div className='flex flex-col items-center gap-4 py-14'>
        <Bookmark className='text-teal-600' size={35} />
        <p>还没有收藏，遇到喜欢的影片就点一下收藏。</p>
        <Link
          href={adult ? '/adult' : '/search'}
          className='text-teal-700 dark:text-teal-300'
        >
          去搜索影片
        </Link>
      </div>
    );
  const matched = all.filter(([, f]) =>
    [f.title, f.source_name, f.year]
      .join(' ')
      .toLowerCase()
      .includes(filter.trim().toLowerCase())
  );
  const list = matched
    .filter(([key]) => status === '全部' || watchState(records[key]) === status)
    .sort(([, a], [, b]) =>
      order === 'recent'
        ? b.save_time - a.save_time
        : a.title.localeCompare(b.title, 'zh-CN')
    );
  return (
    <section>
      <div className='mb-4 flex flex-wrap items-center gap-1 text-sm'>
        {['全部', '想看', '在看', '已看完'].map((tab) => (
          <button
            key={tab}
            onClick={() => setStatus(tab)}
            aria-pressed={status === tab}
            className='rounded-xl px-2.5 py-2 font-medium aria-pressed:bg-teal-700 aria-pressed:text-white sm:px-4'
          >
            {tab}{' '}
            <span className='text-xs opacity-75'>
              {tab === '全部'
                ? matched.length
                : matched.filter(([key]) => watchState(records[key]) === tab)
                    .length}
            </span>
          </button>
        ))}
      </div>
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
            if (
              window.confirm(
                adult
                  ? '确定清空专区的全部收藏？此操作无法撤销。'
                  : '确定清空普通区的全部收藏？此操作无法撤销。'
              )
            )
              clearAllFavorites().catch(() => undefined);
          }}
          className='flex items-center gap-1 p-2 text-rose-600 dark:text-rose-300'
        >
          <Trash2 size={16} />
          清空全部
        </button>
      </div>
      {!list.length && <p className='text-center'>没有匹配的收藏</p>}
      <div className='grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-[repeat(auto-fill,_minmax(10rem,_1fr))] sm:gap-x-6'>
        {list.map(([key, f]) => {
          const split = key.indexOf('+');
          const record = records[key];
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
              progress={
                record?.total_time
                  ? (record.play_time / record.total_time) * 100
                  : 0
              }
              currentEpisode={record?.index}
              type={f.total_episodes > 1 ? 'tv' : ''}
            />
          );
        })}
      </div>
    </section>
  );
}
