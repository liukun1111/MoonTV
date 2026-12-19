'use client';

import {
  ArrowLeft,
  Bookmark,
  ChevronUp,
  History,
  RotateCw,
  SearchX,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

import {
  addSearchHistory,
  clearSearchHistory,
  deleteSearchHistory,
  getSearchHistory,
  subscribeToDataUpdates,
} from '@/lib/db.client';
import { curated } from '@/lib/screening';
import { SearchResult } from '@/lib/types';
import { isAdult, scopeParam } from '@/lib/yellow';

import AdultShelf from '@/components/AdultShelf';
import PageLayout from '@/components/PageLayout';
import ParticleLoader from '@/components/ParticleLoader';
import ScrollableRow from '@/components/ScrollableRow';
import { SearchField } from '@/components/SearchField';
import { useSection } from '@/components/SectionContext';
import VideoCard from '@/components/VideoCard';

function SearchPageClient() {
  const { adult } = useSection();
  // 搜索历史
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  // 返回顶部按钮显示状态
  const [showBackToTop, setShowBackToTop] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get('q')?.trim() || '';
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState(query);
  const [isLoading, setIsLoading] = useState(Boolean(query));
  const [showResults, setShowResults] = useState(Boolean(query));
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  // 获取默认聚合设置：只读取用户本地设置，默认为 true
  const getDefaultAggregate = () => {
    if (typeof window !== 'undefined') {
      const userSetting = localStorage.getItem('defaultAggregateSearch');
      if (userSetting !== null) {
        return userSetting !== 'false';
      }
    }
    return true; // 默认启用聚合
  };

  const [viewMode, setViewMode] = useState<'agg' | 'all'>(() => {
    return getDefaultAggregate() ? 'agg' : 'all';
  });

  // 聚合后的结果（按标题和年份分组）
  const aggregatedResults = useMemo(() => {
    const map = new Map<string, SearchResult[]>();
    searchResults.forEach((item) => {
      // 使用 title + year + type 作为键，year 必然存在，但依然兜底 'unknown'
      const key = `${item.title.replaceAll(' ', '')}-${
        item.year || 'unknown'
      }-${item.episodes.length === 1 ? 'movie' : 'tv'}`;
      const arr = map.get(key) || [];
      arr.push(item);
      map.set(key, arr);
    });
    return Array.from(map.entries()).sort((a, b) => {
      // 优先排序：标题与搜索词完全一致的排在前面
      const aExactMatch = a[1][0].title
        .replaceAll(' ', '')
        .includes(query.replaceAll(' ', ''));
      const bExactMatch = b[1][0].title
        .replaceAll(' ', '')
        .includes(query.replaceAll(' ', ''));

      if (aExactMatch && !bExactMatch) return -1;
      if (!aExactMatch && bExactMatch) return 1;

      // 年份排序
      if (a[1][0].year === b[1][0].year) {
        return a[0].localeCompare(b[0]);
      } else {
        // 处理 unknown 的情况
        const aYear = a[1][0].year;
        const bYear = b[1][0].year;

        if (aYear === 'unknown' && bYear === 'unknown') {
          return 0;
        } else if (aYear === 'unknown') {
          return 1; // a 排在后面
        } else if (bYear === 'unknown') {
          return -1; // b 排在后面
        } else {
          // 都是数字年份，按数字大小排序（大的在前面）
          return aYear > bYear ? -1 : 1;
        }
      }
    });
  }, [searchResults, query]);

  useEffect(() => {
    // 无搜索参数时聚焦搜索框
    !adult &&
      !searchParams.get('q') &&
      document.getElementById('searchInput')?.focus();

    // 初始加载搜索历史
    if (!adult)
      getSearchHistory()
        .then(setSearchHistory)
        .catch(() => undefined);

    // 监听搜索历史更新事件
    const unsubscribe = adult
      ? undefined
      : subscribeToDataUpdates(
          'searchHistoryUpdated',
          (newHistory: string[]) => {
            setSearchHistory(newHistory);
          }
        );

    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      unsubscribe?.();
      window.removeEventListener('scroll', handleScroll);
    };
  }, [adult, searchParams]);

  useEffect(() => {
    setSearchQuery(query);
    if (!query) {
      setIsLoading(false);
      setShowResults(false);
      return;
    }
    const controller = new AbortController();
    const signal = controller.signal;
    const fetchSearchResults = async () => {
      setFailed(false);
      setShowResults(true);
      try {
        setIsLoading(true);
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}&${scopeParam(
            adult
          )}`,
          { signal, cache: adult ? 'no-store' : 'default' }
        );
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (signal.aborted) return;
        const results = data.results.filter(
          (item: SearchResult) => isAdult(item) === adult
        );
        setSearchResults(
          results.sort((a: SearchResult, b: SearchResult) => {
            // 优先排序：标题与搜索词完全一致的排在前面
            const aExactMatch = a.title === query.trim();
            const bExactMatch = b.title === query.trim();

            if (aExactMatch && !bExactMatch) return -1;
            if (!aExactMatch && bExactMatch) return 1;

            // 如果都匹配或都不匹配，则按原来的逻辑排序
            if (a.year === b.year) {
              return a.title.localeCompare(b.title);
            } else {
              // 处理 unknown 的情况
              if (a.year === 'unknown' && b.year === 'unknown') {
                return 0;
              } else if (a.year === 'unknown') {
                return 1; // a 排在后面
              } else if (b.year === 'unknown') {
                return -1; // b 排在后面
              } else {
                // 都是数字年份，按数字大小排序（大的在前面）
                return parseInt(a.year) > parseInt(b.year) ? -1 : 1;
              }
            }
          })
        );
      } catch {
        if (signal.aborted) return;
        setFailed(true);
        setSearchResults([]);
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    };

    fetchSearchResults();
    return () => controller.abort();
  }, [query, retry, adult]);

  useEffect(() => {
    if (!adult && query) addSearchHistory(query).catch(() => undefined);
  }, [query, adult]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim().replace(/\s+/g, ' ');
    if (!trimmed) return;

    if (trimmed === query) setRetry((value) => value + 1);
    else if (adult) router.replace('/adult?q=' + encodeURIComponent(trimmed));
    else router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const count =
    viewMode === 'agg' ? aggregatedResults.length : searchResults.length;
  const [suggestions, setSuggestions] = useState(0);
  const sample = curated.slice(suggestions * 6, suggestions * 6 + 6);

  return (
    <PageLayout activePath={adult ? '/adult' : '/search'}>
      <div className='wrap browse-page'>
        <div className='search-heading'>
          {adult && (
            <div className='mx-auto mb-5 max-w-2xl'>
              <div className='mb-5 flex items-center justify-between text-sm font-medium'>
                <Link
                  href='/'
                  replace
                  className='flex items-center gap-1 rounded-lg py-2 text-slate-600 dark:text-slate-300'
                >
                  <ArrowLeft size={16} />
                  退出专区
                </Link>
                {query && (
                  <Link
                    href='/adult'
                    replace
                    className='flex items-center gap-1 rounded-lg py-2 text-[var(--primary)]'
                  >
                    <Bookmark size={16} />
                    专区片单
                  </Link>
                )}
              </div>
              <h1 className='flex items-center gap-2 text-2xl font-bold'>
                成人专区
                <span className='rounded-md bg-slate-800 px-2 py-1 text-xs font-semibold text-white dark:bg-slate-700'>
                  18+
                </span>
              </h1>
              <p className='mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400'>
                仅搜索成人分类。收藏和观看进度单独保存。
              </p>
            </div>
          )}

          {!adult && <h1 className={query ? 'sr-only' : ''}>搜索影片</h1>}
          <form
            onSubmit={handleSearch}
            role='search'
            className='max-w-2xl mx-auto'
          >
            <SearchField
              id='searchInput'
              aria-label={adult ? '搜索专区影片' : '搜索影片'}
              autoComplete='off'
              disableEmpty
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={adult ? '输入专区影片名称' : '搜索电影、剧集或综艺'}
            />
          </form>
        </div>
        {isLoading ? (
          <div className='search-loading'>
            <ParticleLoader label='正在搜索片源' />
          </div>
        ) : failed && showResults ? (
          <div role='alert' className='empty-state'>
            <SearchX size={36} />
            <h2>暂时无法搜索</h2>
            <button
              onClick={() => setRetry((n) => n + 1)}
              className='glass-button'
            >
              <RotateCw size={16} />
              重新搜索
            </button>
          </div>
        ) : showResults ? (
          <section>
            <div className='shelf-header'>
              <h2>
                搜索结果 <small>{count}</small>
              </h2>
              <div
                role='group'
                aria-label='显示方式'
                className='glass-track result-modes'
              >
                <button
                  className='glass-item'
                  aria-pressed={viewMode === 'agg'}
                  onClick={() => setViewMode('agg')}
                >
                  按影片
                </button>
                <button
                  className='glass-item'
                  aria-pressed={viewMode === 'all'}
                  onClick={() => setViewMode('all')}
                >
                  按片源
                </button>
              </div>
            </div>
            <div key={viewMode} className='media-grid'>
              {viewMode === 'agg'
                ? aggregatedResults.map(([key, group], index) => (
                    <VideoCard
                      priority={index < 2}
                      key={key}
                      from='search'
                      items={group}
                      query={query !== group[0].title ? query : ''}
                    />
                  ))
                : searchResults.map((item, index) => (
                    <VideoCard
                      priority={index < 2}
                      key={item.source + '+' + item.id}
                      id={item.id}
                      title={item.title}
                      poster={item.poster}
                      episodes={item.episodes.length}
                      source={item.source}
                      source_name={item.source_name}
                      douban_id={item.douban_id?.toString()}
                      query={query !== item.title ? query : ''}
                      year={item.year}
                      from='search'
                      type={item.episodes.length > 1 ? 'tv' : 'movie'}
                    />
                  ))}
            </div>
            {!searchResults.length && (
              <div className='empty-state'>
                <SearchX size={36} />
                <h2>
                  {adult ? '未找到符合专区分类的结果' : '没有找到相关影片'}
                </h2>
                <p>试试缩短片名，或换一个关键词。</p>
                <button
                  className='glass-button'
                  onClick={() =>
                    document
                      .querySelector<HTMLInputElement>('#searchInput')
                      ?.select()
                  }
                >
                  修改关键词
                </button>
              </div>
            )}
          </section>
        ) : adult ? (
          <AdultShelf />
        ) : (
          <>
            {!!searchHistory.length && (
              <section className='recent-search'>
                <div className='shelf-header'>
                  <h2>最近搜索</h2>
                  <button
                    className='more-link'
                    onClick={() => clearSearchHistory()}
                  >
                    清空记录
                  </button>
                </div>
                <div className='recent-terms'>
                  {searchHistory.map((term) => (
                    <span key={term} className='glass-button'>
                      <Link href={'/search?q=' + encodeURIComponent(term)}>
                        <History size={15} />
                        <span>{term}</span>
                      </Link>
                      <button
                        aria-label={'删除搜索历史 ' + term}
                        onClick={() => deleteSearchHistory(term)}
                      >
                        <X size={15} />
                      </button>
                    </span>
                  ))}
                </div>
              </section>
            )}
            <ScrollableRow
              title='不妨看看'
              actions={
                <button
                  className='more-link'
                  onClick={() => setSuggestions((i) => (i + 1) % 3)}
                >
                  <RotateCw size={15} />
                  换一批
                </button>
              }
            >
              {sample.map((item, index) => (
                <VideoCard
                  priority={index < 2}
                  key={item.title}
                  {...item}
                  type={item.category}
                  from='douban'
                />
              ))}
            </ScrollableRow>
          </>
        )}
      </div>
      {showBackToTop && (
        <button
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                .matches
                ? 'auto'
                : 'smooth',
            })
          }
          className='glass-icon to-top'
          aria-label='返回顶部'
        >
          <ChevronUp />
        </button>
      )}
    </PageLayout>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<ParticleLoader label='正在加载搜索' />}>
      <SearchPageClient />
    </Suspense>
  );
}
