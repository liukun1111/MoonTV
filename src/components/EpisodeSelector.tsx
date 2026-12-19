'use client';

import { ArrowDownUp, Check, Search } from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { SearchResult } from '@/lib/types';
import { getVideoResolutionFromM3u8 } from '@/lib/utils';

import ParticleLoader from './ParticleLoader';
import Poster from './Poster';
import { useSection } from './SectionContext';

// 定义视频信息类型
interface VideoInfo {
  quality: string;
  loadSpeed: string;
  pingTime: number;
  hasError?: boolean; // 添加错误状态标识
}

interface EpisodeSelectorProps {
  /** 总集数 */
  totalEpisodes: number;
  /** 每页显示多少集，默认 50 */
  episodesPerPage?: number;
  /** 当前选中的集数（1 开始） */
  value?: number;
  /** 用户点击选集后的回调 */
  onChange?: (episodeNumber: number) => void;
  /** 换源相关 */
  onSourceChange?: (source: string, id: string, title: string) => void;
  currentSource?: string;
  currentId?: string;
  videoTitle?: string;
  videoYear?: string;
  availableSources?: SearchResult[];
  sourceSearchLoading?: boolean;
  sourceSearchError?: string | null;
  /** 预计算的测速结果，避免重复测速 */
  precomputedVideoInfo?: Map<string, VideoInfo>;
}

// 只滚动选集栏，不让续播或自动连播把整个页面拉离播放器。
function revealEpisode(grid: HTMLDivElement, button: HTMLButtonElement) {
  const panel = grid.getBoundingClientRect();
  const item = button.getBoundingClientRect();
  if (item.top < panel.top) grid.scrollTop += item.top - panel.top;
  else if (item.bottom > panel.bottom)
    grid.scrollTop += item.bottom - panel.bottom;
}

function moveFocus(event: React.KeyboardEvent<HTMLDivElement>) {
  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    !(event.target instanceof HTMLButtonElement)
  )
    return;
  const grid = event.currentTarget;
  const buttons = Array.from(grid.querySelectorAll('button'));
  const index = buttons.indexOf(event.target);
  const secondRow = buttons.findIndex(
    (button) => button.offsetTop !== buttons[0].offsetTop
  );
  const columns = secondRow > 0 ? secondRow : buttons.length;
  let next;
  switch (event.key) {
    case 'ArrowLeft':
      next = index - 1;
      break;
    case 'ArrowRight':
      next = index + 1;
      break;
    case 'ArrowUp':
      next = index - columns;
      break;
    case 'ArrowDown':
      next = index + columns;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = buttons.length - 1;
      break;
    default:
      return;
  }
  // 保留 Alt + 方向键换集；普通方向键在选集栏内不触发快进和音量。
  event.preventDefault();
  const button = buttons[next];
  if (!button) return;
  button.focus({ preventScroll: true });
  revealEpisode(grid, button);
}

/**
 * 选集组件，支持分页、自动滚动聚焦当前分页标签，以及换源功能。
 */
