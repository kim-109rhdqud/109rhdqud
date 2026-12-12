import { useMemo, useState } from "react";
import { ArrowRight, Clock, LayoutGrid, Sparkles, TrendingUp } from "lucide-react";
import { SearchBar } from "../components/SearchBar";
import { MemeCard } from "../components/MemeCard";
import { RankChange } from "../components/RankChange";
import { useCategories } from "../lib/categoriesContext";
import { CATEGORY_COLORS } from "../data/categoryColors";
import { rankList } from "../data/rank";

// 홈(2026-12-08 리디자인). 검색 → 순위 TOP 5 + 둘러보기(카테고리·역사) → 새로 등록된 밈.
// 예전엔 검색창 아래 추천어가 고정 글자("두쫀쿠" 등)였는데, 실제 밈에서 뽑도록 바꿈.
const PERIODS = [
  { key: "daily", label: "일간" },
  { key: "weekly", label: "주간" },
  { key: "yearly", label: "연간" },
];

const RANK_BADGE = [
  "brand-gradient text-on-accent shadow-[0_4px_14px_-4px_rgba(124,58,237,0.6)]",
  "bg-neutral-800 text-white",
  "bg-amber-100 text-amber-800",
];

function SectionTitle({ icon: Icon, children, action }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="font-serif-kr text-xl text-neutral-900 flex items-center gap-2">
        <Icon size={18} className="text-fuchsia-500" /> {children}
      </h2>
      {action}
    </div>
  );
}

function MoreLink({ onClick, children }) {
  return (
    <button onClick={onClick} className="shrink-0 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-violet-700 transition-colors">
      {children} <ArrowRight size={14} />
    </button>
  );
}

