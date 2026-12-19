'use client';

import { useEffect, useRef } from 'react';

interface CapsuleSwitchProps {
  label: string;
  options: { label: string; value: string }[];
  active?: string;
  onChange: (value: string) => void;
  wheelScroll?: boolean;
}

export default function CapsuleSwitch({
  label,
  options,
  active,
  onChange,
  wheelScroll,
}: CapsuleSwitchProps) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = track.current;
    if (!row || !wheelScroll) return;
    function scroll(event: WheelEvent) {
      if (!row || !event.deltaY || event.ctrlKey) return;
      const before = row.scrollLeft;
      row.scrollLeft += event.deltaY * 2;
      if (row.scrollLeft !== before) event.preventDefault();
    }
    row.addEventListener('wheel', scroll, { passive: false });
    return () => row.removeEventListener('wheel', scroll);
  }, [wheelScroll]);

  return (
    <div className='flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center'>
      <span className='min-w-[48px] text-sm font-medium text-[var(--muted-foreground)]'>
        {label}
      </span>
      <div
        ref={track}
        className='glass-track scrollbar-hide max-w-full self-start overflow-x-auto'
        role='group'
        aria-label={label}
      >
        {options.map(({ value, label: name }) => (
          <button
            type='button'
            key={value}
            aria-pressed={value === (active || options[0]?.value)}
            onClick={() => onChange(value)}
            className='glass-item whitespace-nowrap'
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
