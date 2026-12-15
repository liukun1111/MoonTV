'use client';

import { ChevronRight, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { getDoubanCategories } from '@/lib/douban.client';
import { DoubanItem } from '@/lib/types';

import ScrollableRow from './ScrollableRow';
import VideoCard from './VideoCard';

const sections = {
  movie: { label: '热门电影', kind: 'movie', category: '热门', type: '全部' },
  tv: { label: '热门剧集', kind: 'tv', category: 'tv', type: 'tv' },
  show: { label: '热门综艺', kind: 'tv', category: 'show', type: 'show' },
} as const;

export default function DiscoverRow({
  category,
}: {
  category: keyof typeof sections;
}) {
  const [items, setItems] = useState<DoubanItem[]>();
  const [attempt, setAttempt] = useState(0);
  const section = sections[category];
  useEffect(() => {
    let active = true;
    setItems(undefined);
    getDoubanCategories({
      kind: section.kind,
      category: section.category,
      type: section.type,
    })
      .then((data) => {
        if (active) setItems(data.code === 200 ? data.list : []);
      })
      .catch(() => {
        if (active) setItems([]);
      });
    return () => {
      active = false;
    };
  }, [section, attempt]);
  return (
    <section className='mb-9'>
      <div className='mb-4 flex items-center justify-between'>
        <h2 className='text-xl font-bold'>{section.label}</h2>
        <Link
          href={'/douban?type=' + category}
          className='flex items-center text-sm text-teal-700 dark:text-teal-300'
        >
          查看全部
          <ChevronRight size={16} />
        </Link>
      </div>
      {items?.length === 0 ? (
        <div className='flex items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400'>
          暂时无法获取推荐
          <button
            onClick={() => setAttempt((n) => n + 1)}
            className='flex items-center gap-1 text-teal-700 dark:text-teal-300'
          >
            <RefreshCw size={14} />
            重试
          </button>
        </div>
      ) : (
        <ScrollableRow>
          {items
            ? items.map((item) => (
                <div
                  key={item.id}
                  className='w-28 min-w-[112px] sm:w-44 sm:min-w-[176px]'
                >
                  <VideoCard
                    from='douban'
                    title={item.title}
                    poster={item.poster}
                    douban_id={item.id}
                    rate={item.rate}
                    year={item.year}
                    type={category === 'movie' ? 'movie' : 'tv'}
                  />
                </div>
              ))
            : Array.from({ length: 8 }, (_, index) => (
                <div
                  key={index}
                  className='w-28 min-w-[112px] sm:w-44 sm:min-w-[176px]'
                >
                  <div className='aspect-[2/3] animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800' />
                </div>
              ))}
        </ScrollableRow>
      )}
    </section>
  );
}
