'use client';

import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { sameViewer, STORAGE_TYPE } from '@/lib/storage.client';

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
    const local = STORAGE_TYPE === 'localstorage';
    if (local) setState('local');
    function resume() {
      if (document.hidden) return;
      if (!sameViewer()) {
        window.location.reload();
        return;
      }
      if (!local) sync();
    }
    resume();
    const timer = local ? undefined : window.setInterval(resume, 60000);
    if (!local) window.addEventListener('online', resume);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', resume);
      window.removeEventListener('pageshow', resume);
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
