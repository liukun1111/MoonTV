'use client';

import { Bookmark, Compass, Dice5, Leaf, Puzzle, Smile, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

import { Category, Feed, Pool } from '@/lib/screening';
import type { DoubanItem } from '@/lib/types';

import ContinueWatching from '@/components/ContinueWatching';
import DiscoverRow from '@/components/DiscoverRow';
import FavoriteLibrary from '@/components/FavoriteLibrary';
import FilmDraw from '@/components/FilmDraw';
import PageLayout from '@/components/PageLayout';
import { SearchField } from '@/components/SearchField';
import { useSite } from '@/components/SiteProvider';
import { useHomeLibrary } from '@/components/useHomeLibrary';

function HomeClient() {
  const { favorites, records } = useHomeLibrary();
  const [pool, setPool] = useState<Pool>();
  const [feed, setFeed] = useState<Feed>({});
  const updateFeed = useCallback(
    (category: Category, items: DoubanItem[]) =>
      setFeed((old) => ({ ...old, [category]: items })),
    []
  );
  const input = useRef<HTMLInputElement>(null);
  const [library, setLibrary] = useState(false);
  const { announcement, adultEnabled } = useSite();
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const router = useRouter();
  useEffect(() => {
    setShowAnnouncement(
      !!announcement &&
        localStorage.getItem('hasSeenAnnouncement') !== announcement
    );
  }, [announcement]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        pool ||
        showAnnouncement ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, select, [contenteditable]'))
      )
        return;
      event.preventDefault();
      input.current?.focus();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [pool, showAnnouncement]);
  function handleCloseAnnouncement(text: string) {
    setShowAnnouncement(false);
    localStorage.setItem('hasSeenAnnouncement', text);
  }
  return (
    <PageLayout>
      <div className='mx-auto max-w-[1600px] px-4 pb-8 sm:px-8 lg:px-12'>
        <nav
          aria-label='内容视图'
          className='glass-track mb-5 mt-5 max-w-full md:mt-6'
        >
          {[
            { label: '发现', icon: Compass, value: false },
            { label: '我的收藏', icon: Bookmark, value: true },
          ].map(({ label, icon: Icon, value }) => (
            <button
              key={label}
              aria-pressed={library === value}
              onClick={() => setLibrary(value)}
              className='glass-item !gap-1 !px-2 sm:!gap-2 sm:!px-4'
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
          {adultEnabled && (
            <Link
              href='/adult'
              prefetch={false}
              aria-label='成人专区，限 18 岁以上'
              className='ml-auto inline-flex items-center gap-1.5 rounded-full px-2 py-2 text-xs font-medium text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white md:ml-0'
            >
              <span className='rounded-md border border-current px-1 py-0.5 text-[11px] font-bold leading-none'>
                18+
              </span>
              专区
            </Link>
          )}
        </nav>
        <section className='moon-bay glass-panel relative isolate mb-8 flex min-h-[246px] flex-col justify-center overflow-hidden p-5 sm:min-h-[286px] sm:p-9 lg:px-11'>
          <span aria-hidden className='moon-trail' />
          <h1 className='mb-6 text-[1.65rem] font-semibold tracking-tight sm:text-4xl'>
            {library ? '我的私人片单' : '今晚，看点什么？'}
          </h1>
          <form
            role='search'
            onSubmit={(event) => {
              event.preventDefault();
              const query = String(
                new FormData(event.currentTarget).get('q') || ''
              ).trim();
              router.push(
                query ? '/search?q=' + encodeURIComponent(query) : '/search'
              );
            }}
            className='w-full max-w-[480px] sm:w-3/4'
          >
            <SearchField
              ref={input}
              shortcut
              placeholder='输入电影、剧集或综艺名称'
            />
          </form>
          <div className='mood-actions mt-5 flex flex-wrap items-center gap-2'>
            <button
              onClick={() => setPool(library ? '收藏' : '随心')}
              className='glass-button'
            >
              <Dice5 size={17} />
              {library ? '从收藏抽一部' : '抽一部'}
            </button>
            {!library &&
              (
                [
                  ['轻松', Smile],
                  ['烧脑', Puzzle],
                  ['治愈', Leaf],
                ] as const
              ).map(([name, Icon]) => (
                <button
                  key={name}
                  onClick={() => setPool(name)}
                  aria-label={'抽一部' + name + '的影片'}
                  className='glass-button mood-button'
                >
                  <Icon size={15} className='mood-icon' />
                  {name}
                </button>
              ))}
          </div>
        </section>
        {pool && (
          <FilmDraw
            initial={pool}
            feed={feed}
            favorites={favorites ?? {}}
            records={records ?? {}}
            onClose={() => setPool(undefined)}
          />
        )}
        {library && (
          <FavoriteLibrary favorites={favorites} records={records ?? {}} />
        )}
        <div hidden={library}>
          <ContinueWatching records={records} />
          {(['movie', 'tv', 'show'] as const).map((category) => (
            <DiscoverRow
              key={category}
              category={category}
              items={feed[category]}
              onLoad={updateFeed}
            />
          ))}
        </div>
      </div>
      {announcement && showAnnouncement && (
        <div
          className={`fixed inset-0 z-[700] flex items-center justify-center bg-slate-950/30 backdrop-blur-sm dark:bg-black/50 p-4 transition-opacity duration-300 ${
            showAnnouncement ? '' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className='glass-float w-full max-w-md p-6 sm:p-7'>
            <div className='flex justify-between items-start mb-4'>
              <h3 className='text-xl font-semibold tracking-tight'>站点公告</h3>
              <button
                onClick={() => handleCloseAnnouncement(announcement)}
                className='rounded-full p-1 hover:bg-[var(--film)]'
                aria-label='关闭'
              >
                <X size={18} />
              </button>
            </div>
            <div className='mb-6'>
              <p className='leading-relaxed text-[var(--muted-foreground)]'>
                {announcement}
              </p>
            </div>
            <button
              onClick={() => handleCloseAnnouncement(announcement)}
              className='glass-button min-h-[44px] w-full'
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </PageLayout>
  );
}

export default function Home() {
  return (
    <Suspense>
      <HomeClient />
    </Suspense>
  );
}
