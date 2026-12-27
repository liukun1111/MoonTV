/* eslint-env jest */
/* eslint-disable @typescript-eslint/no-var-requires */
import { allowGuest, canVisitAsGuest, guestCanRead } from '@/lib/guest';
import { processImageUrl } from '@/lib/proxy';

const originalFetch = global.fetch;
const favorite = { title: '本机样片', year: '2025' };
const record = { ...favorite, play_time: 20 };
const skip = { enable: true, intro_time: 30, outro_time: 0 };

function profile(value) {
  document.cookie =
    'auth=' + encodeURIComponent(JSON.stringify(value)) + ';path=/';
}

// 每次切换身份都像真实页面一样重新加载存储模块。
function openPage() {
  let main;
  let adult;
  jest.isolateModules(() => {
    main = require('@/lib/db.client');
    adult = require('@/lib/adult.client').createAdultLibrary();
  });
  return { main, adult };
}

beforeEach(() => {
  window.RUNTIME_CONFIG = { STORAGE_TYPE: 'd1' };
  profile({ role: 'guest' });
  global.fetch = jest.fn(() => {
    throw new Error('访客不应访问同步接口');
  });
});

afterEach(() => {
  localStorage.clear();
  document.cookie = 'auth=; max-age=0; path=/';
  delete window.RUNTIME_CONFIG;
  global.fetch = originalFetch;
});

test('访客刷新、退出再进入仍能使用本机数据，各分区独立且不调用同步接口', async () => {
  localStorage.setItem('moontv_cache_alice', '{"other":"preserved"}');
  localStorage.setItem('moontv_favorites', '{"other":"local"}');
  const { main, adult } = openPage();
  expect(await main.getAllFavorites()).toEqual({});
  for (const lib of [main, adult]) {
    await lib.saveFavorite('a', '1', favorite);
    await lib.savePlayRecord('a', '1', record);
    await lib.saveSkipConfig('a', '1', skip);
    await lib.refreshAllCache();
  }
  await main.preloadUserData();
  await main.addSearchHistory('本机样片');
  await main.clearAllFavorites();
  await main.clearAllPlayRecords();
  await main.deleteSkipConfig('a', '1');
  main.clearUserCache();
  const next = openPage();
  expect(await next.main.getAllFavorites()).toEqual({});
  expect(await next.main.getAllPlayRecords()).toEqual({});
  expect(await next.main.getSkipConfig('a', '1')).toBeNull();
  expect(await next.main.getSearchHistory()).toEqual(['本机样片']);
  expect(await next.adult.getAllFavorites()).toEqual({ 'a+1': favorite });
  expect(await next.adult.getAllPlayRecords()).toEqual({ 'a+1': record });
  expect(await next.adult.getSkipConfig('a', '1')).toEqual(skip);
  expect(localStorage.getItem('moontv_cache_alice')).toBe(
    '{"other":"preserved"}'
  );
  expect(localStorage.getItem('moontv_favorites')).toBe('{"other":"local"}');
  expect(global.fetch).not.toHaveBeenCalled();
});

test('另一页面登录后，旧访客播放器保存进度仍只写入访客本地空间', async () => {
  const { main } = openPage();
  profile({ username: 'alice', role: 'user' });
  await main.savePlayRecord('a', '1', record);
  expect(global.fetch).not.toHaveBeenCalled();
  expect(localStorage.getItem('moontv_cache_alice')).toBeNull();
  global.fetch.mockResolvedValue({ ok: true, json: async () => ({}) });
  expect(await openPage().main.getAllPlayRecords(true)).toEqual({});
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch.mock.calls[0][0]).toBe('/api/playrecords');
  expect(global.fetch.mock.calls[0][1].body).toBeUndefined();
  profile({ role: 'guest' });
  expect(await openPage().main.getAllPlayRecords()).toEqual({ 'a+1': record });
});

