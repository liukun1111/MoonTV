import type { Favorite, PlayRecord } from './db.client';
import type { DoubanItem } from './types';

export const categories = {
  movie: { label: '电影', kind: 'movie', category: '热门', type: '全部' },
  tv: { label: '剧集', kind: 'tv', category: 'tv', type: 'tv' },
  show: { label: '综艺', kind: 'tv', category: 'show', type: 'show' },
} as const;
export type Category = keyof typeof categories;
export type Mood = '轻松' | '烧脑' | '治愈';
export type Pool = Mood | '随心' | '收藏';
export type PickItem = {
  title: string;
  year: string;
  category: Category;
  poster?: string;
  alternatePoster?: string;
  rate?: string;
  mood?: Mood;
  description?: string;
  sourceKey?: string;
  searchTitle?: string;
};
export type Feed = Partial<Record<Category, DoubanItem[]>>;

// 精选片单独立于实时榜单。不伪造热度、评分或播放源。
const selections: [Category, Mood, string, string, string][] = [
  ['movie', '烧脑', '星际穿越', '2014', '把时间拨慢，在宇宙深处读一封家书。'],
  ['movie', '治愈', '小森林 夏秋篇', '2014', '回到山里，和四季一起做饭。'],
  ['movie', '轻松', '白日梦想家', '2013', '从办公室出发，去冰岛追一张底片。'],
  ['movie', '烧脑', '盗梦空间', '2010', '留意每一层梦里，时间是怎样流动的。'],
  ['movie', '治愈', '海上钢琴师', '1998', '一架钢琴，一艘船，和一生的航程。'],
  [
    'movie',
    '轻松',
    '布达佩斯大饭店',
    '2014',
    '跟着一位门童，卷入一桩荒诞的遗产风波。',
  ],
  ['tv', '治愈', '去有风的地方', '2023', '在大理的小院里，给生活放个长假。'],
  ['tv', '烧脑', '开端', '2022', '同一班车不断出发，哪一站才是出口？'],
  [
    'tv',
    '轻松',
    '俗女养成记',
    '2019',
    '从台北回到台南，长大这件事可以慢慢来。',
  ],
  [
    'tv',
    '烧脑',
    '漫长的季节',
    '2023',
    '从一辆出租车开始，拼起小城里漫长的往事。',
  ],
  ['tv', '治愈', '请回答1988', '2015', '听见巷子里喊吃饭的声音了吗？'],
  ['tv', '轻松', '武林外传', '2006', '打尖还是住店？今晚在同福客栈歇个脚。'],
  [
    'show',
    '轻松',
    '快乐再出发',
    '2022',
    '老友重聚，来一场说走就走的海边旅行。',
  ],
  ['show', '烧脑', '明星大侦探 第一季', '2016', '记下线索，和嘉宾一起推理。'],
  [
    'show',
    '治愈',
    '声入人心 第一季',
    '2018',
    '关上灯，听一场美声与音乐剧的相遇。',
  ],
  ['show', '轻松', '一年一度喜剧大赛', '2021', '给自己一段笑出声的时间。'],
  ['show', '烧脑', '密室大逃脱 第一季', '2019', '找找房间里被忽略的机关。'],
  [
    'show',
    '治愈',
    '向往的生活 第一季',
    '2017',
    '在院里生火做饭，等朋友来敲门。',
  ],
];

export const curated: PickItem[] = selections.map(
  ([category, mood, title, year, description]) => ({
    category,
    mood,
    title,
    year,
    description,
  })
);

export function playbackUrl(item: PickItem) {
  const params = new URLSearchParams({ title: item.title });
  if (item.year) params.set('year', item.year);
  if (item.sourceKey) {
    const split = item.sourceKey.indexOf('+');
    params.set('source', item.sourceKey.slice(0, split));
    params.set('id', item.sourceKey.slice(split + 1));
    if (item.searchTitle) params.set('stitle', item.searchTitle);
  }
  params.set('stype', item.category === 'movie' ? 'movie' : 'tv');
  return '/play?' + params;
}

export function buildPool(
  pool: Pool,
  feed: Feed,
  favorites: Record<string, Favorite>,
  records: Record<string, PlayRecord>,
  unwatched: boolean
) {
  let items: PickItem[];
  if (pool === '收藏') {
    items = Object.entries(favorites).map(([sourceKey, f]) => ({
      sourceKey,
      title: f.title,
      category: f.total_episodes > 1 ? 'tv' : 'movie',
      year: f.year,
      poster: f.cover,
      searchTitle: f.search_title,
      description: f.source_name,
    }));
  } else if (pool === '随心') {
    items = (Object.keys(categories) as Category[]).flatMap(
      (category): PickItem[] => {
        const list = feed[category];
        return list?.length
          ? list.map((item) => ({ ...item, category }))
          : curated.filter((item) => item.category === category);
      }
    );
  } else items = curated.filter((item) => item.mood === pool);
  const watched = new Set(Object.values(records).map(identity));
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = identity(item);
    if (
      !item.title ||
      seen.has(key) ||
      (unwatched &&
        (watched.has(key) || (item.sourceKey && records[item.sourceKey])))
    )
      return false;
    seen.add(key);
    return true;
  });
}

export function identity(item: { title: string; year: string }) {
  return item.title.trim().toLowerCase() + '|' + item.year;
}

export function choose(items: PickItem[], previous: string[]) {
  let available = items.filter((i) => !previous.includes(identity(i)));
  let history = previous;
  if (!available.length) {
    history = previous.slice(-1);
    available = items.filter((i) => !history.includes(identity(i)));
  }
  const item =
    available[Math.floor(Math.random() * available.length)] || items[0];
  return item ? [...history, identity(item)] : [];
}
