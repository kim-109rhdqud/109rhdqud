import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, BookOpen, Check, ChevronDown, Plus, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { MemeCard } from "../components/MemeCard";
import { useCategories } from "../lib/categoriesContext";
import { CATEGORY_COLORS } from "../data/categoryColors";
import { GRADES } from "../data/grades";
import { memeMatchScore } from "../lib/search";
import { SelectMenu } from "../components/SelectMenu";

// 밈 사전(2026-12-08 리디자인). 쇼핑몰식 필터 — 카테고리·등급·키워드(=태그)를 체크박스로 여러 개 고름.
// 같은 칸 안에서는 "하나라도 맞으면"(OR), 칸끼리는 "모두 맞아야"(AND).
// 항목이 늘어나도 버티게: 칸마다 처음엔 몇 개만 보여주고 "더보기", 항목이 많으면 칸 안 검색창.
// 개수는 "다른 칸 조건은 그대로 두고 이걸 체크하면 몇 개 나오나"(일반적인 facet 카운트).
// 데스크톱은 왼쪽 사이드바, 모바일은 "필터" 버튼 → 아래에서 올라오는 시트.

const SORTS = [
  { key: "popular", label: "인기순", desc: "화제성 높은 순" },
  { key: "recent", label: "최근 유행순", desc: "유행이 늦게 시작된 것부터" },
  { key: "alpha", label: "가나다순", desc: "이름 ㄱ → ㅎ" },
  { key: "registered", label: "최신 등록순", desc: "사전에 최근 올라온 것부터" },
];

// "최근 유행순" 기준 — 유행 시기(period)의 시작 연·월. 없으면 대중화 시점. 둘 다 없으면 맨 뒤.
// period는 "2007.03 ~ 2008.12", "1999 ~ 2000년대 초"처럼 자유 형식이라 처음 나오는 연도(·월)만 읽음.
// (예전엔 rank.daily(실시간 순위)로 정렬했는데, 새로 등록하는 밈은 순위가 없어서 화면이 멈췄음.)
function trendStartKey(m) {
  for (const text of [m.period, m.popularized?.date]) {
    const hit = /(\d{4})(?:\.(\d{1,2}))?/.exec(text ?? "");
    if (hit) return Number(hit[1]) * 100 + Number(hit[2] ?? 0);
  }
  return -1;
}

const NO_GRADE = "none";
const LETTER_TONE = {
  A: "bg-slate-800 text-white",
  B: "bg-slate-200 text-slate-700",
  C: "bg-white text-slate-500 ring-1 ring-slate-300",
};

const FACETS = {
  cat: (m, sel) => sel.size === 0 || m.categories.some((c) => sel.has(c)),
  grade: (m, sel) => sel.size === 0 || sel.has(m.grade ?? NO_GRADE),
  tag: (m, sel) => sel.size === 0 || m.keywords.some((k) => sel.has(k)),
};

