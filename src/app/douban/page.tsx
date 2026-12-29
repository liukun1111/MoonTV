'use client';

import { Film, RefreshCw } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import { getDoubanCategories, getDoubanList } from '@/lib/douban.client';
import { categories, Category, curated } from '@/lib/screening';
import { DoubanItem } from '@/lib/types';

import DoubanCustomSelector from '@/components/DoubanCustomSelector';
import DoubanSelector from '@/components/DoubanSelector';
import PageLayout from '@/components/PageLayout';
import ParticleLoader from '@/components/ParticleLoader';
import { useProxyUrl } from '@/components/SiteProvider';
import VideoCard from '@/components/VideoCard';

type Custom = { name: string; query: string; type: 'movie' | 'tv' };
type Section = Category | 'custom';
const pageLimit = 25;

function Results({
  type,
  primary,
  secondary,
}: {
  type: Section;
  primary: string;
  secondary: string;
}) {
  const [items, setItems] = useState<DoubanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [retry, setRetry] = useState(0);
  const sentinel = useRef<HTMLDivElement>(null);
  const standard =
    type !== 'custom' &&
    primary === categories[type].category &&
    secondary === categories[type].type;
  const kind = type === 'custom' ? primary : type;

  // 每次切换分类或线路都会卸载旧列表，过期的请求不能覆盖新页面。
  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    const run = async () => {
      const options = { pageLimit, pageStart: offset, quiet: true };
      try {
        const data =
          type === 'custom'
            ? await getDoubanList({ ...options, tag: secondary, type: primary })
            : await getDoubanCategories({
                ...options,
                kind: categories[type].kind,
                category: primary,
                type: secondary,
              });
        if (!active) return;
        if (data.code !== 200 || !Array.isArray(data.list)) throw new Error();
        setItems((old) => (offset ? [...old, ...data.list] : data.list));
        setMore(data.list.length === pageLimit);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    const delay = window.setTimeout(run, 100);
    return () => {
      active = false;
      clearTimeout(delay);
    };
  }, [offset, retry, type, primary, secondary]);

  useEffect(() => {
    const target = sentinel.current;
    if (!target || !more || loading || failed || !window.IntersectionObserver)
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setLoading(true);
        setOffset((n) => n + pageLimit);
      },
      { rootMargin: '180px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [more, loading, failed]);

  const refresh = (
    <button
      className='more-link'
      disabled={loading}
      onClick={() => setRetry((n) => n + 1)}
    >
      <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
      重新加载
    </button>
  );
  if (!items.length && loading)
    return (
      <div className='search-loading'>
        <ParticleLoader label='正在加载片单' />
      </div>
    );
  if (!items.length && !standard)
    return (
      <div className='empty-state'>
        <Film size={36} />
        <h2>{failed ? '暂时无法获取片单' : '暂无符合条件的影片'}</h2>
        {refresh}
      </div>
    );
  const list = items.length
    ? items
    : curated.filter((i) => i.category === type).map((i) => ({ ...i, id: '' }));
  return (
    <>
      {!items.length && (
        <div className='catalog-note'>
          <span>暂时没有热门榜单，先看看精选片单</span>
          {refresh}
        </div>
      )}
      <div className='media-grid'>
        {list.map((item, index) => (
          <VideoCard
            priority={index < 6}
            key={(item.id || item.title) + '-' + index}
            title={item.title}
            poster={item.poster}
            alternatePoster={item.alternatePoster}
            year={item.year}
            douban_id={item.id}
            rate={item.rate}
            type={kind}
            from='douban'
          />
        ))}
      </div>
      {more && (
        <div className='catalog-end' ref={sentinel}>
          {loading ? (
            <ParticleLoader compact label='正在加载更多' />
          ) : failed ? (
            refresh
          ) : (
            <button
              className='glass-button'
              onClick={() => {
                setLoading(true);
                setOffset((n) => n + pageLimit);
              }}
            >
              加载更多
            </button>
          )}
        </div>
      )}
    </>
  );
}

function Catalog({ type }: { type: Section }) {
  const proxy = useProxyUrl('douban');
  const [custom, setCustom] = useState<Custom[]>();
  const [primary, setPrimary] = useState<string>(
    type === 'custom' ? '' : categories[type].category
  );
  const [secondary, setSecondary] = useState<string>(
    type === 'custom' ? '' : categories[type].type
  );
  useEffect(() => {
    if (type !== 'custom') return;
    const config = (
      window as Window & { RUNTIME_CONFIG?: { CUSTOM_CATEGORIES?: Custom[] } }
    ).RUNTIME_CONFIG;
    const list = config?.CUSTOM_CATEGORIES ?? [];
    const first = list.find((c) => c.type === 'movie') || list[0];
    setCustom(list);
    if (first) {
      setPrimary(first.type);
      setSecondary(first.query);
    }
  }, [type]);

  const controls = {
    primarySelection: primary,
    secondarySelection: secondary,
    onPrimaryChange: (next: string) => {
      setPrimary(next);
      if (type === 'custom')
        setSecondary(custom?.find((c) => c.type === next)?.query ?? '');
    },
    onSecondaryChange: setSecondary,
  };
  return (
    <PageLayout activePath={'/douban?type=' + type}>
      <div className='wrap browse-page'>
        <div className='page-heading'>
          <h1>{type === 'custom' ? '自定义片单' : categories[type].label}</h1>
        </div>
        <div className='catalog-filters'>
          {type === 'custom' ? (
            <DoubanCustomSelector
              customCategories={custom ?? []}
              {...controls}
            />
          ) : (
            <DoubanSelector type={type} {...controls} />
          )}
        </div>
        {type === 'custom' && !secondary ? (
          custom ? (
            <div className='empty-state'>
              <Film size={36} />
              还没有配置自定义片单
            </div>
          ) : (
            <ParticleLoader label='正在读取片单' compact />
          )
        ) : (
          <Results
            key={JSON.stringify([type, primary, secondary, proxy])}
            type={type}
            primary={primary}
            secondary={secondary}
          />
        )}
      </div>
    </PageLayout>
  );
}

function DoubanPageClient() {
  const param = useSearchParams().get('type');
  const type =
    param === 'show' || param === 'tv' || param === 'custom' ? param : 'movie';
  return <Catalog key={type} type={type} />;
}

export default function DoubanPage() {
  return (
    <Suspense fallback={<ParticleLoader label='正在读取片单' />}>
      <DoubanPageClient />
    </Suspense>
  );
}
