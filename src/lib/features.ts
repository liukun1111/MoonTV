import type { PickItem } from './screening';

export const artwork: Record<string, string> = {
  星际穿越: 'interstellar',
  '小森林 夏秋篇': 'forest',
  白日梦想家: 'mitty',
  盗梦空间: 'inception',
  海上钢琴师: 'piano',
  布达佩斯大饭店: 'budapest',
  去有风的地方: 'wind',
  开端: 'loop',
  俗女养成记: 'house',
  漫长的季节: 'season',
  请回答1988: 'reply',
  武林外传: 'inn',
  快乐再出发: 'beach',
  '明星大侦探 第一季': 'detective',
  '声入人心 第一季': 'voice',
  一年一度喜剧大赛: 'comedy',
  '密室大逃脱 第一季': 'escape',
  '向往的生活 第一季': 'life',
};

export function localPoster(title: string) {
  return Object.prototype.hasOwnProperty.call(artwork, title)
    ? '/art/' + artwork[title] + '.webp'
    : '';
}

type Feature = PickItem & {
  scene: string;
  original: string;
  genres: string[];
};

export const features: Feature[] = [
  {
    title: '星际穿越',
    original: 'Interstellar',
    year: '2014',
    category: 'movie',
    genres: ['科幻', '冒险', '剧情'],
    description:
      '为了给人类找到新的家园，库珀踏上了穿越虫洞的旅程。星河的另一端，女儿还在等他回来。',
    scene: 'orbit',
  },
  {
    title: '白日梦想家',
    original: 'The Secret Life of Walter Mitty',
    year: '2013',
    category: 'movie',
    genres: ['冒险', '喜剧', '剧情'],
    description:
      '一张消失的底片，把爱做白日梦的沃尔特带出办公室。这一次，冰岛的风真的吹到了他脸上。',
    scene: 'road',
  },
  {
    title: '布达佩斯大饭店',
    original: 'The Grand Budapest Hotel',
    year: '2014',
    category: 'movie',
    genres: ['喜剧', '冒险', '剧情'],
    description:
      '雪山深处的粉色饭店里，一幅名画让礼宾员和小门童卷进了一场荒唐又危险的遗产风波。',
    scene: 'hotel',
  },
  {
    title: '盗梦空间',
    original: 'Inception',
    year: '2010',
    category: 'movie',
    genres: ['科幻', '悬疑', '动作'],
    description:
      '这一次，柯布要在别人的梦里种下一个念头。城市开始折叠，回家的路却越来越难辨认。',
    scene: 'dream',
  },
];
