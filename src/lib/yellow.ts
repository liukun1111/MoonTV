export const yellowWords = [
  '伦理片',
  '福利',
  '里番动漫',
  '门事件',
  '萝莉少女',
  '制服诱惑',
  '国产传媒',
  'cosplay',
  '黑丝诱惑',
  '无码',
  '日本无码',
  '有码',
  '日本有码',
  'SWAG',
  '网红主播',
  '色情片',
  '同性片',
  '福利视频',
  '福利片',
  '写真热舞',
];

// 只读取片源提供的分类，不用搜索词或影片简介决定分区。
const categories = [
  ...yellowWords,
  '倫理片',
  '成人片',
  '成人影片',
  '成人影视',
  '成人动漫',
  '情色片',
  '三级片',
  '18禁',
  '18+',
].map((word) => word.toLowerCase());

export function isAdult(item: { type_name?: string; class?: string }) {
  return [item.type_name, item.class].some((field) => {
    if (!field) return false;
    const labels = String(field).normalize('NFKC').toLowerCase();
    return (
      categories.some((word) => labels.includes(word)) ||
      labels
        .split(/[\s,，、/|]+/)
        .some((tag) =>
          ['成人', '伦理', '倫理', 'adult', 'r18', 'r-18'].includes(tag)
        )
    );
  });
}

// 普通区显式携带参数，避免复用旧版本的混合搜索缓存。
export function scopeParam(adult: boolean) {
  return adult ? 'scope=adult' : 'scope=main';
}
