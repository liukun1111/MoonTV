'use client';

import { ChevronRight, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { PlayRecord } from '@/lib/db.client';

import ScrollableRow from '@/components/ScrollableRow';
import { useSection } from '@/components/SectionContext';
import VideoCard from '@/components/VideoCard';

export default function ContinueWatching({
  records,
  all = false,
}: {
  records?: Record<string, PlayRecord>;
  all?: boolean;
}) {
  const { adult, library } = useSection();
  const [error, setError] = useState(false);
  const list = Object.entries(records ?? {}).sort(
    ([, a], [, b]) => b.save_time - a.save_time
  );
  if (!list.length) return null;

  const actions =
    all || adult ? (
      <button
        className='more-link'
        onClick={async () => {
          if (
            !window.confirm(
              adult
                ? '确定清空专区的观看记录？此操作无法撤销。'
                : '确定清空普通区的观看记录？此操作无法撤销。'
            )
          )
            return;
          setError(false);
          await library.clearAllPlayRecords().catch(() => setError(true));
        }}
      >
        <Trash2 size={15} />
        清空记录
      </button>
    ) : (
      <Link className='more-link' href='/library?tab=history'>
        全部记录
        <ChevronRight size={16} />
      </Link>
    );
  const cards = list.map(([key, record]) => {
    const split = key.indexOf('+');
    return (
      <VideoCard
        key={key}
        id={key.slice(split + 1)}
        source={key.slice(0, split)}
        title={record.title}
        poster={record.cover}
        year={record.year}
        source_name={record.source_name}
        progress={
          record.total_time ? (100 * record.play_time) / record.total_time : 0
        }
        episodes={record.total_episodes}
        currentEpisode={record.index}
        query={record.search_title}
        from='playrecord'
        type={record.total_episodes > 1 ? 'tv' : ''}
      />
    );
  });
  return (
    <>
      {error && <p role='alert'>清空失败，请稍后重试</p>}
      {all ? (
        <section>
          <div className='shelf-header'>
            <h2>最近观看</h2>
            {actions}
          </div>
          <div className='media-grid'>{cards}</div>
        </section>
      ) : (
        <ScrollableRow title='继续观看' actions={actions}>
          {cards}
        </ScrollableRow>
      )}
    </>
  );
}
