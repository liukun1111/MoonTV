'use client';

import { PlayRecord } from '@/lib/db.client';

import ScrollableRow from '@/components/ScrollableRow';
import { useSection } from '@/components/SectionContext';
import VideoCard from '@/components/VideoCard';

export default function ContinueWatching({
  records,
}: {
  records?: Record<string, PlayRecord>;
}) {
  const { adult, library } = useSection();
  const { clearAllPlayRecords } = library;
  const loading = !records;
  const playRecords = Object.entries(records ?? {})
    .map(([key, record]) => ({ ...record, key }))
    .sort((a, b) => b.save_time - a.save_time);
  // 如果没有播放记录，则不渲染组件
  if (!loading && playRecords.length === 0) {
    return null;
  }

  // 计算播放进度百分比
  const getProgress = (record: PlayRecord) => {
    if (record.total_time === 0) return 0;
    return (record.play_time / record.total_time) * 100;
  };

  // 从 key 中解析 source 和 id
  const parseKey = (key: string) => {
    const split = key.indexOf('+');
    return { source: key.slice(0, split), id: key.slice(split + 1) };
  };

  return (
    <section className='mb-7'>
      <div className='mb-2 flex items-center justify-between'>
        <h2 className='text-xl font-bold text-gray-800 dark:text-gray-200'>
          继续观看
        </h2>
        {!loading && playRecords.length > 0 && (
          <button
            className='text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            onClick={async () => {
              if (
                window.confirm(
                  adult
                    ? '确定清空专区的观看记录？此操作无法撤销。'
                    : '确定清空普通区的观看记录？此操作无法撤销。'
                )
              )
                await clearAllPlayRecords().catch(() => undefined);
            }}
          >
            清空
          </button>
        )}
      </div>
      <ScrollableRow>
        {loading
          ? // 加载状态显示灰色占位数据
            Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className='w-[31%] shrink-0 sm:w-[22%] lg:w-[18%] xl:w-[15.4%]'
              >
                <div className='relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-gray-200 animate-pulse dark:bg-gray-800'>
                  <div className='absolute inset-0 bg-gray-300 dark:bg-gray-700'></div>
                </div>
                <div className='mt-2 h-4 bg-gray-200 rounded animate-pulse dark:bg-gray-800'></div>
                <div className='mt-1 h-3 bg-gray-200 rounded animate-pulse dark:bg-gray-800'></div>
              </div>
            ))
          : // 显示真实数据
            playRecords.map((record) => {
              const { source, id } = parseKey(record.key);
              return (
                <div
                  key={record.key}
                  className='w-[31%] shrink-0 sm:w-[22%] lg:w-[18%] xl:w-[15.4%]'
                >
                  <VideoCard
                    id={id}
                    title={record.title}
                    poster={record.cover}
                    year={record.year}
                    source={source}
                    source_name={record.source_name}
                    progress={getProgress(record)}
                    episodes={record.total_episodes}
                    currentEpisode={record.index}
                    query={record.search_title}
                    from='playrecord'
                    type={record.total_episodes > 1 ? 'tv' : ''}
                  />
                </div>
              );
            })}
      </ScrollableRow>
    </section>
  );
}
