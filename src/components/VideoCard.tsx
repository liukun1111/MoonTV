/* eslint-disable @typescript-eslint/no-explicit-any */

import { ExternalLink, Heart, Play, Star, X } from 'lucide-react';
import Link from 'next/link';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { generateStorageKey } from '@/lib/db.client';
import { SearchResult } from '@/lib/types';

import Poster from '@/components/Poster';
import { useSection } from '@/components/SectionContext';

import { WatchButton } from './Watchlist';

// 对静止的链接测量位置，只变换内部海报，避免边缘追随鼠标抖动。
function tilt(event: React.PointerEvent<HTMLAnchorElement>) {
  if (
    event.pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return;
  const anchor = event.currentTarget;
  const rect = anchor.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = Math.min(1, (event.clientY - rect.top) / (rect.width * 1.5));
  anchor.style.setProperty('--tilt-x', ((0.5 - y) * 7).toFixed(2) + 'deg');
  anchor.style.setProperty('--tilt-y', ((x - 0.5) * 8).toFixed(2) + 'deg');
  anchor.style.setProperty('--glint-x', Math.round(x * 100) + '%');
  anchor.style.setProperty('--glint-y', Math.round(y * 100) + '%');
}

interface VideoCardProps {
  id?: string;
  source?: string;
  title?: string;
  query?: string;
  poster?: string;
  alternatePoster?: string;
  episodes?: number;
  source_name?: string;
  progress?: number;
  year?: string;
  from: 'playrecord' | 'favorite' | 'search' | 'douban';
  currentEpisode?: number;
  douban_id?: string;
  onDelete?: () => void;
  rate?: string;
  items?: SearchResult[];
  type?: string;
  priority?: boolean;
}

export default function VideoCard({
  id,
  title = '',
  query = '',
  poster = '',
  alternatePoster,
  episodes,
  source,
  source_name,
  progress = 0,
  year,
  from,
  currentEpisode,
  douban_id,
  onDelete,
  rate,
  items,
  type = '',
  priority,
}: VideoCardProps) {
  const { adult, library } = useSection();
  const {
    deleteFavorite,
    deletePlayRecord,
    isFavorited,
    saveFavorite,
    subscribeToDataUpdates,
  } = library;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [favorited, setFavorited] = useState(from === 'favorite');

  const isAggregate = from === 'search' && !!items?.length;

  const aggregateData = useMemo(() => {
    if (!isAggregate || !items) return null;
    const countMap = new Map<string | number, number>();
    const episodeCountMap = new Map<number, number>();
    items.forEach((item) => {
      if (item.douban_id && item.douban_id !== 0) {
        countMap.set(item.douban_id, (countMap.get(item.douban_id) || 0) + 1);
      }
      const len = item.episodes?.length || 0;
      if (len > 0) {
        episodeCountMap.set(len, (episodeCountMap.get(len) || 0) + 1);
      }
    });

    const getMostFrequent = <T extends string | number>(
      map: Map<T, number>
    ) => {
      let maxCount = 0;
      let result: T | undefined;
      map.forEach((cnt, key) => {
        if (cnt > maxCount) {
          maxCount = cnt;
          result = key;
        }
      });
      return result;
    };

    return {
      first: items[0],
      mostFrequentDoubanId: getMostFrequent(countMap),
      mostFrequentEpisodes: getMostFrequent(episodeCountMap) || 0,
    };
  }, [isAggregate, items]);

  const actualTitle = aggregateData?.first.title ?? title;
  const actualPoster = aggregateData?.first.poster ?? poster;
  const actualSource = aggregateData?.first.source ?? source;
  const actualId = aggregateData?.first.id ?? id;
  const actualDoubanId = String(
    aggregateData?.mostFrequentDoubanId ?? douban_id ?? ''
  );
  const actualEpisodes = aggregateData?.mostFrequentEpisodes ?? episodes;
  const actualYear = aggregateData?.first.year ?? year;
  const actualQuery = query || '';
  const actualSearchType = isAggregate
    ? aggregateData?.first.episodes?.length === 1
      ? 'movie'
      : 'tv'
    : type === 'show'
    ? 'tv'
    : type;

  // 获取收藏状态
  useEffect(() => {
    if (from === 'douban' || !actualSource || !actualId) return;

    const fetchFavoriteStatus = async () => {
      try {
        const fav = await isFavorited(actualSource, actualId);
        setFavorited(fav);
      } catch (err) {
        setError('无法读取收藏');
      }
    };

    fetchFavoriteStatus();

    // 监听收藏状态更新事件
    const storageKey = generateStorageKey(actualSource, actualId);
    const unsubscribe = subscribeToDataUpdates(
      'favoritesUpdated',
      (newFavorites: Record<string, any>) => {
        // 检查当前项目是否在新的收藏列表中
        const isNowFavorited = !!newFavorites[storageKey];
        setFavorited(isNowFavorited);
      }
    );

    return unsubscribe;
  }, [from, actualSource, actualId, isFavorited, subscribeToDataUpdates]);

  const handleToggleFavorite = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (from === 'douban' || !actualSource || !actualId) return;
      setBusy(true);
      setError('');
      try {
        if (favorited) {
          // 如果已收藏，删除收藏
          await deleteFavorite(actualSource, actualId);
          setFavorited(false);
        } else {
          // 如果未收藏，添加收藏
          await saveFavorite(actualSource, actualId, {
            title: actualTitle,
            source_name: source_name || aggregateData?.first.source_name || '',
            year: actualYear || '',
            cover: actualPoster,
            search_title: adult ? actualTitle : actualQuery || actualTitle,
            total_episodes: actualEpisodes ?? 1,
            save_time: Date.now(),
          });
          setFavorited(true);
        }
      } catch (err) {
        setError('未能更新收藏，请重试');
      } finally {
        setBusy(false);
      }
    },
    [
      from,
      actualSource,
      actualId,
      actualTitle,
      source_name,
      aggregateData,
      adult,
      actualYear,
      actualPoster,
      actualQuery,
      actualEpisodes,
      favorited,
      deleteFavorite,
      saveFavorite,
    ]
  );

  const handleDeleteRecord = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (from !== 'playrecord' || !actualSource || !actualId) return;
      try {
        await deletePlayRecord(actualSource, actualId);
        onDelete?.();
      } catch (err) {
        setError('未能删除记录，请重试');
      }
    },
    [from, actualSource, actualId, onDelete, deletePlayRecord]
  );

  const params = new URLSearchParams({ title: actualTitle.trim() });
  if (actualYear) params.set('year', actualYear);
  if (actualSearchType) params.set('stype', actualSearchType);
  if (from !== 'douban' && actualSource && actualId) {
    params.set('source', actualSource);
    params.set('id', actualId);
    if (isAggregate) params.set('prefer', 'true');
    if (actualQuery) params.set('stitle', actualQuery.trim());
  }
  const target = (adult ? '/adult/play?' : '/play?') + params;
  const origin = isAggregate ? items?.length + ' 个片源' : source_name;
  const episodeLabel =
    actualEpisodes && actualEpisodes > 1
      ? currentEpisode
        ? '第 ' + currentEpisode + ' 集'
        : '全 ' + actualEpisodes + ' 集'
      : '';
  const yearLabel = actualYear && actualYear !== 'unknown' ? actualYear : '';
  const badge = Number(rate) > 0 ? rate : '';
  const progressValue = Math.min(100, Math.max(0, Math.round(progress)));
  const details = [yearLabel, origin].filter(Boolean).join(' · ');
  return (
    <article className='movie-card'>
      <Link
        href={target}
        prefetch={false}
        className='card-link'
        onPointerMove={tilt}
        aria-label={'播放《' + actualTitle + '》'}
      >
        <div className='poster-frame'>
          <Poster
            priority={priority}
            src={actualPoster}
            alternateSrc={alternatePoster}
            title={actualTitle}
            year={actualYear}
          />
          {episodeLabel && (
            <span className='episode-badge'>{episodeLabel}</span>
          )}
          <div className='card-play' aria-hidden>
            <Play fill='currentColor' size={21} />
          </div>
          {progress > 0 && (
            <div
              className='card-progress'
              aria-label={'已看 ' + progressValue + '%'}
            >
              <span style={{ width: progressValue + '%' }} />
            </div>
          )}
        </div>
        <div className='card-title' title={actualTitle}>
          {actualTitle}
        </div>
        {(details || badge) && (
          <div className='card-details'>
            <span>{details}</span>
            {badge && (
              <span className='card-rating'>
                <Star fill='currentColor' size={13} />
                {badge}
              </span>
            )}
          </div>
        )}
      </Link>
      <div className='card-actions'>
        {from === 'douban' ? (
          <WatchButton
            compact
            item={{
              title: actualTitle,
              year: actualYear || '',
              category:
                type === 'show' ? 'show' : type === 'tv' ? 'tv' : 'movie',
              poster: actualPoster,
              rate,
            }}
          />
        ) : (
          <button
            className='card-action like'
            aria-pressed={favorited}
            disabled={busy}
            title={favorited ? '取消收藏' : '收藏'}
            aria-label={
              (favorited ? '取消收藏' : '收藏') + '《' + actualTitle + '》'
            }
            onClick={handleToggleFavorite}
          >
            <Heart size={17} fill={favorited ? 'currentColor' : 'none'} />
          </button>
        )}
        {from === 'playrecord' && (
          <button
            className='card-action'
            onClick={handleDeleteRecord}
            title='删除观看记录'
            aria-label={'删除《' + actualTitle + '》的观看记录'}
          >
            <X size={17} />
          </button>
        )}
        {!adult && Number(actualDoubanId) > 0 && (
          <a
            href={
              'https://movie.douban.com/subject/' +
              encodeURIComponent(actualDoubanId) +
              '/'
            }
            rel='noopener noreferrer'
            target='_blank'
            title='在豆瓣查看'
            aria-label={'在豆瓣查看《' + actualTitle + '》'}
            className='card-action'
          >
            <ExternalLink size={16} />
          </a>
        )}
      </div>
      {error && (
        <span className='card-error' role='alert'>
          {error}
        </span>
      )}
    </article>
  );
}
