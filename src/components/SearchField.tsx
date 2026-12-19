'use client';

import { Search, X } from 'lucide-react';
import { forwardRef, InputHTMLAttributes, useRef } from 'react';

interface SearchFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  shortcut?: boolean;
  disableEmpty?: boolean;
}

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(
  function SearchField({ shortcut, disableEmpty, ...props }, ref) {
    const input = useRef<HTMLInputElement | null>(null);
    return (
      <div className='glass-search'>
        <Search aria-hidden size={20} />
        <input
          ref={(node) => {
            input.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          type='search'
          aria-label='搜索影片'
          name='q'
          autoComplete='off'
          placeholder='搜索电影、剧集或综艺'
          {...props}
        />
        <button
          type='button'
          className='rounded-full p-1.5'
          aria-label='清空搜索'
          onClick={() => {
            const field = input.current;
            if (!field) return;
            field.setRangeText('', 0, field.value.length);
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.focus();
          }}
        >
          <X aria-hidden size={16} />
        </button>
        {shortcut && (
          <kbd
            aria-hidden
            className='hidden rounded-md border border-[var(--border)] px-2 text-sm lg:block'
          >
            /
          </kbd>
        )}
        <button
          type='submit'
          disabled={disableEmpty && !String(props.value ?? '').trim()}
          className='glass-button'
        >
          搜索
        </button>
      </div>
    );
  }
);
