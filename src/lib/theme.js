// 라이트/다크 테마. <html>에 "dark" 클래스를 붙였다 떼는 게 전부(색은 src/index.css의 :root.dark).
// 처음엔 기기 설정(prefers-color-scheme)을 따르고, 네비의 해/달 버튼으로 고르면 그 브라우저에 기억함.
// 첫 화면 깜빡임을 막는 같은 규칙이 index.html <head>의 인라인 스크립트에도 있음 — 키를 바꾸면 둘 다 바꿀 것.
import { useEffect, useState } from "react";

const KEY = "trendbook:theme";
const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

function savedChoice() {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

function apply(theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function useTheme() {
  const [choice, setChoice] = useState(savedChoice);
  const [system, setSystem] = useState(() => (media()?.matches ? "dark" : "light"));
  const theme = choice ?? system;

  // 직접 고른 적 없으면 기기 설정이 바뀔 때 따라감
  useEffect(() => {
    const m = media();
    if (!m) return;
    const onChange = () => setSystem(m.matches ? "dark" : "light");
    m.addEventListener("change", onChange);
    return () => m.removeEventListener("change", onChange);
  }, []);

  useEffect(() => apply(theme), [theme]);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setChoice(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // 저장이 막혀 있으면 이번 방문 동안만 유지
    }
  };

  return { theme, toggle };
}
