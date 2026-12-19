'use client';

import { Menu, MoonStar } from 'lucide-react';
import Link from 'next/link';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from 'react';

import { useSite } from './SiteProvider';
import { useNavigation } from './useNavigation';

interface SidebarContextType {
  isCollapsed: boolean;
}

const SidebarContext = createContext<SidebarContextType>({
  isCollapsed: false,
});

export const useSidebar = () => useContext(SidebarContext);

// 可替换为你自己的 logo 图片
const Logo = () => {
  const { siteName } = useSite();
  return (
    <Link
      href='/'
      className='flex items-center justify-center h-16 select-none hover:opacity-80 transition-opacity duration-200'
    >
      <MoonStar className='mr-2 shrink-0 text-[var(--primary)]' />
      <span className='truncate text-xl font-bold text-[var(--foreground)] tracking-tight'>
        {siteName}
      </span>
    </Link>
  );
};

interface SidebarProps {
  onToggle?: (collapsed: boolean) => void;
  activePath?: string;
}

// 在浏览器环境下通过全局变量缓存折叠状态，避免组件重新挂载时出现初始值闪烁
declare global {
  interface Window {
    __sidebarCollapsed?: boolean;
  }
}

const Sidebar = ({ onToggle, activePath = '/' }: SidebarProps) => {
  const items = useNavigation();
  // 若同一次 SPA 会话中已经读取过折叠状态，则直接复用，避免闪烁
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.__sidebarCollapsed === 'boolean'
    ) {
      return window.__sidebarCollapsed;
    }
    return false; // 默认展开
  });

  // 首次挂载时读取 localStorage，以便刷新后仍保持上次的折叠状态
  useLayoutEffect(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    if (saved !== null) {
      const val = JSON.parse(saved);
      setIsCollapsed(val);
      window.__sidebarCollapsed = val;
    }
  }, []);

  // 当折叠状态变化时，同步到 <html> data 属性，供首屏 CSS 使用
  useLayoutEffect(() => {
    if (typeof document !== 'undefined') {
      if (isCollapsed) {
        document.documentElement.dataset.sidebarCollapsed = 'true';
      } else {
        delete document.documentElement.dataset.sidebarCollapsed;
      }
    }
  }, [isCollapsed]);

  const handleToggle = useCallback(() => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem('sidebarCollapsed', JSON.stringify(newState));
    if (typeof window !== 'undefined') {
      window.__sidebarCollapsed = newState;
    }
    onToggle?.(newState);
  }, [isCollapsed, onToggle]);

  return (
    <SidebarContext.Provider value={{ isCollapsed }}>
      <div className='hidden md:block'>
        <aside
          data-sidebar
          className={`glass-panel fixed inset-y-4 left-4 z-10 flex flex-col overflow-y-auto p-2 transition-[width] duration-300 motion-reduce:transition-none ${
            isCollapsed ? 'w-16' : 'w-52'
          }`}
        >
          <div className='flex h-16 shrink-0 items-center justify-center'>
            {!isCollapsed && (
              <div className='min-w-0 flex-1'>
                <Logo />
              </div>
            )}
            <button
              onClick={handleToggle}
              aria-label={isCollapsed ? '展开侧边栏' : '收起侧边栏'}
              aria-expanded={!isCollapsed}
              className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-[var(--film)]'
            >
              <Menu size={18} />
            </button>
          </div>
          <nav
            aria-label='主导航'
            className='sidebar-links mt-3 flex flex-col gap-1.5'
          >
            {items.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-label={label}
                title={isCollapsed ? label : undefined}
                aria-current={activePath === href ? 'page' : undefined}
                className='glass-item'
              >
                <Icon aria-hidden size={19} />
                {!isCollapsed && label}
              </Link>
            ))}
          </nav>
        </aside>
        <div
          className={`transition-[width] duration-300 motion-reduce:transition-none ${
            isCollapsed ? 'w-20' : 'w-56'
          }`}
        />
      </div>
    </SidebarContext.Provider>
  );
};

export default Sidebar;
