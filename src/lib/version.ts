'use client';

const CURRENT_VERSION = '20261223153234';

// 版本检查结果枚举
export enum UpdateStatus {
  HAS_UPDATE = 'has_update', // 有新版本
  NO_UPDATE = 'no_update', // 无新版本
  FETCH_FAILED = 'fetch_failed', // 获取失败
}

export const PROJECT_URL = 'https://github.com/liukun1111/MoonTV';
const versionUrl =
  'https://raw.githubusercontent.com/liukun1111/MoonTV/main/VERSION.txt';

// 打开用户菜单时检查一次。第三方站点离线时不影响登录或浏览。
let pending: Promise<UpdateStatus> | undefined;
export function checkForUpdates(): Promise<UpdateStatus> {
  if (!pending) pending = fetchVersion();
  return pending;
}

async function fetchVersion(): Promise<UpdateStatus> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(versionUrl, {
      signal: controller.signal,
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) return UpdateStatus.FETCH_FAILED;
    const version = (await response.text()).trim();
    if (!/^\d{14}$/.test(version)) return UpdateStatus.FETCH_FAILED;
    return version > CURRENT_VERSION
      ? UpdateStatus.HAS_UPDATE
      : UpdateStatus.NO_UPDATE;
  } catch {
    return UpdateStatus.FETCH_FAILED;
  } finally {
    clearTimeout(timeout);
  }
}

export { CURRENT_VERSION };
