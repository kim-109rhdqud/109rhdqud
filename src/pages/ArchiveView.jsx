import { useMemo, useState } from "react";
import { PillTabs } from "../components/PillTabs";
import { CategoryTag } from "../components/CategoryTag";

// 역사(연도별 아카이브). 2026-12-08부터 밈을 "대중화 시점"(popularized.date) 기준으로 배치함 —
// 최초 발생은 더 이른 기록이 나올 때마다 바뀌고, 정점은 오래 살아남은 말일수록 늦게 잡혀서(창화 등재 기준).
// 날짜는 "2007" / "2007.05" / "2007.05.12" — 월을 모르면 "월 미상" 칸에 들어감.
const FIRST_YEAR = 2000;
const CURRENT_YEAR = Number(new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 4));

function popularizedParts(meme) {
  const d = meme.popularized?.date;
  if (!d) return null;
  const [y, m] = d.split(".");
  return { year: Number(y), month: m ? Number(m) : null };
}

export function ArchiveView({ setView, memes }) {
  const byYear = useMemo(() => {
    const map = new Map();
    for (const meme of memes) {
      const p = popularizedParts(meme);
      if (!p) continue;
      if (!map.has(p.year)) map.set(p.year, []);
      map.get(p.year).push({ meme, month: p.month });
    }
    return map;
  }, [memes]);

  // 2000년~올해, 그리고 그보다 이른 해에 등록된 밈이 있으면 그 해도 탭에 넣음.
  const years = useMemo(() => {
    const set = new Set(Array.from({ length: CURRENT_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i));
    for (const y of byYear.keys()) set.add(y);
    return [...set].sort((a, b) => a - b);
  }, [byYear]);

  const latestWithData = [...byYear.keys()].sort((a, b) => b - a)[0];
  const [picked, setPicked] = useState(null);
  const year = picked ?? latestWithData ?? CURRENT_YEAR;

  const options = years.map((y) => ({ key: y, label: byYear.has(y) ? `${y} · ${byYear.get(y).length}` : String(y) }));
  const entries = byYear.get(year) ?? [];
  const unknownMonth = entries.filter((e) => e.month == null);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  const Row = ({ meme }) => (
    <button onClick={() => setView({ name: "detail", id: meme.id })} className="block w-full text-left group py-1">
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="text-neutral-900 font-medium group-hover:brand-gradient-text transition-all">{meme.name}</span>
        {meme.categories.map((c) => (
          <CategoryTag key={c}>{c}</CategoryTag>
        ))}
      </span>
      <span className="block text-xs text-neutral-500 mt-0.5">{meme.popularized.evidence}</span>
    </button>
  );

  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <h1 className="font-serif-kr text-3xl mb-6">역사</h1>
      <div className="pb-4 mb-8 border-b border-neutral-200">
        <PillTabs options={options} value={year} onChange={setPicked} wrap={false} shrink />
      </div>

      <h2 className="font-serif-kr text-2xl mb-1">{year}년 인터넷 연감</h2>
      <p className="text-sm text-neutral-400 mb-6">
        그 해 <b className="font-medium text-neutral-600">대중화된</b> 밈을 월별로 모았어. 언론이 새 현상으로 다루기 시작했거나 기사 수가
        크게 늘어난 때가 기준이야.
      </p>

      <div className="surface-card divide-y divide-neutral-100 overflow-hidden">
        {unknownMonth.length > 0 && (
          <div className="py-4 px-5">
            <div className="text-xs text-neutral-400 mb-1">{year}년 · 월 미상</div>
            {unknownMonth.map((e) => (
              <Row key={e.meme.id} meme={e.meme} />
            ))}
          </div>
        )}
        {months.map((m) => {
          const hits = entries.filter((e) => e.month === m);
          return (
            <div key={m} className="py-4 px-5">
              <div className="text-xs text-neutral-400 mb-1">
                {year}년 {m}월
              </div>
              {hits.length > 0 ? hits.map((e) => <Row key={e.meme.id} meme={e.meme} />) : <span className="text-neutral-300">○○</span>}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-neutral-400 mt-3">
        * ○○는 아직 그 달에 대중화된 밈이 등록되지 않은 달이야. 대중화 시점이 입력된 밈만 여기에 나와.
      </p>
    </div>
  );
}
