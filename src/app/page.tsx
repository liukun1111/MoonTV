'use client';

import { ChevronRight, Megaphone, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { Category, Feed } from '@/lib/screening';
import type { DoubanItem } from '@/lib/types';

import ContinueWatching from '@/components/ContinueWatching';
import DiscoverRow from '@/components/DiscoverRow';
import FilmDraw from '@/components/FilmDraw';
import PageLayout from '@/components/PageLayout';
import Showcase from '@/components/Showcase';
import { useSite } from '@/components/SiteProvider';
import { useHomeLibrary } from '@/components/useHomeLibrary';

function Announcement({ text }: { text?: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (
      !text ||
      text ===
        '本网站仅提供影视信息搜索服务，所有内容均来自第三方网站。本站不存储任何视频资源，不对任何内容的准确性、合法性、完整性负责。'
    )
      return;
    setVisible(localStorage.getItem('hasSeenAnnouncement') !== text);
  }, [text]);
  if (!visible || !text) return null;
  return (
    <aside className='announcement glass-panel'>
      <Megaphone size={18} aria-label='站点公告' />
      <p>{text}</p>
      <button
        aria-label='关闭公告'
        onClick={() => {
          setVisible(false);
          localStorage.setItem('hasSeenAnnouncement', text);
        }}
      >
        <X size={18} />
      </button>
    </aside>
  );
}

export default function Home() {
  const { favorites, records } = useHomeLibrary();
  const [drawing, setDrawing] = useState(false);
  const [feed, setFeed] = useState<Feed>({});
  const updateFeed = useCallback(
    (category: Category, items: DoubanItem[]) =>
      setFeed((old) => ({ ...old, [category]: items })),
    []
  );
  const { announcement, adultEnabled, siteName } = useSite();
  return (
    <PageLayout>
      <Showcase onDraw={() => setDrawing(true)} />
      {drawing && (
        <FilmDraw
          initial='随心'
          feed={feed}
          favorites={favorites ?? {}}
          records={records ?? {}}
          onClose={() => setDrawing(false)}
        />
      )}
      <div className='wrap shelves'>
        <Announcement text={announcement} />
        <ContinueWatching records={records} />
        {(['movie', 'tv', 'show'] as const).map((category) => (
          <DiscoverRow
            key={category}
            category={category}
            items={feed[category]}
            onLoad={updateFeed}
          />
        ))}
        <footer className='home-footer'>
          <span>{siteName}</span>
          <p>{announcement}</p>
          {adultEnabled && (
            <Link
              href='/adult'
              prefetch={false}
              aria-label='成人专区，限 18 岁以上'
            >
              18+ 专区 <ChevronRight size={14} />
            </Link>
          )}
        </footer>
      </div>
    </PageLayout>
  );
}
