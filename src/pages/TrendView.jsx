import { useState } from "react";
import { Check } from "lucide-react";
import { RankChange } from "../components/RankChange";
import { CategoryTag } from "../components/CategoryTag";
import { useCategories } from "../lib/categoriesContext";
import { CATEGORY_COLORS } from "../data/categoryColors";
import { unifiedRankList } from "../data/rank";

// 트렌드 순위(2026-12-08 리디자인). 기간은 세그먼트, 카테고리는 여러 개 고를 수 있는 칩(가로 스크롤 — 늘어나도 한 줄).
const PERIODS = [
  { key: "daily", label: "오늘" },
  { key: "weekly", label: "이번 주" },
  { key: "monthly", label: "이번 달" },
  { key: "yearly", label: "올해" },
  { key: "custom", label: "직접 설정" },
];

const RANK_BADGE = [
  "brand-gradient text-white shadow-[0_4px_14px_-4px_rgba(124,58,237,0.6)]",
  "bg-neutral-800 text-white",
  "bg-amber-100 text-amber-800",
];

function Metric({ label, value }) {
  return (
    <div className="w-20">
      <div className="flex items-baseline justify-between text-[11px] text-neutral-400 mb-1">
        {label}
        <span className="text-xs font-medium text-neutral-700 tabular-nums">{value}</span>
      </div>
      <div className="h-1 rounded-full bg-neutral-100 overflow-hidden">
        <div className="h-full rounded-full brand-gradient" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

export function TrendView({ setView, memes }) {
  const categories = useCategories();
  const [period, setPeriod] = useState("daily");
  const [cats, setCats] = useState(() => new Set());
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const all = unifiedRankList(memes, period);
  const list = cats.size === 0 ? all : all.filter(({ meme }) => meme.categories.some((c) => cats.has(c)));
  const toggleCat = (name) =>
    setCats((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  const catList = categories.filter((c) => c.inFilter || cats.has(c.name));

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <p className="text-xs font-medium tracking-wider text-violet-600 mb-2">TREND</p>
      <h1 className="font-serif-kr text-3xl sm:text-4xl text-neutral-900 mb-2">트렌드</h1>
      <p className="text-sm text-neutral-500 mb-6">기간·카테고리별로 지금 유행하는 것들을 순위로 확인해봐.</p>

      <div className="flex flex-col gap-3 mb-6">
        <div className="inline-flex self-start max-w-full gap-1 p-1 bg-neutral-100 rounded-xl overflow-x-auto">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm transition-all duration-150 ${
                period === p.key ? "bg-white text-neutral-900 font-medium shadow-sm" : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {period === "custom" && (
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="input-field w-auto bg-white" />
            <span className="text-neutral-300">~</span>
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="input-field w-auto bg-white" />
          </div>
        )}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setCats(new Set())}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs ring-1 transition-colors ${
              cats.size === 0 ? "bg-neutral-900 text-white ring-neutral-900" : "bg-white text-neutral-600 ring-neutral-200 hover:ring-neutral-400"
            }`}
          >
            전체
          </button>
          {catList.map((c) => {
            const on = cats.has(c.name);
            return (
              <button
                key={c.name}
                onClick={() => toggleCat(c.name)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ring-1 transition-colors ${
                  on ? "bg-violet-50 text-violet-700 ring-violet-300 font-medium" : "bg-white text-neutral-600 ring-neutral-200 hover:ring-neutral-400"
                }`}
              >
                {on ? (
                  <Check size={12} strokeWidth={3} />
                ) : (
                  <span className={`w-1.5 h-1.5 rounded-full ${(CATEGORY_COLORS[c.color] ?? CATEGORY_COLORS.neutral).dot}`} />
                )}
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {period === "custom" ? (
        <p className="text-sm text-neutral-400 surface-card p-8 text-center">
          직접 설정한 기간의 순위는 실제 조회·검색 집계가 쌓이면 보여줄게.
        </p>
      ) : list.length === 0 ? (
        <p className="text-sm text-neutral-400 surface-card p-8 text-center">
          {all.length === 0 ? "아직 순위 데이터가 없어." : "고른 카테고리에 해당하는 순위가 없어."}
        </p>
      ) : (
        <div className="surface-card divide-y divide-neutral-100 overflow-hidden">
          {list.map(({ meme, r, ch, isNew, search, buzz }) => (
            <button
              key={meme.id}
              onClick={() => setView({ name: "detail", id: meme.id })}
              className="group flex items-center gap-3 sm:gap-4 w-full text-left py-4 px-4 sm:px-5 hover:bg-neutral-50 transition-colors"
            >
              <span
                className={`font-serif-kr text-sm w-8 h-8 rounded-full grid place-items-center shrink-0 ${
                  RANK_BADGE[r - 1] ?? "text-neutral-400"
                }`}
              >
                {r}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-neutral-900 group-hover:brand-gradient-text transition-all mr-0.5">{meme.name}</span>
                  {meme.categories.map((c) => (
                    <CategoryTag key={c}>{c}</CategoryTag>
                  ))}
                </div>
                <div className="text-xs text-neutral-400 mt-1 truncate">{meme.oneLiner}</div>
              </div>
              <div className="hidden sm:flex shrink-0 items-center gap-4">
                <Metric label="검색량" value={search} />
                <Metric label="화제성" value={buzz} />
              </div>
              <span className="sm:hidden shrink-0 text-xs text-neutral-500 tabular-nums">화제성 {buzz}</span>
              <span className="w-10 shrink-0 flex justify-end">
                <RankChange ch={ch} isNew={isNew} />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
