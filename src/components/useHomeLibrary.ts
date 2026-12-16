import { useEffect, useState } from 'react';

import {
  Favorite,
  getAllFavorites,
  getAllPlayRecords,
  PlayRecord,
  subscribeToDataUpdates,
} from '@/lib/db.client';

// 首页、收藏和抽片共用一份数据，避免切换视图时重复请求。
export function useHomeLibrary() {
  const [favorites, setFavorites] = useState<Record<string, Favorite>>();
  const [records, setRecords] = useState<Record<string, PlayRecord>>();
  useEffect(() => {
    let active = true;
    const stopFavorites = subscribeToDataUpdates<Record<string, Favorite>>(
      'favoritesUpdated',
      setFavorites
    );
    const stopRecords = subscribeToDataUpdates<Record<string, PlayRecord>>(
      'playRecordsUpdated',
      setRecords
    );
    getAllFavorites()
      .catch(() => ({}))
      .then((value) => {
        if (active) setFavorites((old) => old ?? value);
      });
    getAllPlayRecords()
      .catch(() => ({}))
      .then((value) => {
        if (active) setRecords((old) => old ?? value);
      });
    return () => {
      active = false;
      stopFavorites();
      stopRecords();
    };
  }, []);
  return { favorites, records };
}
