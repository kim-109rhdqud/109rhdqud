import { useMemo, useState } from "react";
import { ArrowUpDown, BookOpen, HelpCircle, Plus, Search, SearchX, X } from "lucide-react";
import { MemeCard } from "../components/MemeCard";
import { useCategories } from "../lib/categoriesContext";
import { CATEGORY_COLORS } from "../data/categoryColors";
import { GRADES } from "../data/grades";
import { memeMatchScore } from "../lib/search";

// 밈 사전(2026-12-08 리디자인). 위계: 검색 > 카테고리(밑줄 탭, 개수) > 등급(세그먼트, 설명 토글) > 정렬.
// 개수는 "다른 필터는 그대로 두고 이 탭을 고르면 몇 개 나오나"를 보여줌.

const SORTS = [
  { key: "popular", label: "인기순" },
  { key: "recent", label: "최근 유행순" },
  { key: "alpha", label: "가나다순" },
  { key: "registered", label: "최신 등록순" },
];

const GRADE_OPTIONS = [
  { key: "전체", label: "전체" },
  ...Object.entries(GRADES).map(([key, g]) => ({ key, letter: key, label: g.label.split(" · ")[1] })),
  { key: "미분류", label: "미분류" },
];

// 등급 글자 동그라미 — GradeBadge와 같은 슬레이트 톤(진하기로 A>B>C).
const LETTER_TONE = {
  A: "bg-slate-800 text-white",
  B: "bg-slate-200 text-slate-700",
  C: "bg-white text-slate-500 ring-1 ring-slate-300",
};

function matchGrade(m, grade) {
  return grade === "전체" || (grade === "미분류" ? !m.grade : m.grade === grade);
}

