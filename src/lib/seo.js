// 페이지 제목·설명(검색 노출용, 2026-12-14). 브라우저(App.jsx — 화면이 바뀔 때 document.title 갱신)와
// Vercel 함수(api/page.js — 검색 로봇·카톡 미리보기가 읽는 HTML을 서버에서 만들어 줌)가 같이 씀.
// 그래서 React/브라우저 전용 코드를 넣으면 안 됨(순수 함수만).
// meme은 서버 원본(GET /memes)이든 프론트 정규화본이든 상관없음 — 둘 다 있는 필드(name, oneLiner, period …)만 읽음.

export const SITE_NAME = "유행도감";
export const SITE_URL = "https://109rhdqud.vercel.app"; // 도메인을 바꾸면 여기 + public/robots.txt + index.html
export const SITE_DESC = "한 시대를 지나간 말과 현상을 근거와 함께 모은 사전. 유행어·밈의 뜻과 유래, 유행 시기를 찾아봐.";

// 검색에 안 띄울 화면(로그인·개인·관리·입력 화면). robots.txt의 Disallow와 맞출 것.
const PRIVATE_VIEWS = new Set([
  "auth",
  "mypage",
  "editProfile",
  "scraps",
  "admin",
  "adminStats",
  "adminCategories",
  "submit",
  "mySubmissions",
  "submissionQueue",
  "registerMeme",
  "editMeme",
  "search",
]);

export function clip(text, max = 150) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

export function memeMeta(meme) {
  const period = meme.period ? ` 유행 시기 ${meme.period}.` : "";
  return {
    title: `${meme.name} 뜻·유래 — ${SITE_NAME}`,
    description: clip(`${meme.name}: ${meme.oneLiner}.${period} ${meme.oneLineSummary ?? ""}`),
  };
}

// view: routes.js의 view 객체. meme: detail 화면이면 그 밈(없으면 undefined). count: 전체 밈 수(설명 문구용).
export function pageMeta(view, { meme, count } = {}) {
  const noindex = PRIVATE_VIEWS.has(view.name);
  switch (view.name) {
    case "detail":
      return meme
        ? { ...memeMeta(meme), noindex: false }
        : { title: `찾을 수 없는 밈 — ${SITE_NAME}`, description: SITE_DESC, noindex: true };
    case "dictionary":
      return {
        title: `밈 사전 — ${SITE_NAME}`,
        description: `유행어·밈${count ? ` ${count}개를` : "을"} 카테고리·등급·키워드로 찾아보는 사전. 뜻과 유래, 유행 시기를 근거와 함께 정리했어.`,
        noindex,
      };
    case "archive":
      return {
        title: `연도별 유행 역사 — ${SITE_NAME}`,
        description: "2000년부터 지금까지, 그 해에 대중화된 유행어·밈을 연도·월별로 모아봤어.",
        noindex,
      };
    case "trend":
      return { title: `트렌드 — ${SITE_NAME}`, description: "기간·카테고리별로 지금 유행하는 것들을 순위로 확인해봐.", noindex };
    case "home":
      return { title: `${SITE_NAME} — 유행어·밈의 뜻과 유래 사전`, description: SITE_DESC, noindex };
    default:
      return { title: SITE_NAME, description: SITE_DESC, noindex };
  }
}
