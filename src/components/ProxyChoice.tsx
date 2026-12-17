import { Check } from 'lucide-react';
import { useState } from 'react';

import {
  ProxyKind,
  ProxyMode,
  readProxy,
  setProxy,
  validProxyPrefix,
} from '@/lib/proxy';

const labels = { direct: '直连', builtin: '本站内置', custom: '自定义' };

export default function ProxyChoice({ kind }: { kind: ProxyKind }) {
  const isImage = kind === 'image';
  const name = isImage ? '图片代理' : '豆瓣代理';
  const [current, setCurrent] = useState(() => readProxy(kind));
  const [mode, setMode] = useState(current.mode);
  const [url, setUrl] = useState(current.customUrl);
  const valid = validProxyPrefix(url.trim());
  const applied = current.mode === 'custom' && current.customUrl === url.trim();
  const modes: ProxyMode[] = isImage
    ? ['direct', 'builtin', 'custom']
    : ['builtin', 'custom'];

  function choose(next: ProxyMode) {
    if (next === 'custom' && !valid) {
      setMode('custom');
      return;
    }
    setProxy(kind, next, url);
    const saved = readProxy(kind);
    setMode(saved.mode);
    setCurrent(saved);
    setUrl(saved.customUrl);
  }

  return (
    <fieldset className='min-w-0 space-y-2'>
      <legend className='text-sm font-semibold text-gray-800 dark:text-gray-100'>
        {name}
      </legend>
      <div className='flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800'>
        {modes.map((item) => (
          <label key={item} className='flex-1 cursor-pointer'>
            <input
              type='radio'
              className='peer sr-only'
              name={kind + 'ProxyMode'}
              value={item}
              checked={mode === item}
              onChange={() => choose(item)}
            />
            <span className='flex min-h-10 items-center justify-center gap-1 rounded-lg text-sm text-slate-600 transition-colors peer-checked:bg-white peer-checked:font-semibold peer-checked:text-teal-700 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500 dark:text-slate-300 dark:peer-checked:bg-slate-700 dark:peer-checked:text-teal-300'>
              {mode === item && <Check size={14} aria-hidden />}
              {labels[item]}
            </span>
          </label>
        ))}
      </div>
      {mode === 'custom' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) choose('custom');
          }}
        >
          <div className='flex gap-2'>
            <input
              aria-label={name + '地址'}
              type='text'
              inputMode='url'
              autoCapitalize='none'
              autoComplete='off'
              spellCheck={false}
              className='min-w-0 flex-1 rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-base focus:border-teal-500 focus:ring-teal-500 dark:border-gray-600 sm:text-sm'
              placeholder='https://proxy.example.com/?url='
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <button
              type='submit'
              disabled={!valid || applied}
              className='shrink-0 rounded-lg bg-teal-700 px-3 text-sm text-white disabled:opacity-60'
            >
              {applied ? '已应用' : '应用'}
            </button>
          </div>
          <p
            className='mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400'
            role='status'
          >
            {applied
              ? '已使用自定义地址。切换线路后仍会保留此地址。'
              : url.trim() && !valid
              ? '请输入有效的 HTTP、HTTPS 地址或以 / 开头的本站路径。'
              : '填写代理地址前缀并点击「应用」。当前使用' +
                labels[current.mode] +
                '。'}
          </p>
        </form>
      ) : (
        <p className='text-xs leading-5 text-gray-500 dark:text-gray-400'>
          {!isImage
            ? '由本站获取豆瓣片单和评分，无需填写地址。'
            : mode === 'direct'
            ? '从原站加载海报。加载慢时可试试「本站内置」。'
            : '由本站转发海报请求，无需填写地址。'}
        </p>
      )}
    </fieldset>
  );
}