export function DictionaryView({ setView, memes, user }) {
  const categories = useCategories();
  const [sort, setSort] = useState("popular");
  const [cat, setCat] = useState("전체");
  const [grade, setGrade] = useState("전체");
  const [q, setQ] = useState("");
  const [showGradeHelp, setShowGradeHelp] = useState(false);
  const isEditor = user && ["editor", "admin"].includes(user.role);

  const query = q.trim();
  const bySearch = useMemo(() => (query ? memes.filter((m) => memeMatchScore(m, query) > 0) : memes), [memes, query]);

  const catList = categories.filter((c) => c.inFilter);
  const catCount = (name) =>
    bySearch.filter((m) => matchGrade(m, grade) && (name === "전체" || m.categories.includes(name))).length;
  const gradeCount = (key) => bySearch.filter((m) => (cat === "전체" || m.categories.includes(cat)) && matchGrade(m, key)).length;

  let list = bySearch.filter((m) => (cat === "전체" || m.categories.includes(cat)) && matchGrade(m, grade));
  if (sort === "popular") list = [...list].sort((a, b) => b.popularity.buzz - a.popularity.buzz);
  if (sort === "recent") list = [...list].sort((a, b) => (a.rank.daily.r ?? 999) - (b.rank.daily.r ?? 999));
  if (sort === "alpha") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  if (sort === "registered") list = [...list].sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));

  const active = [
    query && { key: "q", label: `"${query}"`, clear: () => setQ("") },
    cat !== "전체" && { key: "cat", label: cat, clear: () => setCat("전체") },
    grade !== "전체" && {
      key: "grade",
      label: grade === "미분류" ? "등급 미분류" : `${grade}등급`,
      clear: () => setGrade("전체"),
    },
  ].filter(Boolean);
  const resetAll = () => {
    setQ("");
    setCat("전체");
    setGrade("전체");
  };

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

      {/* 카테고리 — 밑줄 탭 */}
      <div className="border-b border-neutral-200 mb-5">
        <div className="flex gap-6 overflow-x-auto -mb-px">
          {[{ name: "전체", color: null }, ...catList].map((c) => {
            const on = cat === c.name;
            const dot = c.color ? (CATEGORY_COLORS[c.color] ?? CATEGORY_COLORS.neutral).dot : null;
            return (
              <button
                key={c.name}
                onClick={() => setCat(c.name)}
                className={`relative shrink-0 inline-flex items-center gap-2 pb-3 text-sm transition-colors ${
                  on ? "text-neutral-900 font-semibold" : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                {dot && <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />}
                {c.name}
                <span className={`text-xs tabular-nums ${on ? "text-violet-600" : "text-neutral-400"}`}>{catCount(c.name)}</span>
                {on && <span className="absolute left-0 right-0 -bottom-px h-0.5 rounded-full brand-gradient" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 등급 + 정렬 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setShowGradeHelp((v) => !v)}
            className={`shrink-0 inline-flex items-center gap-1 text-xs font-medium transition-colors ${
              showGradeHelp ? "text-violet-600" : "text-neutral-500 hover:text-neutral-900"
            }`}
            aria-expanded={showGradeHelp}
          >
            등급 <HelpCircle size={13} />
          </button>
          <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl overflow-x-auto">
            {GRADE_OPTIONS.map((g) => {
              const on = grade === g.key;
              return (
                <button
                  key={g.key}
                  onClick={() => setGrade(g.key)}
                  title={GRADES[g.key]?.desc}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-all duration-150 ${
                    on ? "bg-white text-neutral-900 font-medium shadow-sm" : "text-neutral-500 hover:text-neutral-900"
                  }`}
                >
                  {g.letter && (
                    <span className={`w-4 h-4 rounded-full grid place-items-center text-[10px] font-bold ${LETTER_TONE[g.letter]}`}>
                      {g.letter}
                    </span>
                  )}
                  {g.label}
                  <span className="text-neutral-400 tabular-nums">{gradeCount(g.key)}</span>
                </button>
              );
            })}
          </div>
        </div>
        <label className="relative inline-flex items-center gap-1.5 self-start lg:self-auto text-sm text-neutral-600">
          <ArrowUpDown size={14} className="text-neutral-400" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="bg-transparent pr-1 outline-none cursor-pointer hover:text-neutral-900"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {showGradeHelp && (
        <div className="grid sm:grid-cols-3 gap-2 mb-4">
          {Object.entries(GRADES).map(([key, g]) => (
            <div key={key} className="rounded-xl bg-white ring-1 ring-neutral-200 p-3 flex gap-2.5">
              <span className={`w-5 h-5 shrink-0 rounded-full grid place-items-center text-[11px] font-bold ${LETTER_TONE[key]}`}>
                {key}
              </span>
              <div>
                <div className="text-xs font-medium text-neutral-900 mb-0.5">{g.label.split(" · ")[1]}</div>
                <div className="text-xs text-neutral-500 leading-relaxed">{g.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 결과 요약 */}
      <div className="flex flex-wrap items-center gap-2 min-h-8 mb-5 text-sm">
        <span className="text-neutral-500">
          결과 <b className="font-semibold text-neutral-900 tabular-nums">{list.length}</b>개
        </span>
        {active.map((f) => (
          <button
            key={f.key}
            onClick={f.clear}
            className="inline-flex items-center gap-1 rounded-full bg-violet-50 text-violet-700 px-2.5 py-1 text-xs hover:bg-violet-100 transition-colors"
          >
            {f.label} <X size={12} />
          </button>
        ))}
        {active.length > 1 && (
          <button onClick={resetAll} className="text-xs text-neutral-400 hover:text-neutral-900 underline underline-offset-2">
            전체 초기화
          </button>
        )}
      </div>

      {list.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((m) => (
            <MemeCard key={m.id} meme={m} onOpen={(id) => setView({ name: "detail", id })} />
          ))}
        </div>
      ) : memes.length === 0 ? (
        <div className="surface-card px-6 py-16 text-center">
          <div className="mx-auto mb-5 w-14 h-14 rounded-2xl brand-gradient grid place-items-center shadow-[0_8px_24px_-8px_rgba(124,58,237,0.6)]">
            <BookOpen size={26} className="text-white" />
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
          <p className="text-sm text-neutral-500 mb-5">필터를 줄이거나 다른 말로 찾아봐.</p>
          <button onClick={resetAll} className="btn-secondary">
            필터 초기화
          </button>
        </div>
      )}
    </div>
  );
}
