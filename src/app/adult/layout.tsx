'use client';

import { ArrowLeft, LockKeyhole, MoonStar } from 'lucide-react';
import Link from 'next/link';
import { ReactNode, useState } from 'react';

import { createAdultLibrary } from '@/lib/adult.client';

import { SectionContext } from '@/components/SectionContext';
import { useSite } from '@/components/SiteProvider';

export default function AdultLayout({ children }: { children: ReactNode }) {
  const { adultEnabled } = useSite();
  const [library, setLibrary] =
    useState<ReturnType<typeof createAdultLibrary>>();
  if (adultEnabled && library)
    return (
      <SectionContext.Provider value={{ adult: true, library }}>
        {children}
      </SectionContext.Provider>
    );

  return (
    <main className='grid min-h-[100dvh] place-items-center bg-slate-100 p-5 dark:bg-slate-950'>
      <div className='w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/10 dark:bg-slate-900'>
        <div className='moon-bay flex h-32 items-start justify-between p-6 text-white'>
          <MoonStar size={30} aria-hidden />
          <span className='rounded-full border border-white/40 bg-slate-950/30 px-3 py-1 text-sm font-semibold'>
            18+
          </span>
        </div>
        <div className='p-6 sm:p-8'>
          <h1 className='flex items-center gap-2 text-xl font-bold'>
            <LockKeyhole size={19} aria-hidden />
            {adultEnabled ? '进入成人专区' : '成人专区未开放'}
          </h1>
          {adultEnabled && (
            <>
              <p className='my-4 text-sm leading-6 text-slate-600 dark:text-slate-300'>
                仅限年满 18
                岁的用户。专区收藏和观看进度单独保存，搜索词不会写入站内历史。
              </p>
              <button
                className='w-full rounded-xl bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800'
                onClick={() => setLibrary(createAdultLibrary())}
              >
                我已满 18 岁，进入专区
              </button>
            </>
          )}
          <Link
            replace
            href='/'
            className='mt-3 flex items-center justify-center gap-2 rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          >
            <ArrowLeft size={16} />
            返回首页
          </Link>
        </div>
      </div>
    </main>
  );
}
