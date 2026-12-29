import Image from 'next/image';
import { useId, useState } from 'react';

import { localPoster } from '@/lib/features';
import { processImageUrl } from '@/lib/proxy';
import { curated } from '@/lib/screening';

import { useProxyUrl } from './SiteProvider';

// 无封面时的原创矢量插画，使用片名确定配色，切换页面不会闪烁换色。
const designs = [
  ['space', '#10233f', '#7cacc9', '#f9ebcd', '#102439'],
  ['forest', '#246259', '#dbda87', '#fffabe', '#113e37'],
  ['road', '#3274ae', '#f9c28a', '#fff1ba', '#173751'],
  ['city', '#24223e', '#dc6b6d', '#ffd498', '#201e35'],
  ['sea', '#24599c', '#eeb795', '#ffedc8', '#122943'],
  ['hotel', '#bb4864', '#f6b8a2', '#ffe9ba', '#5d203b'],
  ['sea', '#368b98', '#c5ded0', '#fff4bb', '#125464'],
  ['city', '#7d291c', '#f9a539', '#fff0a9', '#341825'],
  ['hotel', '#387780', '#eac180', '#ffe8a1', '#174455'],
  ['road', '#421e39', '#e99855', '#ffdb89', '#2d1e2a'],
  ['city', '#303f77', '#e8a2bb', '#ffdfb7', '#152449'],
  ['forest', '#7d3c22', '#ebb86b', '#fff8a4', '#461e1a'],
  ['road', '#166698', '#9cd9d0', '#fff3b2', '#154254'],
  ['hotel', '#302353', '#b77e99', '#ffe7c5', '#221831'],
  ['space', '#181345', '#755b9c', '#f7d1bd', '#1c113e'],
  ['city', '#a63c49', '#ffba72', '#ffe4af', '#492233'],
  ['space', '#143d47', '#62ab93', '#ffdd87', '#0d2f34'],
  ['forest', '#3c4c85', '#e3b4be', '#ffead0', '#1e3052'],
];