export function HomeView({ setView, memes }) {
  const categories = useCategories();
  const [period, setPeriod] = useState("daily");
  const list = rankList(memes, period).slice(0, 5);

  const hot = useMemo(() => [...memes].sort((a, b) => b.popularity.buzz - a.popularity.buzz).slice(0, 4), [memes]);
  const latest = useMemo(
    () => [...memes].sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt)).slice(0, 3),
    [memes],
  );
  const catTiles = categories
    .map((c) => ({ ...c, count: memes.filter((m) => m.categories.includes(c.name)).length }))
    .filter((c) => c.inFilter || c.count > 0)
    .slice(0, 6);
  // 대중화 시점이 입력된 밈이 있는 해 중 최근 것 몇 개.
  const years = useMemo(() => {
    const map = new Map();
    for (const m of memes) {
      const y = m.popularized?.date?.split(".")[0];
      if (y) map.set(y, (map.get(y) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[0] - a[0]).slice(0, 4);
  }, [memes]);

  return (
    <div className="max-w-5xl mx-auto px-5">
      <section className="relative pt-20 pb-14 text-center overflow-hidden">
        {/* 은은하게 흐린 그라데이션 블롭 — 배경에 깊이감을 주되 텍스트 가독성은 안 건드림 */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[640px] max-w-full h-[320px] rounded-full bg-gradient-to-br from-violet-400 via-fuchsia-300 to-rose-300 opacity-25 dark:opacity-15 blur-3xl pointer-events-none" />

        <div className="relative">
          <h1 className="font-serif-kr text-black leading-tight">
            <span className="block text-3xl md:text-5xl">이게 무슨 밈이지?</span>
            <span className="block text-3xl md:text-5xl mt-1">
              요즘 이건 <span className="brand-gradient-text">왜 유행</span>해?
            </span>
          </h1>
          <p className="mt-4 text-neutral-500 text-sm md:text-base">
            흩어진 밈·유행어·상품 트렌드를 한 곳에서, 검증까지 함께.
          </p>
          <div className="mt-9 max-w-xl mx-auto">
            <SearchBar onSearch={(q) => setView({ name: "search", query: q })} memes={memes} />
          </div>
          {hot.length > 0 && (
            <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
              <span className="text-xs text-neutral-400">인기</span>
              {hot.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setView({ name: "detail", id: m.id })}
                  className="text-xs text-neutral-600 bg-white rounded-full ring-1 ring-neutral-200 px-3 py-1.5 shadow-sm hover:ring-violet-300 hover:text-violet-700 hover:-translate-y-0.5 transition-all duration-150"
                >
                  {m.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="grid lg:grid-cols-[1.4fr_1fr] gap-8 pb-14">
        {/* 순위 */}
        <div className="min-w-0">
          <SectionTitle
            icon={TrendingUp}
            action={
              <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl">
                {PERIODS.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => setPeriod(p.key)}
                    className={`rounded-lg px-3 py-1 text-xs transition-all duration-150 ${
                      period === p.key ? "bg-white text-neutral-900 font-medium shadow-sm" : "text-neutral-500 hover:text-neutral-900"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            }
          >
            지금 사람들이 찾는 밈
          </SectionTitle>
          <div className="surface-card divide-y divide-neutral-100 overflow-hidden">
            {list.length === 0 && <p className="p-8 text-center text-sm text-neutral-400">아직 순위 데이터가 없어.</p>}
            {list.map(({ meme, r, ch, isNew }) => (
              <button
                key={meme.id}
                onClick={() => setView({ name: "detail", id: meme.id })}
                className="group w-full flex items-center gap-4 py-3.5 px-4 text-left hover:bg-neutral-50 transition-colors"
              >
                <span className={`font-serif-kr text-sm w-8 h-8 rounded-full grid place-items-center shrink-0 ${RANK_BADGE[r - 1] ?? "text-neutral-400"}`}>
                  {r}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-neutral-900 font-medium truncate group-hover:brand-gradient-text transition-all">{meme.name}</div>
                  <div className="text-xs text-neutral-400 mt-0.5 truncate">{meme.oneLiner}</div>
                </div>
                <span className="hidden sm:block shrink-0 text-xs text-neutral-400 tabular-nums">화제성 {meme.popularity.buzz}</span>
                <span className="w-10 shrink-0 flex justify-end">
                  <RankChange ch={ch} isNew={isNew} />
                </span>
              </button>
            ))}
          </div>
          {list.length > 0 && (
            <div className="mt-3 flex justify-end">
              <MoreLink onClick={() => setView({ name: "trend" })}>전체 순위</MoreLink>
            </div>
          )}
        </div>

        {/* 둘러보기 */}
        <div className="min-w-0 space-y-8">
          <div>
            <SectionTitle icon={LayoutGrid}>카테고리로 둘러보기</SectionTitle>
            <div className="grid grid-cols-2 gap-2.5">
              {catTiles.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setView({ name: "dictionary", cat: c.name })}
                  className="surface-card-interactive flex items-center gap-2.5 px-3.5 py-3 text-left"
                >
                  <span className={`w-2 h-2 shrink-0 rounded-full ${(CATEGORY_COLORS[c.color] ?? CATEGORY_COLORS.neutral).dot}`} />
                  <span className="flex-1 min-w-0 truncate text-sm font-medium text-neutral-800">{c.name}</span>
                  <span className="text-xs text-neutral-400 tabular-nums">{c.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <SectionTitle icon={Clock} action={<MoreLink onClick={() => setView({ name: "archive" })}>역사 보기</MoreLink>}>
              연도별로 보기
            </SectionTitle>
            <button
              onClick={() => setView({ name: "archive" })}
              className="surface-card-interactive block w-full text-left px-4 py-4"
            >
              <span className="block text-sm text-neutral-600 leading-relaxed">
                그 해에 대중화된 밈을 연도·월별로 모아뒀어.
              </span>
              {years.length > 0 && (
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {years.map(([y, n]) => (
                    <span key={y} className="pill bg-violet-50 text-violet-700">
                      {y}년 · {n}
                    </span>
                  ))}
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      {latest.length > 0 && (
        <section className="pb-16">
          <SectionTitle icon={Sparkles} action={<MoreLink onClick={() => setView({ name: "dictionary" })}>밈 사전 전체</MoreLink>}>
            새로 등록된 밈
          </SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {latest.map((m) => (
              <MemeCard key={m.id} meme={m} onOpen={(id) => setView({ name: "detail", id })} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