function toggle(set, key) {
  const next = new Set(set);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

/* 필터 칸 하나. options: [{ key, label, count, dot?, letter?, hint? }] */
function FacetGroup({ title, options, selected, onToggle, onClear, initial = 6, searchable = false, emptyText }) {
  const [open, setOpen] = useState(true);
  const [more, setMore] = useState(false);
  const [q, setQ] = useState("");
  const query = q.trim();
  const filtered = query ? options.filter((o) => o.label.includes(query)) : options;
  // 체크된 건 "더보기" 안에 숨지 않게 앞으로.
  const ordered = [...filtered.filter((o) => selected.has(o.key)), ...filtered.filter((o) => !selected.has(o.key))];
  const shown = more || query ? ordered : ordered.slice(0, initial);
  const hidden = ordered.length - shown.length;

  return (
    <div className="py-4 border-b border-neutral-100 last:border-b-0">
      <div className="flex items-center justify-between mb-1">
        <button onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-900">
          {title}
          {selected.size > 0 && <span className="text-xs font-medium text-violet-600">{selected.size}</span>}
          <ChevronDown size={14} className={`text-neutral-400 transition-transform ${open ? "" : "-rotate-90"}`} />
        </button>
        {selected.size > 0 && (
          <button onClick={onClear} className="text-xs text-neutral-400 hover:text-neutral-900">
            해제
          </button>
        )}
      </div>
      {open && (
        <>
          {searchable && options.length > initial && (
            <label className="mt-2 mb-1 flex items-center gap-2 rounded-lg bg-neutral-100 px-2.5 py-1.5">
              <Search size={13} className="text-neutral-400 shrink-0" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`${title} 찾기`}
                className="flex-1 min-w-0 bg-transparent text-xs outline-none placeholder:text-neutral-400"
              />
            </label>
          )}
          {options.length === 0 ? (
            <p className="text-xs text-neutral-400 py-1.5">{emptyText}</p>
          ) : (
            <ul className="mt-1">
              {shown.map((o) => {
                const on = selected.has(o.key);
                const dim = !on && o.count === 0;
                return (
                  <li key={o.key}>
                    <button
                      onClick={() => onToggle(o.key)}
                      title={o.hint}
                      className={`w-full flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-sm text-left transition-colors hover:bg-neutral-100 ${
                        dim ? "opacity-40" : ""
                      }`}
                    >
                      <span
                        className={`w-4 h-4 shrink-0 rounded-[5px] grid place-items-center transition-colors ${
                          on ? "brand-gradient" : "ring-1 ring-inset ring-neutral-300 bg-white"
                        }`}
                      >
                        {on && <Check size={11} strokeWidth={3} className="text-on-accent" />}
                      </span>
                      {o.dot && <span className={`w-1.5 h-1.5 shrink-0 rounded-full ${o.dot}`} />}
                      {o.letter && (
                        <span className={`w-4 h-4 shrink-0 rounded-full grid place-items-center text-[10px] font-bold ${LETTER_TONE[o.letter]}`}>
                          {o.letter}
                        </span>
                      )}
                      <span className={`flex-1 min-w-0 truncate ${on ? "text-neutral-900 font-medium" : "text-neutral-600"}`}>
                        {o.label}
                      </span>
                      <span className="text-xs text-neutral-400 tabular-nums">{o.count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {query && filtered.length === 0 && <p className="text-xs text-neutral-400 py-1.5">'{query}' 없음</p>}
          {!query && (hidden > 0 || more) && ordered.length > initial && (
            <button onClick={() => setMore((v) => !v)} className="mt-1 px-1.5 text-xs text-violet-600 hover:text-violet-800">
              {more ? "접기" : `더보기 ${hidden}`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// initialCat: 홈 "카테고리로 둘러보기"에서 넘어올 때 그 카테고리를 미리 체크(URL엔 안 실림).
export function DictionaryView({ setView, memes, user, initialCat }) {
  const categories = useCategories();
  const [sort, setSort] = useState("popular");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(() => ({ cat: new Set(initialCat ? [initialCat] : []), grade: new Set(), tag: new Set() }));
  const [sheetOpen, setSheetOpen] = useState(false);
  const isEditor = user && ["editor", "admin"].includes(user.role);

  // 모바일 시트가 열려 있을 땐 뒤 화면 스크롤 막기.
  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheetOpen]);

  const query = q.trim();
  const bySearch = useMemo(() => (query ? memes.filter((m) => memeMatchScore(m, query) > 0) : memes), [memes, query]);

  // facet 카운트용: 자기 칸만 빼고 나머지 조건을 적용한 목록.
  const except = (facet) =>
    bySearch.filter((m) => Object.entries(FACETS).every(([k, fn]) => k === facet || fn(m, sel[k])));
  const baseCat = except("cat");
  const baseGrade = except("grade");
  const baseTag = except("tag");

  const catOptions = categories
    .filter((c) => c.inFilter || sel.cat.has(c.name) || memes.some((m) => m.categories.includes(c.name)))
    .map((c) => ({
      key: c.name,
      label: c.name,
      dot: (CATEGORY_COLORS[c.color] ?? CATEGORY_COLORS.neutral).dot,
      count: baseCat.filter((m) => m.categories.includes(c.name)).length,
    }));

  const gradeOptions = [
    ...Object.entries(GRADES).map(([key, g]) => ({
      key,
      letter: key,
      label: g.label.split(" · ")[1],
      hint: g.desc,
      count: baseGrade.filter((m) => m.grade === key).length,
    })),
    { key: NO_GRADE, label: "미분류", hint: "아직 등급을 안 매긴 밈", count: baseGrade.filter((m) => !m.grade).length },
  ];

  // 키워드는 전체 밈에서 많이 쓰인 순 — 체크된 건 0개여도 남겨둠.
  const tagOptions = useMemo(() => {
    const freq = new Map();
    for (const m of memes) for (const k of m.keywords) freq.set(k, (freq.get(k) ?? 0) + 1);
    return [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko")).map(([k]) => k);
  }, [memes]).map((k) => ({ key: k, label: `#${k}`, count: baseTag.filter((m) => m.keywords.includes(k)).length }));

  let list = bySearch.filter((m) => Object.entries(FACETS).every(([k, fn]) => fn(m, sel[k])));
  if (sort === "popular") list = [...list].sort((a, b) => b.popularity.buzz - a.popularity.buzz);
  if (sort === "recent") list = [...list].sort((a, b) => trendStartKey(b) - trendStartKey(a) || b.popularity.buzz - a.popularity.buzz);
  if (sort === "alpha") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  if (sort === "registered") list = [...list].sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));

  const flip = (facet) => (key) => setSel((s) => ({ ...s, [facet]: toggle(s[facet], key) }));
  const clear = (facet) => () => setSel((s) => ({ ...s, [facet]: new Set() }));
  const resetAll = () => {
    setQ("");
    setSel({ cat: new Set(), grade: new Set(), tag: new Set() });
  };

  const chips = [
    ...[...sel.cat].map((k) => ({ id: `c:${k}`, label: k, off: () => flip("cat")(k) })),
    ...[...sel.grade].map((k) => ({ id: `g:${k}`, label: k === NO_GRADE ? "등급 미분류" : `${k}등급`, off: () => flip("grade")(k) })),
    ...[...sel.tag].map((k) => ({ id: `t:${k}`, label: `#${k}`, off: () => flip("tag")(k) })),
  ];
  const filterCount = sel.cat.size + sel.grade.size + sel.tag.size;

  const panel = (
    <>
      <FacetGroup title="카테고리" options={catOptions} selected={sel.cat} onToggle={flip("cat")} onClear={clear("cat")} searchable />
      <FacetGroup title="등급" options={gradeOptions} selected={sel.grade} onToggle={flip("grade")} onClear={clear("grade")} initial={4} />
      <FacetGroup
        title="키워드"
        options={tagOptions}
        selected={sel.tag}
        onToggle={flip("tag")}
        onClear={clear("tag")}
        initial={8}
        searchable
        emptyText="아직 키워드가 없어."
      />
    </>
  );

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      {/* 머리말 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium tracking-wider text-violet-600 mb-2">TREND DICTIONARY</p>
          <h1 className="font-serif-kr text-3xl sm:text-4xl text-neutral-900 mb-2">밈 사전</h1>
          <p className="text-sm text-neutral-500">
            한 시대를 지나간 말과 현상을 근거와 함께 모아뒀어.{" "}
            <span className="text-neutral-900 font-medium">총 {memes.length}개</span>
          </p>
        </div>
        {isEditor && (
          <button onClick={() => setView({ name: "registerMeme" })} className="btn-secondary shrink-0 self-start sm:self-auto">
            <Plus size={16} /> 밈 등록
          </button>
        )}
      </div>

      {/* 검색 */}
      <label className="flex items-center gap-3 bg-white rounded-2xl ring-1 ring-neutral-200 shadow-sm px-5 py-3.5 mb-8 transition-all focus-within:ring-2 focus-within:ring-violet-500/40 focus-within:shadow-[0_8px_30px_-8px_rgba(124,58,237,0.3)]">
        <Search size={20} className="text-neutral-400 shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="이름·키워드·설명으로 찾기"
          className="flex-1 min-w-0 bg-transparent outline-none text-neutral-900 placeholder:text-neutral-400"
        />
        {q && (
          <button onClick={() => setQ("")} aria-label="검색어 지우기" className="text-neutral-400 hover:text-neutral-700">
            <X size={18} />
          </button>
        )}
      </label>

      <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-6">
        {/* 데스크톱 사이드바 */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 surface-card px-4 py-1 max-h-[calc(100vh-8rem)] overflow-y-auto">
            <div className="flex items-center justify-between pt-4 pb-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-neutral-400">
                <SlidersHorizontal size={13} /> 필터
              </span>
              {filterCount > 0 && (
                <button onClick={resetAll} className="text-xs text-neutral-400 hover:text-neutral-900">
                  전체 해제
                </button>
              )}
            </div>
            {panel}
          </div>
        </aside>

        <div className="min-w-0">
          {/* 툴바 */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSheetOpen(true)}
                className={`lg:hidden inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm ring-1 transition-colors ${
                  filterCount ? "ring-violet-300 bg-violet-50 text-violet-700" : "ring-neutral-200 bg-white text-neutral-700"
                }`}
              >
                <SlidersHorizontal size={15} /> 필터{filterCount > 0 && ` ${filterCount}`}
              </button>
              <span className="text-sm text-neutral-500">
                결과 <b className="font-semibold text-neutral-900 tabular-nums">{list.length}</b>개
              </span>
            </div>
            <SelectMenu options={SORTS} value={sort} onChange={setSort} icon={ArrowUpDown} label="정렬" />
          </div>

          {/* 고른 조건 */}
          {(chips.length > 0 || query) && (
            <div className="flex flex-wrap items-center gap-1.5 mb-5">
              {query && (
                <button onClick={() => setQ("")} className="inline-flex items-center gap-1 rounded-full bg-neutral-900 text-white px-2.5 py-1 text-xs">
                  "{query}" <X size={12} />
                </button>
              )}
              {chips.map((c) => (
                <button
                  key={c.id}
                  onClick={c.off}
                  className="inline-flex items-center gap-1 rounded-full bg-violet-50 text-violet-700 px-2.5 py-1 text-xs hover:bg-violet-100 transition-colors"
                >
                  {c.label} <X size={12} />
                </button>
              ))}
              <button onClick={resetAll} className="ml-1 text-xs text-neutral-400 hover:text-neutral-900 underline underline-offset-2">
                초기화
              </button>
            </div>
          )}

          {list.length > 0 ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {list.map((m) => (
                <MemeCard key={m.id} meme={m} onOpen={(id) => setView({ name: "detail", id })} />
              ))}
            </div>
          ) : memes.length === 0 ? (
            <div className="surface-card px-6 py-16 text-center">
              <div className="mx-auto mb-5 w-14 h-14 rounded-2xl brand-gradient grid place-items-center shadow-[0_8px_24px_-8px_rgba(124,58,237,0.6)]">
                <BookOpen size={26} className="text-on-accent" />
              </div>
              <h2 className="font-serif-kr text-xl text-neutral-900 mb-2">사전이 아직 비어 있어</h2>
              <p className="text-sm text-neutral-500 mb-6">
                근거가 확인된 밈부터 한 칸씩 채워가는 중이야.
                <br className="hidden sm:block" /> 알고 있는 밈이 있다면 알려줘.
              </p>
              {isEditor ? (
                <button onClick={() => setView({ name: "registerMeme" })} className="btn-primary">
                  <Plus size={16} /> 첫 밈 등록하기
                </button>
              ) : (
                <button onClick={() => setView({ name: user ? "submit" : "auth" })} className="btn-primary">
                  밈 제보하기
                </button>
              )}
            </div>
          ) : (
            <div className="surface-card px-6 py-14 text-center">
              <SearchX size={32} className="mx-auto mb-4 text-neutral-300" />
              <h2 className="font-medium text-neutral-900 mb-1">조건에 맞는 밈이 없어</h2>
              <p className="text-sm text-neutral-500 mb-5">체크를 줄이거나 다른 말로 찾아봐.</p>
              <button onClick={resetAll} className="btn-secondary">
                필터 초기화
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 모바일 필터 시트 */}
      {sheetOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-neutral-900/40" onClick={() => setSheetOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] flex flex-col bg-white rounded-t-3xl shadow-2xl">
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <span className="font-semibold text-neutral-900">필터</span>
              <button onClick={() => setSheetOpen(false)} aria-label="닫기" className="text-neutral-400 hover:text-neutral-900">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5">{panel}</div>
            <div className="flex gap-2 px-5 py-4 border-t border-neutral-100">
              <button onClick={resetAll} className="btn-secondary flex-1">
                초기화
              </button>
              <button onClick={() => setSheetOpen(false)} className="btn-primary flex-[2]">
                결과 {list.length}개 보기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
