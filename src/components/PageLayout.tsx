'use client';

import { History } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { BackButton } from './BackButton';
import Brand from './Brand';
import CloudSync from './CloudSync';
import Navigation from './Navigation';
import QuickSearch from './QuickSearch';
import { useSection } from './SectionContext';
import { useSite } from './SiteProvider';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

function Header({ activePath }: { activePath: string }) {
  const { siteName } = useSite();
  const { adult } = useSection();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  const overlay = activePath === '/' && !scrolled;
  return (
    <header className={'app-header' + (overlay ? ' over-scene' : '')}>
      <div className='wrap header-inner'>
        {activePath === '/play' && <BackButton />}
        <Link href='/' aria-label={siteName + ' 首页'}>
          <Brand name={siteName} />
        </Link>
        <Navigation activePath={activePath} />
        <div className='utilities'>
          <QuickSearch
            onSearchPage={activePath === '/search' || activePath === '/adult'}
          />
          {!adult && (
            <Link
              className='nav-icon'
              aria-label='观看记录'
              title='观看记录'
              href='/library?tab=history'
            >
              <History size={21} />
            </Link>
          )}
          <CloudSync />
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

export default function PageLayout({
  children,
  activePath = '/',
}: {
  children: React.ReactNode;
  activePath?: string;
}) {
  return (
    <div className={'app-shell' + (activePath === '/' ? ' is-home' : '')}>
      <Header activePath={activePath} />
      <main>{children}</main>
      <Navigation mobile activePath={activePath} />
    </div>
  );
}