function IllustratedPoster({
  title,
  year,
  showTitle,
}: {
  title: string;
  year?: string;
  showTitle?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const index = curated.findIndex((f) => f.title === title);
  const hash = Array.from(title).reduce((n, c) => n + c.charCodeAt(0), 0);
  const [scene, sky, haze, sun, ink] =
    designs[index < 0 ? hash % designs.length : index];
  return (
    <div className='absolute inset-0 flex items-end justify-center' aria-hidden>
      <svg
        viewBox='0 0 200 300'
        className='absolute inset-0 h-full w-full'
        preserveAspectRatio='xMidYMid slice'
        fill={ink}
      >
        <defs>
          <linearGradient id={id} x2='0' y2='1'>
            <stop stopColor={sky} />
            <stop offset='.58' stopColor={haze} />
            <stop offset='1' stopColor={ink} />
          </linearGradient>
          <linearGradient id={id + '-base'} x2='0' y2='1'>
            <stop stopColor={ink} stopOpacity='0' />
            <stop offset='.76' stopColor={ink} />
          </linearGradient>
        </defs>
        <rect width='200' height='300' fill={'url(#' + id + ')'} />
        {Array.from({ length: 28 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 79 + hash) % 200}
            cy={(i * i * 33 + hash) % 120}
            r={i % 5 === 0 ? 1.15 : 0.58}
            fill={sun}
          />
        ))}
        {scene === 'space' ? (
          <>
            <circle cx='107' cy='110' r='58' fill={sun} />
            <circle cx='92' cy='95' r='49' fill={ink} />
            <ellipse
              cx='105'
              cy='109'
              rx='116'
              ry='13'
              stroke={sun}
              strokeWidth='3'
              transform='rotate(-26 105 109)'
              fill='none'
            />
            <circle cx='46' cy='47' r='8' fill={haze} />
            <path d='M0 189 44 163 116 199 180 166 200 173V300H0Z' />
          </>
        ) : (
          <>
            <circle
              cx={scene === 'hotel' ? 100 : 129}
              cy='100'
              r={scene === 'hotel' ? 65 : 42}
              fill={sun}
            />
            <path
              fill={ink}
              opacity='.32'
              d='M0 138 56 83 72 101 80 97 142 145 200 110V238H0Z'
            />
            <path
              fill={ink}
              opacity='.55'
              d='M0 87 51 142 113 167 179 112 200 128V187H0Z'
            />
          </>
        )}
        {scene === 'sea' && (
          <>
            <path d='M0 159H200V300H0Z' fill={sky} />
            {Array.from({ length: 11 }, (_, i) => (
              <rect
                key={i}
                x={100 + ((i * 13) % 24)}
                y={164 + i * 6}
                width={50 - i * 3}
                height='2'
                fill={sun}
                opacity='.65'
              />
            ))}
            <path d='M34 182H103L90 194H49Z' />
            <path d='M70 113V177H37ZM74 127V177H96Z' fill={sun} />
          </>
        )}
        {scene === 'city' &&
          Array.from({ length: 10 }, (_, i) => {
            const h = 80 + ((i * 47 + hash) % 100);
            return (
              <g key={i} transform={'translate(' + i * 21 + ' ' + h + ')'}>
                <rect width='22' height='218' />
                <rect x='6' y='-7' width='8' height='10' />
                {Array.from({ length: 14 }, (_, j) => (
                  <rect
                    key={j}
                    x={4 + (j % 2) * 9}
                    y={10 + Math.floor(j / 2) * 11}
                    width='4'
                    height='5'
                    fill={sun}
                    opacity={(i * 7 + j * 3) % 5 < 2 ? 0.75 : 0.1}
                  />
                ))}
              </g>
            );
          })}
        {scene === 'road' && (
          <>
            <path d='M0 139 61 166 123 170 200 141V300H0Z' />
            <path
              d='M113 166Q182 170 116 183T151 246H8Q-7 207 94 184T113 166'
              fill={haze}
            />
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                transform={
                  'translate(' +
                  (23 + i * 19) +
                  ' ' +
                  (167 + i * 2) +
                  ') scale(' +
                  (1 - i * 0.2) +
                  ')'
                }
                d='M0 8V-67M-12 -61H12'
                stroke={ink}
                strokeWidth='3'
              />
            ))}
          </>
        )}
        {scene === 'forest' && (
          <>
            <path d='M0 145 125 187 200 144V300H0Z' />
            {Array.from({ length: 13 }, (_, i) => (
              <path
                key={i}
                d='M0 0 -12 39H-6L-19 76H-10L-23 111H23L10 76H19L6 39H12Z'
                transform={
                  'translate(' +
                  i * 17 +
                  ' ' +
                  (64 + Math.sin(i / 4) * 95) +
                  ')'
                }
              />
            ))}
            <path d='M84 196V169L104 149 124 169V196Z' fill={haze} />
            <path d='M75 172 104 142 133 172Z' />
            <path fill={sun} d='M96 173H111V186H96Z' />
          </>
        )}
        {scene === 'hotel' && (
          <>
            <path d='M0 153H22L46 124 67 153H133L154 124 178 153H200V300H0Z' />
            <path fill={sky} d='M59 216V115H141V216Z' />
            <path d='M51 117 100 65 149 117Z' />
            <circle cx='100' cy='99' r='8' fill={sun} />
            {Array.from({ length: 21 }, (_, i) => (
              <rect
                key={i}
                x={18 + (i % 7) * 26}
                y={132 + Math.floor(i / 7) * 27}
                width='9'
                height='14'
                rx='4'
                fill={sun}
                opacity={i < 2 || i === 5 || i === 6 ? 0 : 0.9}
              />
            ))}
          </>
        )}
        <rect y='174' width='200' height='126' fill={'url(#' + id + '-base)'} />
      </svg>
      {showTitle && (
        <div className='relative w-full px-1 pb-[12%] text-center text-white'>
          <div className='line-clamp-2 font-serif text-sm font-bold tracking-wide sm:text-base xl:text-lg'>
            {title}
          </div>
          {year && year !== 'unknown' && (
            <div className='mt-1 text-[10px] tracking-[0.3em] opacity-80'>
              {year}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type PosterProps = {
  title: string;
  year?: string;
  showTitle?: boolean;
  priority?: boolean;
};

export default function Poster({
  src,
  alternateSrc,
  ...props
}: PosterProps & { src?: string; alternateSrc?: string }) {
  const prefix = useProxyUrl('image');
  const urls = [src, alternateSrc]
    .map((url) => url && processImageUrl(url, prefix))
    .filter((url, i, all): url is string => !!url && all.indexOf(url) === i);
  // 切换线路或更换影片时重置失败状态，旧请求不会覆盖新图。
  return <PosterContent key={JSON.stringify(urls)} urls={urls} {...props} />;
}

function PosterContent({
  urls,
  title,
  year,
  showTitle,
  priority = false,
}: PosterProps & { urls: string[] }) {
  const [index, setIndex] = useState(0);
  const url = urls[index];
  if (!url) {
    const local = localPoster(title);
    if (local)
      return (
        <Image
          priority={priority}
          src={local}
          alt={title}
          fill
          className='object-cover'
        />
      );
    return (
      <IllustratedPoster title={title} year={year} showTitle={showTitle} />
    );
  }
  // 本站代理需要浏览器携带会话 Cookie，避免再经 Next.js 图片优化服务转发。
  return (
    <Image
      priority={priority}
      key={url}
      unoptimized
      src={url}
      alt={title}
      fill
      className='object-cover'
      referrerPolicy='no-referrer'
      onError={() => setIndex(index + 1)}
    />
  );
}
