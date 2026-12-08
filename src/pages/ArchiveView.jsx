import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CategoryTag } from "../components/CategoryTag";
import { GradeBadge } from "../components/GradeBadge";

// 역사(연도별 아카이브). 밈을 "대중화 시점"(popularized.date) 기준으로 배치함 —
// 최초 발생은 더 이른 기록이 나올 때마다 바뀌고, 정점은 오래 살아남은 말일수록 늦게 잡혀서(창화 등재 기준).
// 날짜는 "2007" / "2007.05" / "2007.05.12" — 월을 모르면 "월 미상"으로 맨 위에 둠.
// 2026-12-08 리디자인: 연도는 10년 단위로 묶어 고르고(탭이 27개씩 늘어서지 않게), 밈이 있는 달만 타임라인으로 보여줌.
const FIRST_YEAR = 2000;
const CURRENT_YEAR = Number(new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 4));
const decadeOf = (y) => Math.floor(y / 10) * 10;

function popularizedParts(meme) {
  const d = meme.popularized?.date;
  if (!d) return null;
  const [y, m, day] = d.split(".");
  return { year: Number(y), month: m ? Number(m) : null, day: day ? Number(day) : null };
}

export function ArchiveView({ setView, memes }) {
  const byYear = useMemo(() => {
    const map = new Map();
    for (const meme of memes) {
      const p = popularizedParts(meme);
      if (!p) continue;
      if (!map.has(p.year)) map.set(p.year, []);
      map.get(p.year).push({ meme, month: p.month, day: p.day });
    }
    return map;
  }, [memes]);

  // 2000년~올해, 그리고 그보다 이른 해에 등록된 밈이 있으면 그 해도 넣음.
  const years = useMemo(() => {
    const set = new Set(Array.from({ length: CURRENT_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i));
    for (const y of byYear.keys()) set.add(y);
    return [...set].sort((a, b) => a - b);
  }, [byYear]);
  const decades = [...new Set(years.map(decadeOf))];

  const latestWithData = [...byYear.keys()].sort((a, b) => b - a)[0];
  const [picked, setPicked] = useState(null);
  const year = picked ?? latestWithData ?? CURRENT_YEAR;
  const decade = decadeOf(year);
  const decadeYears = years.filter((y) => decadeOf(y) === decade);
  const count = (y) => byYear.get(y)?.length ?? 0;
  const decadeCount = (d) => years.filter((y) => decadeOf(y) === d).reduce((n, y) => n + count(y), 0);
  // 10년 단위를 바꾸면 그 안에서 밈이 있는 가장 최근 해(없으면 마지막 해)로.
  const pickDecade = (d) => {
    const ys = years.filter((y) => decadeOf(y) === d);
    setPicked([...ys].reverse().find((y) => count(y) > 0) ?? ys[ys.length - 1]);
  };

  // 모바일 가로 연도 줄에서 고른 해가 화면 밖이면 가운데로 당겨옴.
  const rowRef = useRef(null);
  useEffect(() => {
    const row = rowRef.current;
    const el = row?.querySelector("[data-on]");
    if (row && el) row.scrollLeft = el.offsetLeft - row.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2;
  }, [year]);

  const idx = years.indexOf(year);
  const entries = byYear.get(year) ?? [];
  const groups = [
    { key: "unknown", label: "월 미상", items: entries.filter((e) => e.month == null) },
    ...Array.from({ length: 12 }, (_, i) => ({
      key: i + 1,
      label: `${i + 1}월`,
      items: entries.filter((e) => e.month === i + 1).sort((a, b) => (a.day ?? 99) - (b.day ?? 99)),
    })),
  ].filter((g) => g.items.length > 0);

  const YearButton = ({ y, vertical }) => {
    const on = y === year;
    const n = count(y);
    return (
      <button
        onClick={() => setPicked(y)}
        data-on={on ? "" : undefined}
        className={`shrink-0 flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
          vertical ? "w-full" : ""
        } ${on ? "bg-violet-50 text-violet-700 font-semibold" : n ? "text-neutral-700 hover:bg-neutral-100" : "text-neutral-300 hover:bg-neutral-100"}`}
      >
        {y}
        {n > 0 && <span className={`text-xs tabular-nums ${on ? "text-violet-500" : "text-neutral-400"}`}>{n}</span>}
      </button>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <p className="text-xs font-medium tracking-wider text-violet-600 mb-2">ARCHIVE</p>
      <h1 className="font-serif-kr text-3xl sm:text-4xl text-neutral-900 mb-2">역사</h1>
      <p className="text-sm text-neutral-500 mb-6">
        밈이 <b className="font-medium text-neutral-700">대중화된 해</b>를 기준으로 모았어. 언론이 새 현상으로 다루기 시작했거나 기사 수가 크게
        늘어난 때야.
      </p>

      {/* 10년 단위 */}
      <div className="inline-flex gap-1 p-1 bg-neutral-100 rounded-xl mb-6 max-w-full overflow-x-auto">
        {decades.map((d) => (
          <button
            key={d}
            onClick={() => pickDecade(d)}
            className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm transition-all duration-150 ${
              d === decade ? "bg-white text-neutral-900 font-medium shadow-sm" : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            {d}년대
            {decadeCount(d) > 0 && <span className="ml-1.5 text-xs text-neutral-400 tabular-nums">{decadeCount(d)}</span>}
          </button>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-[160px_1fr] lg:gap-8">
        {/* 연도: 데스크톱은 세로 목록, 모바일은 가로 스크롤 */}
        <div className="hidden lg:flex flex-col gap-0.5 self-start sticky top-24">
          {decadeYears.map((y) => (
            <YearButton key={y} y={y} vertical />
          ))}
        </div>
        <div ref={rowRef} className="lg:hidden flex gap-1 overflow-x-auto pb-3 mb-4 border-b border-neutral-200">
          {decadeYears.map((y) => (
            <YearButton key={y} y={y} />
          ))}
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif-kr text-2xl sm:text-3xl text-neutral-900">
              {year}년 <span className="text-base font-normal text-neutral-400 ml-1">{entries.length}개</span>
            </h2>
            <div className="flex gap-1">
              <button
                onClick={() => setPicked(years[idx - 1])}
                disabled={idx <= 0}
                aria-label="이전 해"
                className="w-9 h-9 grid place-items-center rounded-full ring-1 ring-neutral-200 bg-white text-neutral-600 hover:ring-neutral-400 disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => setPicked(years[idx + 1])}
                disabled={idx >= years.length - 1}
                aria-label="다음 해"
                className="w-9 h-9 grid place-items-center rounded-full ring-1 ring-neutral-200 bg-white text-neutral-600 hover:ring-neutral-400 disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {groups.length === 0 ? (
            <p className="surface-card p-10 text-center text-sm text-neutral-400">
              {year}년에 대중화된 밈은 아직 등록되지 않았어.
            </p>
          ) : (
            <ol className="relative">
              {/* 세로 선 */}
              <span className="absolute left-[4.25rem] top-2 bottom-2 w-px bg-neutral-200" aria-hidden />
              {groups.map((g) => (
                <li key={g.key} className="relative flex gap-6 pb-6 last:pb-0">
                  <div className="w-14 shrink-0 pt-3 text-right text-sm font-semibold text-neutral-900">{g.label}</div>
                  <span className="absolute left-[4.25rem] top-[1.05rem] -translate-x-1/2 w-2.5 h-2.5 rounded-full brand-gradient ring-4 ring-neutral-50" aria-hidden />
                  <div className="flex-1 min-w-0 space-y-2.5">
                    {g.items.map(({ meme }) => (
                      <button
                        key={meme.id}
                        onClick={() => setView({ name: "detail", id: meme.id })}
                        className="surface-card-interactive block w-full text-left px-4 py-3.5 group"
                      >
                        <span className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="font-serif-kr text-base text-neutral-900 group-hover:brand-gradient-text transition-all mr-1">
                            {meme.name}
                          </span>
                          {meme.categories.map((c) => (
                            <CategoryTag key={c}>{c}</CategoryTag>
                          ))}
                          <GradeBadge grade={meme.grade} compact />
                          <span className="ml-auto text-xs text-neutral-400 tabular-nums">{meme.popularized.date}</span>
                        </span>
                        <span className="block text-sm text-neutral-500 line-clamp-1">{meme.oneLiner}</span>
                        <span className="block text-xs text-neutral-400 mt-1.5">근거 · {meme.popularized.evidence}</span>
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          )}
          <p className="text-xs text-neutral-400 mt-6">* 대중화 시점이 입력된 밈만 여기에 나와. 밈이 있는 달만 보여줘.</p>
        </div>
      </div>
    </div>
  );
}
