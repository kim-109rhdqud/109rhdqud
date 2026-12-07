// 카테고리 색 팔레트(2026-12-07, 관리자가 카테고리 추가 시 여기서 고름). 서버 CATEGORY_COLORS(server/src/routes/categories.js)와 키가 같아야 함.
// Tailwind는 빌드 때 소스에 적힌 클래스만 만들어서, DB에는 키만 저장하고 실제 클래스 문자열은 여기 고정해둠.
// 디자인 컨벤션대로 옅은 파스텔 톤만 — 색을 늘릴 땐 산만해지지 않게 신중히.
export const CATEGORY_COLORS = {
  violet: { label: "보라", tag: "bg-violet-50 text-violet-700", dot: "bg-violet-400" },
  blue: { label: "파랑", tag: "bg-blue-50 text-blue-700", dot: "bg-blue-400" },
  sky: { label: "하늘", tag: "bg-sky-50 text-sky-700", dot: "bg-sky-400" },
  emerald: { label: "초록", tag: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-400" },
  lime: { label: "연두", tag: "bg-lime-50 text-lime-700", dot: "bg-lime-400" },
  amber: { label: "노랑", tag: "bg-amber-50 text-amber-700", dot: "bg-amber-400" },
  orange: { label: "주황", tag: "bg-orange-50 text-orange-700", dot: "bg-orange-400" },
  rose: { label: "분홍", tag: "bg-rose-50 text-rose-700", dot: "bg-rose-400" },
  fuchsia: { label: "자주", tag: "bg-fuchsia-50 text-fuchsia-700", dot: "bg-fuchsia-400" },
  neutral: { label: "회색", tag: "bg-neutral-100 text-neutral-600", dot: "bg-neutral-400" },
};
