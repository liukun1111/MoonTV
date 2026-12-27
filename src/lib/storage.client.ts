import { getAuthInfoFromBrowserCookie } from './auth';

// 登录、退出都整页跳转。固定本页的存储方式，防止另一个标签页登录后
// 旧播放器的定时保存把访客进度上传到新账号。
const viewer = getAuthInfoFromBrowserCookie();
export const isGuest = viewer?.role === 'guest';
const runtime =
  typeof window === 'undefined'
    ? undefined
    : (window as Window & { RUNTIME_CONFIG?: { STORAGE_TYPE?: string } })
        .RUNTIME_CONFIG;

export const STORAGE_TYPE = isGuest
  ? 'localstorage'
  : runtime?.STORAGE_TYPE || 'localstorage';

export function localKey(key: string) {
  return isGuest ? 'moontv:guest:' + key : key;
}

export function sameViewer() {
  const current = getAuthInfoFromBrowserCookie();
  return (
    viewer?.role === current?.role && viewer?.username === current?.username
  );
}

type SwitchName = 'defaultAggregateSearch' | 'enableOptimization';

export function readSwitch(name: SwitchName) {
  return (
    typeof window === 'undefined' ||
    localStorage.getItem(localKey(name)) !== 'false'
  );
}

export function saveSwitch(name: SwitchName, enabled: boolean) {
  localStorage.setItem(localKey(name), String(enabled));
}
