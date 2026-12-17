import { getAuthInfoFromBrowserCookie } from './auth';
import {
  CacheUpdateEvent,
  Favorite,
  generateStorageKey,
  PlayRecord,
} from './db.client';
import { SkipConfig } from './types';

// 每次确认进入后创建独立实例。账号模式的专区数据只留在本次页面的内存里，
// 不写入普通区的持久缓存，也不向普通区广播变更。
export function createAdultLibrary() {
  const owner = getAuthInfoFromBrowserCookie()?.username;
  const local =
    (window as Window & { RUNTIME_CONFIG?: { STORAGE_TYPE?: string } })
      .RUNTIME_CONFIG?.STORAGE_TYPE === 'localstorage';
  const events = new EventTarget();
  const checkOwner = () => {
    if (getAuthInfoFromBrowserCookie()?.username !== owner)
      throw new Error('账号已切换');
  };

  function collection<T>(name: string, field: string, event: CacheUpdateEvent) {
    const path = '/api/' + name + '?scope=adult';
    const localKey = 'moontv:adult:' + name;
    let snapshot: Record<string, T> | undefined;
    let pending: Promise<Record<string, T>> | undefined;
    let writes = Promise.resolve();

    const publish = (next: Record<string, T>) => {
      checkOwner();
      snapshot = next;
      events.dispatchEvent(new CustomEvent(event, { detail: next }));
      return next;
    };
    async function request(suffix = '', options: RequestInit = {}) {
      checkOwner();
      const response = await fetch(path + suffix, {
        ...options,
        cache: 'no-store',
      });
      checkOwner();
      if (!response.ok) throw new Error('专区同步失败');
      return response;
    }
    async function read() {
      checkOwner();
      if (local)
        return JSON.parse(localStorage.getItem(localKey) || '{}') as Record<
          string,
          T
        >;
      return (await (await request()).json()) as Record<string, T>;
    }
    function get(refresh = false): Promise<Record<string, T>> {
      checkOwner();
      if (pending) return pending;
      if (snapshot && !refresh) return Promise.resolve(snapshot);
      pending = writes
        .then(read)
        .then(publish)
        .finally(() => {
          pending = undefined;
        });
      return pending;
    }
    // 写入与刷新串行，较早的云端快照不能覆盖刚保存的播放进度。
    function update(key?: string, value?: T) {
      const prior = pending;
      const task = writes.then(async () => {
        await prior;
        checkOwner();
        const next = key ? { ...(snapshot ?? (await read())) } : {};
        if (key && value) next[key] = value;
        else if (key) delete next[key];
        if (local) localStorage.setItem(localKey, JSON.stringify(next));
        else if (value)
          await request('', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, [field]: value }),
          });
        else
          await request(key ? '&key=' + encodeURIComponent(key) : '', {
            method: 'DELETE',
          });
        publish(next);
      });
      writes = task.catch(() => {
        window.dispatchEvent(
          new CustomEvent('globalError', {
            detail: { message: '专区保存失败，请稍后重试' },
          })
        );
      });
      return task;
    }
    return {
      get,
      save: (source: string, id: string, item: T) =>
        update(generateStorageKey(source, id), item),
      remove: (source: string, id: string) =>
        update(generateStorageKey(source, id)),
      clear: () => update(),
    };
  }

  const favorites = collection<Favorite>(
    'favorites',
    'favorite',
    'favoritesUpdated'
  );
  const records = collection<PlayRecord>(
    'playrecords',
    'record',
    'playRecordsUpdated'
  );
  const skips = collection<SkipConfig>(
    'skipconfigs',
    'config',
    'skipConfigsUpdated'
  );
  return {
    getAllFavorites: favorites.get,
    saveFavorite: favorites.save,
    deleteFavorite: favorites.remove,
    clearAllFavorites: favorites.clear,
    isFavorited: async (source: string, id: string) =>
      !!(await favorites.get())[generateStorageKey(source, id)],
    getAllPlayRecords: records.get,
    savePlayRecord: records.save,
    deletePlayRecord: records.remove,
    clearAllPlayRecords: records.clear,
    getSkipConfig: async (source: string, id: string) =>
      (await skips.get())[generateStorageKey(source, id)] || null,
    saveSkipConfig: skips.save,
    deleteSkipConfig: skips.remove,
    async refreshAllCache() {
      await Promise.all([
        favorites.get(true),
        records.get(true),
        skips.get(true),
      ]);
    },
    subscribeToDataUpdates<T>(
      name: CacheUpdateEvent,
      callback: (value: T) => void
    ) {
      const listener = (e: Event) => callback((e as CustomEvent<T>).detail);
      events.addEventListener(name, listener);
      return () => events.removeEventListener(name, listener);
    },
  };
}
