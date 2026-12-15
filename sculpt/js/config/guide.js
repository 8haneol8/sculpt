// 종목 가이드 (초보자용): 준비 · 동작 · 집중 포인트 · 흔한 실수
import { GUIDE1 } from './guide1.js';
import { GUIDE2 } from './guide2.js';

const ALL = { ...GUIDE1, ...GUIDE2 };

export function guideFor(id) {
  const g = ALL[id];
  if (!g) return null;
  return { setup: g[0], move: g[1], focus: g[2], mistake: g[3] };
}

// 자세 영상 찾아보기 (유튜브 검색)
export function videoSearchUrl(name) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${name} 자세`);
}
