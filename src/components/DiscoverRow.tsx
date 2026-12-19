'use client';

import { ChevronRight, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { getDoubanCategories } from '@/lib/douban.client';
import { categories, Category, curated } from '@/lib/screening';
import { DoubanItem } from '@/lib/types';

import ScrollableRow from './ScrollableRow';
import { useProxyUrl } from './SiteProvider';
import VideoCard from './VideoCard';

export default function DiscoverRow({
  category,
  items,
  onLoad,
}: {
  category: Category;
  items?: DoubanItem[];
  onLoad: (category: Category, items: DoubanItem[]) => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const section = categories[category];
  const proxy = useProxyUrl('douban');
  useEffect(() => {
    let active = true;
    setLoading(true);
    getDoubanCategories({ ...section, quiet: true })
      .then((data) => {
        if (active)
          onLoad(
            category,
            data.code === 200 && Array.isArray(data.list) ? data.list : []
          );
      })
      .catch(() => {
        if (active) onLoad(category, []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, section, attempt, onLoad, proxy]);
  const fallback = items?.length === 0;
  const list = fallback
    ? curated
        .filter((i) => i.category === category)
        .map((i) => ({ ...i, id: '', rate: '' }))
    : items;
  return (
    <section className='mb-7'>
      <div className='mb-2 flex items-center justify-between'>
        <h2 className='flex items-center gap-2 text-lg font-semibold tracking-tight sm:text-xl'>
          {fallback ? '精选' : '热门'}
          {section.label}
          {fallback && (
            <button
              disabled={loading}
              title='热门推荐暂不可用，点击重试'
              aria-label={'重新加载热门' + section.label}
              onClick={() => setAttempt((n) => n + 1)}
              className='rounded-full p-2 text-slate-500 hover:bg-slate-500/10 hover:text-slate-600 dark:text-slate-400'
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          )}
        </h2>
        <Link
          href={'/douban?type=' + category}
          className='flex items-center text-sm text-[var(--muted-foreground)] hover:underline'
        >
          查看全部
          <ChevronRight size={16} />
        </Link>
      </div>
      <ScrollableRow>
        {list
          ? list.map((item) => (
              <div
                key={item.id || item.title}
                className='w-[31%] shrink-0 sm:w-[22%] lg:w-[18%] xl:w-[15.4%]'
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
          : Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className='w-[31%] shrink-0 sm:w-[22%] lg:w-[18%] xl:w-[15.4%]'
              >
                <div className='aspect-[2/3] animate-pulse rounded-2xl bg-[var(--film)]' />
              </div>
            ))}
      </ScrollableRow>
    </section>
  );
}
