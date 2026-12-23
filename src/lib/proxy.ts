import { getAuthInfoFromBrowserCookie } from './auth';

export type ProxyKind = 'douban' | 'image';
export type ProxyMode = 'direct' | 'builtin' | 'custom';

const imageEndpoint = '/api/image-proxy?url=';
const keys = {
  douban: { enable: 'enableDoubanProxy', config: 'DOUBAN_PROXY' },
  image: { enable: 'enableImageProxy', config: 'IMAGE_PROXY' },
} as const;

export function validProxyPrefix(value: string) {
  if (!/^(https?:\/\/|\/(?!\/))/i.test(value) || /[\s\\#]/.test(value))
    return false;
  try {
    const url = new URL(value, window.location.origin);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export function readProxy(kind: ProxyKind) {
  const { enable, config } = keys[kind];
  const runtime = (
    window as Window & {
      RUNTIME_CONFIG?: { IMAGE_PROXY?: string; DOUBAN_PROXY?: string };
    }
  ).RUNTIME_CONFIG;
  const saved = localStorage.getItem(kind + 'ProxyUrl');
  const prefix = (saved ?? runtime?.[config] ?? '').trim();
  const wasBuiltin =
    kind === 'image' &&
    (prefix === imageEndpoint ||
      prefix === window.location.origin + imageEndpoint);
  const customUrl = wasBuiltin ? '' : prefix;
  const mode = localStorage.getItem(kind + 'ProxyMode');

  // 兼容旧版开关和管理员设置。豆瓣关闭自定义代理时一直使用本站 API。
  const enabled = localStorage.getItem(enable);
  const fallback = kind === 'douban' ? 'builtin' : 'direct';
  let selected: ProxyMode;
  if (mode === 'builtin' || (kind === 'image' && mode === 'direct')) {
    selected = mode;
  } else if (mode !== 'custom' && enabled === 'false') {
    selected = fallback;
  } else if (validProxyPrefix(customUrl)) {
    selected = 'custom';
  } else {
    selected = wasBuiltin || enabled === 'true' ? 'builtin' : fallback;
  }
  return { mode: selected, customUrl };
}

export function getProxyUrl(kind: ProxyKind): string | null {
  if (typeof window === 'undefined') return null;
  const { mode, customUrl } = readProxy(kind);
  if (mode === 'custom') return customUrl;
  // 豆瓣内置接口接收分类参数，不接受拼接后的目标 URL。
  return kind === 'image' && mode === 'builtin' ? imageEndpoint : null;
}

export function setProxy(kind: ProxyKind, mode: ProxyMode, url = '') {
  if (mode === 'custom') {
    if (!validProxyPrefix(url.trim())) return;
    localStorage.setItem(kind + 'ProxyUrl', url.trim());
  }
  localStorage.setItem(kind + 'ProxyMode', mode);
  window.dispatchEvent(new Event('proxychange'));
}

export function resetProxies() {
  for (const kind of ['douban', 'image'] as const) {
    localStorage.removeItem(keys[kind].enable);
    localStorage.removeItem(kind + 'ProxyUrl');
    localStorage.removeItem(kind + 'ProxyMode');
  }
  window.dispatchEvent(new Event('proxychange'));
}

// 访客可使用豆瓣封面代理，其他来源的图片仍由浏览器直连。
export function isGuestPoster(src: string) {
  try {
    const url = new URL(src);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      /^img\d*\.doubanio\.com$/.test(url.hostname)
    );
  } catch {
    return false;
  }
}

export function processImageUrl(original: string, prefix: string | null) {
  if (!prefix || !original || original.startsWith(prefix)) return original;
  const src = original.startsWith('//') ? 'https:' + original : original;
  if (!/^https?:\/\//i.test(src)) return original;
  if (
    prefix === imageEndpoint &&
    getAuthInfoFromBrowserCookie()?.role === 'guest' &&
    !isGuestPoster(src)
  )
    return original;
  return prefix + encodeURIComponent(src);
}
