'use client';

import { Bookmark, Dice5, Heart, History } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { identity } from '@/lib/screening';

import ContinueWatching from '@/components/ContinueWatching';
import FavoriteLibrary from '@/components/FavoriteLibrary';
import FilmDraw from '@/components/FilmDraw';
import PageLayout from '@/components/PageLayout';
import ParticleLoader from '@/components/ParticleLoader';
import { useHomeLibrary } from '@/components/useHomeLibrary';
import VideoCard from '@/components/VideoCard';
import { useWatchlist } from '@/components/Watchlist';

function Library() {
  const { favorites, records } = useHomeLibrary();
  const { items } = useWatchlist();
  const [drawing, setDrawing] = useState(false);
  const tabs = [
    { key: 'later', label: '想看', icon: Bookmark, count: items?.length },
    {
      key: 'favorites',
      label: '收藏',
      icon: Heart,
      count: favorites && Object.keys(favorites).length,
    },
    {
      key: 'history',
      label: '观看记录',
      icon: History,
      count: records && Object.keys(records).length,
    },
  ];
  const param = useSearchParams().get('tab');
  const current = tabs.find((tab) => tab.key === param) || tabs[0];

  return (
    <PageLayout activePath='/library'>
      <div className='wrap browse-page'>
        <div className='page-heading'>
          <h1>我的片单</h1>
          {current.key === 'favorites' && !!current.count && (
            <button className='glass-button' onClick={() => setDrawing(true)}>
              <Dice5 size={17} />
              从收藏抽一部
            </button>
          )}
        </div>
        <nav className='library-tabs' aria-label='片单分类'>
          {tabs.map(({ key, label, icon: Icon, count }) => (
            <Link
              key={key}
              href={key === 'later' ? '/library' : '/library?tab=' + key}
              aria-current={key === current.key ? 'page' : undefined}
            >
              <Icon size={17} />
              {label}
              <span>{count ?? ''}</span>
            </Link>
          ))}
        </nav>
        {current.count == null ? (
          <ParticleLoader compact label='正在读取片单' />
        ) : !current.count ? (
          <div className='empty-state'>
            <current.icon size={38} />
            <h2>
              {current.key === 'later'
                ? '想看的片子，先放这里'
                : current.key === 'history'
                ? '还没有观看记录'
                : '还没有收藏'}
            </h2>
            <p>
              {current.key === 'later'
                ? '点一下海报上的加号，片名就会保存在这台设备的浏览器里。'
                : current.key === 'history'
                ? '播放过的影片会在这里保留进度。'
                : '在搜索结果或播放页点爱心，收藏带片源的影片。'}
            </p>
            <Link
              className='primary-action'
              href={current.key === 'favorites' ? '/search' : '/'}
            >
              {current.key === 'favorites' ? '去搜索' : '去首页选片'}
            </Link>
          </div>
        ) : current.key === 'favorites' ? (
          <FavoriteLibrary favorites={favorites} records={records ?? {}} />
        ) : current.key === 'history' ? (
          <ContinueWatching all records={records} />
        ) : (
          <>
            <p className='library-note'>想看仅保存在当前浏览器</p>
            <div className='media-grid'>
              {items?.map((item) => (
                <VideoCard
                  key={identity(item)}
                  {...item}
                  from='douban'
                  type={item.category}
                />
              ))}
            </div>
          </>
        )}
        {drawing && (
          <FilmDraw
            initial='收藏'
            feed={{}}
            favorites={favorites ?? {}}
            records={records ?? {}}
            onClose={() => setDrawing(false)}
          />
        )}
      </div>
    </PageLayout>
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<ParticleLoader label='正在读取片单' />}>
      <Library />
    </Suspense>
  );
}
