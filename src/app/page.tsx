'use client';

import {
  Bookmark,
  Compass,
  Dice5,
  Leaf,
  Puzzle,
  Search,
  Smile,
  X,
} from 'lucide-react';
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
          className='flex h-16 items-center gap-3 text-sm font-semibold sm:gap-6'
        >
          {[
            { label: '发现', icon: Compass, value: false },
            { label: '我的收藏', icon: Bookmark, value: true },
          ].map(({ label, icon: Icon, value }) => (
            <button
              key={label}
              aria-pressed={library === value}
              onClick={() => setLibrary(value)}
              className={
                'flex items-center gap-1.5 border-b-2 py-2 sm:gap-2 ' +
                (library === value
                  ? 'border-teal-600 text-teal-700 dark:text-teal-300'
                  : 'border-transparent text-slate-500 dark:text-slate-400')
              }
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
        <section className='moon-bay relative isolate mb-7 flex min-h-[228px] flex-col justify-center overflow-hidden rounded-3xl p-5 text-white sm:min-h-[278px] sm:px-9 sm:py-8 lg:px-11'>
          <span aria-hidden className='moon-trail' />
          <h1 className='mb-5 text-[1.65rem] font-bold tracking-tight sm:text-4xl'>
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
            className='flex w-full max-w-[480px] items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 shadow-lg focus-within:ring-2 focus-within:ring-teal-300 sm:w-3/4'
          >
            <Search className='shrink-0 text-slate-400' size={19} />
            <input
              ref={input}
              name='q'
              aria-label='搜索影片'
              placeholder='输入电影、剧集或综艺名称'
              className='min-w-0 flex-1 border-0 bg-transparent p-0 py-2 focus:ring-0 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none'
            />
            <kbd
              aria-hidden
              className='mr-2 hidden rounded border px-2 text-sm text-slate-400 lg:block'
            >
              /
            </kbd>
            <button className='rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-medium hover:bg-teal-800'>
              搜索
            </button>
          </form>
          <div className='mt-4 flex flex-wrap items-center gap-1.5 sm:gap-2'>
            <button
              onClick={() => setPool(library ? '收藏' : '随心')}
              className='inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-amber-200 sm:px-4 sm:text-sm'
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
                  className='inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/25 px-2.5 py-2 text-xs font-medium backdrop-blur-sm transition-colors hover:bg-white/20 sm:px-3.5 sm:text-sm'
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
          className={`fixed inset-0 z-[700] flex items-center justify-center bg-black/50 backdrop-blur-sm dark:bg-black/70 p-4 transition-opacity duration-300 ${
            showAnnouncement ? '' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className='w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900 transform transition-all duration-300 hover:shadow-2xl'>
            <div className='flex justify-between items-start mb-4'>
              <h3 className='text-2xl font-bold tracking-tight text-gray-800 dark:text-white border-b border-teal-500 pb-1'>
                站点公告
              </h3>
              <button
                onClick={() => handleCloseAnnouncement(announcement)}
                className='text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-white transition-colors'
                aria-label='关闭'
              >
                <X size={18} />
              </button>
            </div>
            <div className='mb-6'>
              <div className='relative overflow-hidden rounded-lg mb-4 bg-teal-50 dark:bg-teal-900/20'>
                <div className='absolute inset-y-0 left-0 w-1.5 bg-teal-500 dark:bg-teal-400'></div>
                <p className='ml-4 text-gray-600 dark:text-gray-300 leading-relaxed'>
                  {announcement}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleCloseAnnouncement(announcement)}
              className='w-full rounded-lg bg-gradient-to-r from-teal-600 to-teal-700 px-4 py-3 text-white font-medium shadow-md hover:shadow-lg hover:from-teal-700 hover:to-teal-800 dark:from-teal-600 dark:to-teal-700 dark:hover:from-teal-700 dark:hover:to-teal-800 transition-all duration-300 transform hover:-translate-y-0.5'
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
