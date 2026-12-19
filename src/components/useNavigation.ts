'use client';

import { Clover, Film, Home, Search, Star, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';

const items = [
  { icon: Home, label: '首页', href: '/' },
  { icon: Search, label: '搜索', href: '/search' },
  { icon: Film, label: '电影', href: '/douban?type=movie' },
  { icon: Tv, label: '剧集', href: '/douban?type=tv' },
  { icon: Clover, label: '综艺', href: '/douban?type=show' },
];
const withCustom = [
  ...items,
  { icon: Star, label: '自定义', href: '/douban?type=custom' },
];

export function useNavigation() {
  const [custom, setCustom] = useState(false);
  useEffect(() => {
    const config = (
      window as Window & { RUNTIME_CONFIG?: { CUSTOM_CATEGORIES?: unknown[] } }
    ).RUNTIME_CONFIG;
    setCustom(Boolean(config?.CUSTOM_CATEGORIES?.length));
  }, []);
  return custom ? withCustom : items;
}
