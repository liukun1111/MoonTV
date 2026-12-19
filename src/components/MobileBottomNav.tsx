'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useNavigation } from './useNavigation';

export default function MobileBottomNav({
  activePath,
}: {
  activePath?: string;
}) {
  const pathname = usePathname();
  const items = useNavigation();
  return (
    <nav
      aria-label='主导航'
      className='glass-float mobile-dock fixed inset-x-2 z-[600] flex p-1 md:hidden'
    >
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={(activePath ?? pathname) === href ? 'page' : undefined}
          className='glass-item'
        >
          <Icon aria-hidden size={20} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
