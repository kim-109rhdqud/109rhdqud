// 밈 검색 매칭. "관련 키워드"가 사실상 태그 역할을 해서, 검색어가 키워드보다 길어도 찾히게 함
// (예: 키워드 "실화냐" ↔ 검색어 "실화냐 진짜"). 점수가 높을수록 위에 보여줌. 0이면 결과에서 뺌.
const MIN_LEN = 2; // 한 글자 키워드/단어는 너무 많이 걸려서 "검색어 안에 포함" 매칭에선 제외

function fields(m) {
  return [m.name, ...(m.keywords ?? []), m.oneLiner ?? ""];
}

export function memeMatchScore(m, query) {
  const q = query.trim();
  if (!q) return 0;
  const texts = fields(m);
  // 1) 검색어 전체가 이름·키워드·한줄설명 안에 있음 (기존 방식)
  if (m.name === q || (m.keywords ?? []).includes(q)) return 100;
  if (texts.some((t) => t.includes(q))) return 80;
  // 2) 이름이나 키워드가 검색어 안에 통째로 들어 있음 ("실화냐 진짜" ⊃ "실화냐")
  if ([m.name, ...(m.keywords ?? [])].some((t) => t.length >= MIN_LEN && q.includes(t))) return 60;
  // 3) 띄어쓰기로 나눈 단어 중 하나라도 맞음 — 맞는 단어가 많을수록 위로
  const tokens = q.split(/\s+/).filter((t) => t.length >= MIN_LEN);
  if (tokens.length < 2) return 0;
  const hits = tokens.filter((tok) => texts.some((t) => t.includes(tok))).length;
  return hits > 0 ? 10 + Math.round((hits / tokens.length) * 40) : 0;
}

export function searchMemes(memes, query) {
  return memes
    .map((m) => ({ m, score: memeMatchScore(m, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.m);
}
