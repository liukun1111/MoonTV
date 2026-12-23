// 私有站点和仅密码站点需显式开放。公开注册站点可单独关闭访客入口。
export function allowGuest(allowRegister: boolean) {
  if (!process.env.PASSWORD) return false;
  if (process.env.ENABLE_GUEST !== undefined)
    return process.env.ENABLE_GUEST === 'true';
  return (
    (process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage') !==
      'localstorage' &&
    process.env.NEXT_PUBLIC_ENABLE_REGISTER === 'true' &&
    allowRegister
  );
}

const guestPages = new Set([
  '/',
  '/douban',
  '/search',
  '/play',
  '/library',
  '/adult',
  '/adult/play',
]);

export function canVisitAsGuest(pathname: string) {
  return guestPages.has(pathname);
}

const guestApis = new Set([
  '/api/douban',
  '/api/douban/categories',
  '/api/search',
  '/api/detail',
  '/api/image-proxy',
]);

export function guestCanRead(pathname: string, method: string) {
  return (
    (method === 'GET' || method === 'HEAD') &&
    (canVisitAsGuest(pathname) || guestApis.has(pathname))
  );
}
