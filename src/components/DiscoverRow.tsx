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
  const list = items?.length
    ? items
    : curated
        .filter((i) => i.category === category)
        .map((i) => ({ ...i, id: '' }));
  return (
    <ScrollableRow
      title={(items?.length ? '热门' : '精选') + section.label}
      actions={
        <>
          {items?.length === 0 && (
            <button
              disabled={loading}
              title='热门推荐暂不可用，点击重试'
              aria-label={'重新加载热门' + section.label}
              onClick={() => setAttempt((n) => n + 1)}
              className='shelf-retry'
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          )}
          <Link href={'/douban?type=' + category} className='more-link'>
            查看全部 <ChevronRight size={16} />
          </Link>
        </>
      }
    >
      {list.map((item) => (
        <VideoCard
          key={item.id || item.title}
          from='douban'
          title={item.title}
          poster={item.poster}
          alternatePoster={item.alternatePoster}
          douban_id={item.id}
          rate={item.rate}
          year={item.year}
          type={category}
        />
      ))}
    </ScrollableRow>
  );
}
