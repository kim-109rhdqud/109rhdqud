import { createContext, useContext } from "react";

// 카테고리 목록(서버 GET /categories, 순서대로)을 앱 전체에서 쓰게 하는 컨텍스트. App이 Provider로 감쌈.
// 태그 색(CategoryTag)처럼 MemeCard 안쪽 깊은 곳에서도 필요해서 props로 내려보내는 대신 컨텍스트로 둠.
export const CategoriesContext = createContext([]);

export function useCategories() {
  return useContext(CategoriesContext);
}
