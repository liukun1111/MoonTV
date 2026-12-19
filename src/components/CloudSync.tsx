'use client';

import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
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
  if (state === 'init' || state === 'local') return null;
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
        'nav-icon cloud-sync' + (state === 'error' ? ' unavailable' : '')
      }
    >
      <Icon size={19} className={state === 'busy' ? 'animate-spin' : ''} />
    </button>
  );
}