const EpisodeSelector: React.FC<EpisodeSelectorProps> = ({
  totalEpisodes,
  episodesPerPage = 50,
  value = 1,
  onChange,
  onSourceChange,
  currentSource,
  currentId,
  videoTitle,
  availableSources = [],
  sourceSearchLoading = false,
  sourceSearchError = null,
  precomputedVideoInfo,
}) => {
  const { adult } = useSection();

  const pageCount = Math.ceil(totalEpisodes / episodesPerPage);
  const [videoInfoMap, setVideoInfoMap] = useState<Map<string, VideoInfo>>(
    () => new Map(precomputedVideoInfo)
  );
  const [activeTab, setActiveTab] = useState<'episodes' | 'sources'>(
    totalEpisodes > 1 ? 'episodes' : 'sources'
  );
  const [descending, setDescending] = useState(false);
  const selectedPage = Math.floor((value - 1) / episodesPerPage);
  const [page, setPage] = useState(selectedPage);
  const ranges = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [optimizationEnabled] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem('enableOptimization') !== 'false'
  );

  useEffect(() => {
    setPage(selectedPage);
    if (totalEpisodes <= 1) setActiveTab('sources');
  }, [selectedPage, totalEpisodes]);
  useEffect(() => {
    const row = ranges.current;
    const selected = row?.querySelector<HTMLButtonElement>(
      'button[aria-pressed=true]'
    );
    if (row && selected)
      row.scrollTo({
        left:
          selected.offsetLeft - (row.clientWidth - selected.offsetWidth) / 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      });
  }, [page, descending, activeTab]);

  useEffect(() => {
    const list = grid.current;
    const current = list?.querySelector<HTMLButtonElement>(
      'button[aria-current]'
    );
    if (list && current) revealEpisode(list, current);
  }, [value, page, activeTab]);

  // 预选时测过的片源直接复用。手动切到换源时再补齐其他测速结果。
  const pending = useRef(new Set<string>());
  useEffect(() => {
    if (!optimizationEnabled || activeTab !== 'sources') return;
    const candidates = availableSources.filter((source) => {
      const key = source.source + '-' + source.id;
      return (
        source.episodes?.length &&
        !videoInfoMap.has(key) &&
        !pending.current.has(key)
      );
    });
    const measure = async (source: SearchResult) => {
      const key = source.source + '-' + source.id;
      if (pending.current.has(key)) return;
      pending.current.add(key);
      try {
        const result = await getVideoResolutionFromM3u8(
          source.episodes[1] || source.episodes[0]
        );
        setVideoInfoMap((old) => new Map(old).set(key, result));
      } catch {
        setVideoInfoMap((old) =>
          new Map(old).set(key, {
            quality: '',
            loadSpeed: '',
            pingTime: 0,
            hasError: true,
          })
        );
      } finally {
        pending.current.delete(key);
      }
    };
    // 每次收到结果仅补齐空位，快速切换标签也不会重复启动同一片源的测速。
    candidates.slice(0, Math.max(0, 4 - pending.current.size)).forEach(measure);
  }, [activeTab, availableSources, optimizationEnabled, videoInfoMap]);

  const pages = useMemo(
    () =>
      Array.from({ length: pageCount }, (_, i) => {
        const index = descending ? pageCount - 1 - i : i;
        const first = index * episodesPerPage + 1;
        const last = Math.min(first + episodesPerPage - 1, totalEpisodes);
        return {
          index,
          label: descending ? last + '–' + first : first + '–' + last,
        };
      }),
    [descending, pageCount, episodesPerPage, totalEpisodes]
  );
  const start = page * episodesPerPage + 1;
  const end = Math.min(start + episodesPerPage - 1, totalEpisodes);
  const episodes = Array.from(
    { length: Math.max(0, end - start + 1) },
    (_, i) => (descending ? end - i : start + i)
  );
  const selected = (item: SearchResult) =>
    item.source === currentSource && item.id === currentId;
  const sources = [...availableSources].sort(
    (a, b) => Number(selected(b)) - Number(selected(a))
  );

  return (
    <section className='episode-panel glass-panel'>
      <div className='episode-tabs'>
        {totalEpisodes > 1 && (
          <button
            aria-pressed={activeTab === 'episodes'}
            onClick={() => setActiveTab('episodes')}
          >
            选集 <span>{totalEpisodes}</span>
          </button>
        )}
        <button
          aria-pressed={activeTab === 'sources'}
          onClick={() => setActiveTab('sources')}
        >
          换源 <span>{sources.length}</span>
        </button>
        {activeTab === 'episodes' && (
          <button
            className='episode-sort'
            aria-label={descending ? '按正序排列' : '按倒序排列'}
            title={descending ? '切换到正序' : '切换到倒序'}
            onClick={() => setDescending((old) => !old)}
          >
            <ArrowDownUp size={15} />
            {descending ? '倒序' : '正序'}
          </button>
        )}
      </div>
      {activeTab === 'episodes' ? (
        <>
          {pageCount > 1 && (
            <div className='episode-ranges scrollbar-hide' ref={ranges}>
              {pages.map(({ index, label }) => (
                <button
                  key={index}
                  aria-pressed={index === page}
                  onClick={() => setPage(index)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div
            key={page + (descending ? 'desc' : 'asc')}
            ref={grid}
            className='episode-grid'
            onKeyDown={moveFocus}
          >
            {episodes.map((num) => (
              <button
                key={num}
                aria-label={'第 ' + num + ' 集'}
                aria-current={num === value ? 'true' : undefined}
                onClick={() => onChange?.(num - 1)}
              >
                {num}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          {sourceSearchLoading ? (
            <ParticleLoader compact label='正在匹配片源' />
          ) : sources.length ? (
            <div className='source-list'>
              {sources.map((source) => {
                const key = source.source + '-' + source.id;
                const info = videoInfoMap.get(key);
                return (
                  <button
                    key={key}
                    className='source-item'
                    aria-pressed={selected(source)}
                    onClick={() => {
                      if (!selected(source))
                        onSourceChange?.(
                          source.source,
                          source.id,
                          source.title
                        );
                    }}
                  >
                    <span className='source-poster'>
                      <Poster
                        priority={selected(source)}
                        src={source.poster}
                        title={source.title}
                        year={source.year}
                      />
                    </span>
                    <span className='source-detail'>
                      <strong title={source.title}>{source.title}</strong>
                      <span>
                        {source.source_name}
                        {source.episodes.length > 1 &&
                          ' · ' + source.episodes.length + ' 集'}
                      </span>
                      {optimizationEnabled && (
                        <span className='source-quality'>
                          {!info
                            ? '测速中…'
                            : info.hasError
                            ? '测速失败'
                            : [
                                info.quality,
                                info.loadSpeed,
                                Number.isFinite(info.pingTime) &&
                                  Math.round(info.pingTime) + ' ms',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                        </span>
                      )}
                    </span>
                    {selected(source) && (
                      <Check size={16} aria-label='正在使用' />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className='source-empty'>
              {sourceSearchError || '暂无匹配片源'}
            </p>
          )}
          {videoTitle && (
            <Link
              className='source-search'
              href={
                (adult ? '/adult' : '/search') +
                '?q=' +
                encodeURIComponent(videoTitle)
              }
            >
              <Search size={14} />
              搜索其他片源
            </Link>
          )}
        </>
      )}
    </section>
  );
};

export default EpisodeSelector;
