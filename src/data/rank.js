export function rankList(memes, period) {
  return memes
    .filter((m) => m.rank[period])
    .map((m) => ({ meme: m, ...m.rank[period], search: m.popularity.search, buzz: m.popularity.buzz }))
    .sort((a, b) => a.r - b.r);
}

// "직접 설정" 기간 순위는 실제 조회·검색 집계가 생기기 전까지 비워둠 — 예전엔 기간 문자열 해시로
// 가짜 숫자를 만들어 보여줬는데(Mock), 실제 밈만 남은 지금은 오해를 주니까 삭제함(2026-12-07).
export function unifiedRankList(memes, period) {
  if (period === "custom") return [];
  return rankList(memes, period);
}