test('访客仅使用浏览所需的只读路由，内置图片代理只接收豆瓣封面', () => {
  expect(canVisitAsGuest('/library')).toBe(true);
  expect(canVisitAsGuest('/admin')).toBe(false);
  expect(guestCanRead('/api/search', 'GET')).toBe(true);
  expect(guestCanRead('/api/search', 'POST')).toBe(false);
  expect(guestCanRead('/api/favorites', 'GET')).toBe(false);
  expect(guestCanRead('/api/admin/config', 'GET')).toBe(false);
  const builtin = '/api/image-proxy?url=';
  const external = 'https://img1.doubanio.com.example.org/poster.jpg';
  const poster = 'https://img1.doubanio.com/poster.jpg';
  expect(processImageUrl(external, builtin)).toBe(external);
  expect(processImageUrl(poster, builtin)).toBe(
    builtin + encodeURIComponent(poster)
  );
});

test('仅密码的站点必须主动开启访客，关闭注册的站点默认拒绝新访客', () => {
  const original = process.env;
  try {
    process.env = {
      ...original,
      PASSWORD: 'test',
      NEXT_PUBLIC_STORAGE_TYPE: 'localstorage',
      NEXT_PUBLIC_ENABLE_REGISTER: 'true',
    };
    delete process.env.ENABLE_GUEST;
    expect(allowGuest(true)).toBe(false);
    process.env.NEXT_PUBLIC_STORAGE_TYPE = 'd1';
    expect(allowGuest(false)).toBe(false);
    expect(allowGuest(true)).toBe(true);
    process.env.ENABLE_GUEST = 'false';
    expect(allowGuest(true)).toBe(false);
    process.env.ENABLE_GUEST = 'true';
    expect(allowGuest(false)).toBe(true);
    delete process.env.PASSWORD;
    expect(allowGuest(true)).toBe(false);
  } finally {
    process.env = original;
  }
});

test('访客的四个默认设置、切换和重置都与普通用户分开', () => {
  const custom = 'https://proxy.example.org/?url=';
  window.RUNTIME_CONFIG.IMAGE_PROXY = custom;
  window.RUNTIME_CONFIG.DOUBAN_PROXY = custom;
  localStorage.setItem('enableOptimization', 'false');
  localStorage.setItem('defaultAggregateSearch', 'false');
  localStorage.setItem('imageProxyMode', 'direct');
  localStorage.setItem('doubanProxyMode', 'custom');
  localStorage.setItem('doubanProxyUrl', custom);

  jest.isolateModules(() => {
    const { readSwitch, saveSwitch } = require('@/lib/storage.client');
    const {
      getProxyUrl,
      readProxy,
      setProxy,
      resetProxies,
    } = require('@/lib/proxy');
    expect(readSwitch('enableOptimization')).toBe(true);
    expect(readSwitch('defaultAggregateSearch')).toBe(true);
    expect(readProxy('douban')).toEqual({ mode: 'builtin', customUrl: '' });
    expect(readProxy('image')).toEqual({ mode: 'builtin', customUrl: '' });
    expect(getProxyUrl('image')).toBe('/api/image-proxy?url=');
    expect(getProxyUrl('douban')).toBeNull();
    saveSwitch('enableOptimization', false);
    setProxy('image', 'direct');
    setProxy('douban', 'custom', 'https://guest.example.org/?url=');
    expect(localStorage.getItem('doubanProxyUrl')).toBe(custom);
    expect(readSwitch('enableOptimization')).toBe(false);
    expect(readProxy('image').mode).toBe('direct');
    expect(readProxy('douban').mode).toBe('custom');
    resetProxies();
    saveSwitch('enableOptimization', true);
    expect(readProxy('image').mode).toBe('builtin');
    expect(readProxy('douban').mode).toBe('builtin');
  });

  profile({ username: 'alice', role: 'user' });
  jest.isolateModules(() => {
    const { readSwitch } = require('@/lib/storage.client');
    const { readProxy } = require('@/lib/proxy');
    expect(readSwitch('enableOptimization')).toBe(false);
    expect(readProxy('image').mode).toBe('direct');
    expect(readProxy('douban')).toEqual({ mode: 'custom', customUrl: custom });
  });
});
