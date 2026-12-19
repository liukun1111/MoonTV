'use client';

import { Dice5, Play } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';

import { features } from '@/lib/features';
import { playbackUrl } from '@/lib/screening';

import { WatchButton } from './Watchlist';

export default function Showcase({ onDraw }: { onDraw: () => void }) {
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number }>();
  const reel = useRef<HTMLDivElement>(null);
  const current = features[index];
  function advance(delta: number) {
    const next = (index + delta + features.length) % features.length;
    setIndex(next);
    return next;
  }
  return (
    <section
      className='showcase'
      data-scene={current.scene}
      aria-label='精选放映'
      aria-roledescription='轮播'
      onTouchStart={(e) => {
        const point = e.touches[0];
        start.current =
          e.touches.length === 1
            ? { x: point.clientX, y: point.clientY }
            : undefined;
      }}
      onTouchCancel={() => {
        start.current = undefined;
      }}
      onTouchEnd={(e) => {
        const origin = start.current;
        start.current = undefined;
        if (!origin) return;
        const point = e.changedTouches[0];
        const dx = point.clientX - origin.x;
        if (
          Math.abs(dx) > Math.max(45, 1.5 * Math.abs(point.clientY - origin.y))
        )
          advance(dx > 0 ? -1 : 1);
      }}
    >
      <div className='scenes' aria-hidden>
        {features.map((film, i) => (
          <Image
            key={film.scene}
            alt=''
            src={'/art/' + film.scene + '.webp'}
            fill
            priority={i === 0}
            className={i === index ? 'current' : ''}
          />
        ))}
      </div>
      <div className='wrap feature-content'>
        <div aria-live='polite' aria-atomic='true'>
          <div key={current.scene} className='feature-copy'>
            <div className='original-title' lang='en'>
              {current.original}
            </div>
            <h1>{current.title}</h1>
            <div className='feature-meta'>
              <span>{current.year}</span>
              {current.genres.map((genre) => (
                <span key={genre}>{genre}</span>
              ))}
            </div>
            <p>{current.description}</p>
          </div>
        </div>
        <div className='feature-actions'>
          <Link
            className='primary-action'
            href={playbackUrl(current)}
            prefetch={false}
          >
            <Play size={19} fill='currentColor' />
            立即播放
          </Link>
          <WatchButton item={current} />
          <button
            className='feature-action draw-button'
            onClick={onDraw}
            title='随机抽片'
            aria-label='随机抽片'
          >
            <Dice5 size={21} />
            <span>随心看</span>
          </button>
        </div>
        <div
          className='feature-reel'
          role='group'
          aria-label='切换精选影片'
          ref={reel}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const next = advance(event.key === 'ArrowLeft' ? -1 : 1);
            reel.current?.querySelectorAll('button')[next].focus();
          }}
        >
          {features.map((film, i) => (
            <button
              key={film.scene}
              aria-pressed={index === i}
              aria-label={'切换到《' + film.title + '》'}
              title={film.title}
              onClick={() => setIndex(i)}
            >
              <Image
                priority={i === 0}
                fill
                alt=''
                src={'/art/' + film.scene + '.webp'}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
