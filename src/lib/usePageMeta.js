import { useEffect } from "react";
import { SITE_DESC, SITE_NAME, pageMeta } from "./seo";

// 화면이 바뀔 때 브라우저 탭 제목·설명을 맞춤(구글은 JS를 돌려서 이것도 읽음). 서버 쪽은 api/page.js가 같은 pageMeta를 씀.
function setMeta(name, content) {
  let el = document.head.querySelector(`meta[name="${name}"]`);
  if (content == null) return el?.remove();
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("name", name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function usePageMeta(view, { memeById, count, loading }) {
  const meme = view.name === "detail" ? memeById(view.id) : undefined;
  // 밈 목록을 받기 전엔 "없는 밈"으로 판단하지 않음(검색 제외 표시가 잠깐이라도 붙으면 안 돼서).
  const { title, description, noindex } =
    view.name === "detail" && !meme && loading
      ? { title: SITE_NAME, description: SITE_DESC, noindex: false }
      : pageMeta(view, { meme, count });
  useEffect(() => {
    document.title = title;
    setMeta("description", description);
    setMeta("robots", noindex ? "noindex" : null);
  }, [title, description, noindex]);
}
