'use client';

import { Check, Plus, X } from 'lucide-react';
import Link from 'next/link';
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { getAuthInfoFromBrowserCookie } from '@/lib/auth';
import { identity, PickItem } from '@/lib/screening';

import { useSection } from './SectionContext';

type Saved = Pick<PickItem, 'title' | 'year' | 'category' | 'poster' | 'rate'>;
const Watchlist = createContext<{
  items?: Saved[];
  keys: ReadonlySet<string>;
  toggle: (item: Saved) => void;
}>({ keys: new Set(), toggle: () => undefined });

export const useWatchlist = () => useContext(Watchlist);

function storageKey() {
  const profile = getAuthInfoFromBrowserCookie();
  if (profile?.role === 'guest') return 'moontv:watchlist:guest';
  const user = profile?.username;
  return 'moontv:watchlist:' + (user ? 'user:' + user : 'local');
}

function read(key: string): Saved[] {
  const data = JSON.parse(localStorage.getItem(key) || '[]');
  if (!Array.isArray(data)) return [];
  return data.filter(
    (item) =>
      typeof item?.title === 'string' &&
      typeof item.year === 'string' &&
      ['movie', 'tv', 'show'].includes(item.category) &&
      (!item.poster || typeof item.poster === 'string') &&
      (!item.rate || typeof item.rate === 'string')
  );
}

// 未匹配到片源的影片没有 source/id。和绑定片源的收藏分开存储。
export function WatchlistProvider({ children }: { children: ReactNode }) {
  const [key] = useState(storageKey);
  const [items, setItems] = useState<Saved[]>();
  const keys = useMemo(() => new Set(items?.map(identity)), [items]);
  const [notice, setNotice] = useState<{ text: string; link?: boolean }>();

  useEffect(() => {
    const sync = (event?: StorageEvent) => {
      try {
        if (event?.key && event.key !== key) return;
        setItems(read(key));
      } catch {
        setItems([]);
      }
    };
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(undefined), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  const toggle = ({ title, year, category, poster, rate }: Saved) => {
    try {
      const current = read(key);
      const rest = current.filter(
        (item) => identity(item) !== identity({ title, year })
      );
      const added = current.length === rest.length;
      const next = added
        ? [{ title, year, category, poster, rate }, ...rest]
        : rest;
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      setNotice({ text: added ? '已加入想看' : '已从想看移除', link: added });
    } catch {
      setNotice({ text: '无法保存，请检查浏览器的本地存储权限与空间' });
    }
  };

  return (
    <Watchlist.Provider value={{ items, keys, toggle }}>
      {children}
      {notice && (
        <div className='save-toast glass-float' role='status'>
          {notice.link && <Check size={18} />}
          {notice.text}
          {notice.link && (
            <Link href='/library' onClick={() => setNotice(undefined)}>
              查看片单
            </Link>
          )}
          <button aria-label='关闭提示' onClick={() => setNotice(undefined)}>
            <X size={16} />
          </button>
        </div>
      )}
    </Watchlist.Provider>
  );
}

export function WatchButton({
  item,
  compact = false,
}: {
  item: Saved;
  compact?: boolean;
}) {
  const { adult } = useSection();
  const { keys, toggle } = useWatchlist();
  const clicked = useRef(false);
  if (adult) return null;
  const saved = keys.has(identity(item));
  const label = (saved ? '移出想看' : '加入想看') + '《' + item.title + '》';
  return (
    <button
      type='button'
      className={compact ? 'card-action' : 'feature-action'}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      onClick={() => {
        clicked.current = true;
        toggle(item);
      }}
    >
      <span className='watch-symbol'>
        {saved ? <Check size={20} className='pop-check' /> : <Plus size={20} />}
        {saved && clicked.current && (
          <span className='save-spark' aria-hidden />
        )}
      </span>
      {!compact && (saved ? '已加入' : '想看')}
    </button>
  );
}
