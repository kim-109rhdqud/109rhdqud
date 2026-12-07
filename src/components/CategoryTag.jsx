import { CATEGORY_COLORS } from "../data/categoryColors";
import { useCategories } from "../lib/categoriesContext";

// 카테고리마다 색을 다르게 줘서 한눈에 구분되게 함 — 색은 관리자가 "카테고리 관리"에서 정함(categories 표의 color 키).
// 목록에 없는 이름(지워졌거나 아직 로딩 전)은 회색.
export function CategoryTag({ children }) {
  const categories = useCategories();
  const colorKey = categories.find((c) => c.name === children)?.color;
  const colorClass = (CATEGORY_COLORS[colorKey] ?? CATEGORY_COLORS.neutral).tag;
  return <span className={`pill ${colorClass}`}>{children}</span>;
}
