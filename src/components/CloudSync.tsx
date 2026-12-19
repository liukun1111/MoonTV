'use client';

import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getAuthInfoFromBrowserCookie } from '@/lib/auth';

import { useSection } from '@/components/SectionContext';

export default function CloudSync() {
  const { library } = useSection();
  const { refreshAllCache } = library;
  const [state, setState] = useState<
    'init' | 'local' | 'busy' | 'ok' | 'error'
  >('init');
  const [time, setTime] = useState('');
  const busy = useRef(false);
  const sync = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState('busy');
    try {
      if (!navigator.onLine) throw new Error();
      await refreshAllCache();
      setTime(
        new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
      setState('ok');
    } catch {
      setState('error');
    } finally {
      busy.current = false;
    }
  }, [refreshAllCache]);
  useEffect(() => {
    const account = getAuthInfoFromBrowserCookie()?.username;
    if (!account) {
      setState('local');
      return;
    }
    function resume() {
      if (document.hidden) return;
      if (account !== getAuthInfoFromBrowserCookie()?.username) {
        window.location.reload();
        return;
      }
      sync();
    }
    resume();
    const timer = window.setInterval(resume, 60000);
    window.addEventListener('online', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [sync]);
  if (state === 'init') return null;
  if (state === 'local')
    return (
      <span
        className='flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400'
        title='仅保存在此浏览器'
      >
        <HardDrive size={16} />
        <span className='hidden lg:inline'>本机存储</span>
      </span>
    );
  const Icon =
    state === 'busy' ? RefreshCw : state === 'error' ? CloudOff : Cloud;
  const label =
    state === 'busy'
      ? '同步中'
      : state === 'error'
      ? '重试同步'
      : '已同步 ' + time;
  return (
    <button
      onClick={sync}
      disabled={state === 'busy'}
      title={label + ' · 点击刷新收藏、进度、搜索历史和片头片尾设置'}
      aria-label={label}
      className={
        'inline-flex items-center gap-1.5 rounded-full px-2 py-2 text-xs ' +
        (state === 'error'
          ? 'text-amber-700 dark:text-amber-300'
          : 'text-slate-700 hover:bg-slate-500/10 dark:text-slate-300')
      }
    >
      <Icon size={18} className={state === 'busy' ? 'animate-spin' : ''} />
      <span className='hidden lg:inline' aria-live='polite'>
        {label}
      </span>
    </button>
  );
}
