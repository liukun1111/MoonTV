'use client';

import { ArrowUpLeft, Clock3, Search, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { getSearchHistory } from '@/lib/db.client';
import { curated } from '@/lib/screening';

import { useSection } from './SectionContext';

export default function QuickSearch({
  onSearchPage,
}: {
  onSearchPage: boolean;
}) {
  const { adult } = useSection();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const path = adult ? '/adult' : '/search';

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (
        event.isComposing ||
        event.altKey ||
        !(
          event.key === '/' ||
          ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')
        ) ||
        document.querySelector(
          'dialog[open], [aria-modal="true"], .account-menu'
        ) ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, select, [contenteditable]'))
      )
        return;

      event.preventDefault();
      const field = onSearchPage
        ? document.querySelector<HTMLInputElement>('main input[type=search]')
        : input.current;
      if (field?.offsetWidth) {
        field.focus();
        field.select();
      } else router.push(path);
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [onSearchPage, path, router]);

  useEffect(() => {
    if (!open || adult) return;
    let active = true;
    getSearchHistory()
      .then((result) => {
        if (active && Array.isArray(result))
          setHistory(result.filter((q) => typeof q === 'string'));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [open, adult]);

  if (onSearchPage) return null;
  if (adult)
    return (
      <Link className='nav-icon' aria-label='专区搜索' href={path}>
        <Search size={21} />
      </Link>
    );
  const q = value.trim();
  const list = Array.from(new Set([...history, ...curated.map((f) => f.title)]))
    .filter((term) => term.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 5);
  const expanded = open && list.length > 0;
  function go(term: string) {
    setOpen(false);
    input.current?.blur();
    router.push(term ? path + '?q=' + encodeURIComponent(term) : path);
  }

  return (
    <>
      <Link
        className='nav-icon mobile-search'
        aria-label='搜索影片'
        href={path}
      >
        <Search size={21} />
      </Link>
      <form
        role='search'
        className='quick-search'
        onSubmit={(event) => {
          event.preventDefault();
          go(list[index] || q);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setOpen(false);
        }}
      >
        <button type='submit' aria-label='搜索'>
          <Search size={18} />
        </button>
        <input
          ref={input}
          value={value}
          type='search'
          role='combobox'
          aria-label='搜索影片'
          placeholder='搜索电影、剧集、综艺'
          aria-controls='search-options'
          aria-expanded={expanded}
          aria-autocomplete='list'
          aria-activedescendant={
            expanded && list[index] ? 'suggest-' + index : undefined
          }
          autoComplete='off'
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
            setIndex(-1);
          }}
          onFocus={() => {
            setOpen(true);
            setIndex(-1);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape') {
              event.preventDefault();
              input.current?.blur();
            }
            if (
              list.length &&
              (event.key === 'ArrowDown' || event.key === 'ArrowUp')
            ) {
              event.preventDefault();
              setOpen(true);
              const direction = event.key === 'ArrowDown' ? 1 : -1;
              setIndex((i) =>
                i < 0 && direction === -1
                  ? list.length - 1
                  : (i + direction + list.length) % list.length
              );
            }
          }}
        />
        {!value && <kbd aria-hidden>/</kbd>}
        <div
          role='listbox'
          id='search-options'
          aria-label='搜索建议'
          hidden={!expanded}
          className='glass-float search-options'
        >
          {list.map((term, i) => (
            <button
              type='button'
              key={term}
              tabIndex={-1}
              id={'suggest-' + i}
              role='option'
              aria-selected={i === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => go(term)}
            >
              {history.includes(term) ? (
                <Clock3 size={16} aria-label='最近搜索' />
              ) : (
                <TrendingUp size={16} aria-label='推荐' />
              )}
              <span>{term}</span>
              <ArrowUpLeft size={16} />
            </button>
          ))}
        </div>
      </form>
    </>
  );
}
