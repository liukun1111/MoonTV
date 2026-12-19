'use client';

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';

import { getProxyUrl, ProxyKind } from '@/lib/proxy';

import { WatchlistProvider } from './Watchlist';

const ProxyContext = createContext<Record<ProxyKind, string | null>>({
  image: null,
  douban: null,
});

export const useProxyUrl = (kind: ProxyKind) => useContext(ProxyContext)[kind];

function subscribe(notify: () => void) {
  window.addEventListener('proxychange', notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener('proxychange', notify);
    window.removeEventListener('storage', notify);
  };
}

const getImage = () => getProxyUrl('image');
const getDouban = () => getProxyUrl('douban');

const SiteContext = createContext<{
  siteName: string;
  announcement?: string;
  adultEnabled?: boolean;
}>({
  // 默认值
  siteName: 'MoonTV',
  announcement:
    '本网站仅提供影视信息搜索服务，所有内容均来自第三方网站。本站不存储任何视频资源，不对任何内容的准确性、合法性、完整性负责。',
});

export const useSite = () => useContext(SiteContext);

export function SiteProvider({
  children,
  siteName,
  announcement,
  adultEnabled = false,
}: {
  children: ReactNode;
  siteName: string;
  announcement?: string;
  adultEnabled?: boolean;
}) {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== 'production' ||
      !('serviceWorker' in navigator)
    )
      return;
    // 禁用本地缓存或不支持离线访问时，正常使用网站。
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);

  // 整页共享订阅，避免为每张海报重复读取本地设置。
  const image = useSyncExternalStore(subscribe, getImage, () => null);
  // 片单只在客户端请求。首次挂载即使用本地线路，避免多请求一轮。
  const douban = useSyncExternalStore(subscribe, getDouban, getDouban);
  return (
    <SiteContext.Provider value={{ siteName, announcement, adultEnabled }}>
      <ProxyContext.Provider value={{ image, douban }}>
        <WatchlistProvider>{children}</WatchlistProvider>
      </ProxyContext.Provider>
    </SiteContext.Provider>
  );
}
