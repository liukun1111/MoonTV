import { useId } from 'react';

import { moonPath, playPath } from '@/lib/moon';

export function MoonMark({ size = 38 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      aria-hidden
      viewBox='0 0 48 48'
      width={size}
      height={size}
      fill='currentColor'
    >
      <defs>
        <linearGradient id={id} x1='0' y1='0' x2='.65' y2='1'>
          <stop stopColor='#f3f0ff' />
          <stop offset='.48' stopColor='#c8baff' />
          <stop offset='1' stopColor='#8f78ff' />
        </linearGradient>
      </defs>
      <path d={moonPath} fill={'url(#' + id + ')'} />
      <path d={playPath} fill='#c0afff' />
    </svg>
  );
}

export default function Brand({ name }: { name: string }) {
  return (
    <span className='wordmark'>
      <MoonMark />
      <span>
        {name === 'MoonTV' ? (
          <>
            Moon<b>TV</b>
          </>
        ) : (
          name
        )}
      </span>
    </span>
  );
}
