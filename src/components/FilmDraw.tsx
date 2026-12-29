'use client';

import { Dice5, Play, RotateCw, Search, Ticket, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import type { Favorite, PlayRecord } from '@/lib/db.client';
import {
  buildPool,
  categories,
  choose,
  Feed,
  identity,
  playbackUrl,
  Pool,
} from '@/lib/screening';

import Poster from './Poster';

const pools: Pool[] = ['随心', '轻松', '烧脑', '治愈', '收藏'];

export default function FilmDraw({
  initial,
  feed: currentFeed,
  records,
  favorites,
  onClose,
}: {
  initial: Pool;
  feed: Feed;
  records: Record<string, PlayRecord>;
  favorites: Record<string, Favorite>;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // 固定这次抽片的推荐列表，避免迟到的榜单请求替换刚抽到的影片。
  const [feed] = useState(currentFeed);
  const [pool, setPool] = useState(initial);
  const [unwatched, setUnwatched] = useState(true);
  const items = buildPool(pool, feed, favorites, records, unwatched);
  const [history, setHistory] = useState(() => choose(items, []));
  const pick =
    items.find((i) => identity(i) === history[history.length - 1]) || items[0];

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, []);

  function change(next: Pool, onlyNew: boolean) {
    setPool(next);
    setUnwatched(onlyNew);
    setHistory(choose(buildPool(next, feed, favorites, records, onlyNew), []));
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby='draw-heading'
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className='film-draw m-auto w-[min(92vw,30rem)] overflow-y-auto glass-float p-0 backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm'
    >
      <div className='p-5 sm:p-7'>
        <div className='flex items-center justify-between'>
          <h2
            id='draw-heading'
            className='flex items-center gap-2 text-xl font-bold'
          >
            <Ticket className='text-[var(--primary)]' />
            今晚的电影票
          </h2>
          <button
            className='rounded-full bg-slate-500/10 p-2'
            aria-label='关闭抽片'
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className='glass-track my-5 w-full'>
          {pools.map((p) => (
            <button
              key={p}
              aria-pressed={pool === p}
              onClick={() => change(p, unwatched)}
              className='glass-item flex-1 !px-0'
            >
              {p}
            </button>
          ))}
        </div>
        <div aria-live='polite'>
          {pick ? (
            <div
              key={identity(pick)}
              className='draw-ticket flex items-center gap-4 bg-[var(--film)] p-4'
            >
              <div className='relative aspect-[2/3] w-[37%] shrink-0 overflow-hidden rounded-lg shadow-md'>
                <Poster
                  src={pick.poster}
                  alternateSrc={pick.alternatePoster}
                  title={pick.title}
                  year={pick.year}
                />
              </div>
              <div className='min-w-0'>
                <p className='text-xs font-semibold text-[var(--primary)]'>
                  {categories[pick.category].label}
                  {pick.year && pick.year !== 'unknown' && ' · ' + pick.year}
                  {pick.rate && ' · ★ ' + pick.rate}
                </p>
                <h3 className='my-2 break-words text-lg font-bold leading-tight sm:text-2xl'>
                  {pick.title}
                </h3>
                {pick.description && (
                  <p className='break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300'>
                    {pick.description}
                  </p>
                )}
                <Link
                  href={'/search?q=' + encodeURIComponent(pick.title)}
                  className='mt-3 inline-flex items-center gap-1 text-xs text-slate-800 hover:underline dark:text-slate-300'
                >
                  <Search size={14} />
                  查找片源
                </Link>
              </div>
            </div>
          ) : (
            <p className='flex min-h-[10rem] items-center justify-center rounded-xl bg-slate-500/5 p-4 text-center text-sm'>
              {pool === '收藏' && !Object.keys(favorites).length
                ? '还没有收藏，先试试其他片单吧。'
                : '这些都有观看记录了，取消下方勾选就能重温。'}
            </p>
          )}
        </div>
        <div className='my-5 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300'>
          <label className='flex cursor-pointer items-center gap-2'>
            <input
              className='h-4 w-4 accent-[var(--primary)]'
              type='checkbox'
              checked={unwatched}
              onChange={(e) => change(pool, e.target.checked)}
            />
            跳过看过的
          </label>
          <span>{items.length} 部可选</span>
        </div>
        <div className='flex gap-3'>
          <button
            onClick={() => setHistory((h) => choose(items, h))}
            disabled={items.length < 2}
            className='glass-button flex-1 py-3'
          >
            <RotateCw size={16} />
            再抽一部
          </button>
          {pick ? (
            <Link href={playbackUrl(pick)} className='primary-action flex-1'>
              <Play fill='currentColor' size={16} />
              就看这部
            </Link>
          ) : (
            <button
              className='glass-button flex-1'
              onClick={() => change('随心', false)}
            >
              <Dice5 size={16} />
              随心抽
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
