import { Bookmark, Search } from 'lucide-react';

import ContinueWatching from './ContinueWatching';
import FavoriteLibrary from './FavoriteLibrary';
import { useHomeLibrary } from './useHomeLibrary';

export default function AdultShelf() {
  const { favorites, records } = useHomeLibrary();
  const hasFavorites = favorites && Object.keys(favorites).length > 0;
  return (
    <div className='mx-auto max-w-[1600px]'>
      <ContinueWatching records={records} />
      <h2 className='mb-4 flex items-center gap-2 text-xl font-bold'>
        <Bookmark size={19} />
        专区收藏
      </h2>
      {hasFavorites ? (
        <FavoriteLibrary favorites={favorites} records={records ?? {}} />
      ) : (
        <div className='rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700'>
          {favorites ? (
            <>
              <p className='text-sm text-slate-500 dark:text-slate-400'>
                这里还没有收藏。播放时点爱心即可加入。
              </p>
              <button
                onClick={() => document.getElementById('searchInput')?.focus()}
                className='mt-3 inline-flex items-center gap-2 rounded-full bg-teal-700 px-4 py-2 text-sm font-medium text-white'
              >
                <Search size={15} />
                搜索专区
              </button>
            </>
          ) : (
            <p role='status'>正在读取收藏…</p>
          )}
        </div>
      )}
    </div>
  );
}
