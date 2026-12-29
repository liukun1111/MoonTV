import type { DoubanItem } from './types';

interface DoubanCategoryItem {
  id: string;
  title: string;
  card_subtitle?: string;
  pic?: { normal?: string; large?: string };
  rating?: { value: number };
}

export interface DoubanCategoryApiResponse {
  items: DoubanCategoryItem[];
}

// 本站接口和自定义代理共用转换逻辑。小图不可用时仍可按需加载同一部影片的大图。
export function toDoubanItem(item: DoubanCategoryItem): DoubanItem {
  const normal = item.pic?.normal?.trim();
  const large = item.pic?.large?.trim();
  return {
    id: item.id,
    title: item.title,
    poster: normal || large || '',
    alternatePoster: normal && large && normal !== large ? large : undefined,
    rate: item.rating?.value ? item.rating.value.toFixed(1) : '',
    year: item.card_subtitle?.match(/(\d{4})/)?.[1] || '',
  };
}
