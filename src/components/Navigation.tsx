'use client';

import { Clapperboard, Film, Home, Library, Sparkles, Tv } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const primary = [
  { icon: Home, label: '首页', href: '/' },
  { icon: Film, label: '电影', href: '/douban?type=movie' },
  { icon: Tv, label: '剧集', href: '/douban?type=tv' },
  { icon: Clapperboard, label: '综艺', href: '/douban?type=show' },
];
const custom = { icon: Sparkles, label: '自定义', href: '/douban?type=custom' };
const library = { icon: Library, label: '我的片单', href: '/library' };

export default function Navigation({
  activePath,
  mobile = false,
}: {
  activePath: string;
  mobile?: boolean;
}) {
  const [hasCustom, setHasCustom] = useState(false);
  useEffect(() => {
    const config = (
      window as Window & { RUNTIME_CONFIG?: { CUSTOM_CATEGORIES?: unknown[] } }
    ).RUNTIME_CONFIG;
    setHasCustom(Boolean(config?.CUSTOM_CATEGORIES?.length));
  }, []);
  const items = hasCustom
    ? [...primary, custom, library]
    : [...primary, library];
  return (
    <nav aria-label='主导航' className={mobile ? 'mobile-dock' : 'desktop-nav'}>
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={activePath === href ? 'page' : undefined}
        >
          {mobile && <Icon size={20} aria-hidden />}
          {label}
        </Link>
      ))}
    </nav>
  );
}
