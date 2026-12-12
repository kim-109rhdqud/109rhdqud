import { useState } from "react";
import { ChevronDown, ChevronRight, Heart, Pencil, PlayCircle, ShieldCheck, Trash2, User } from "lucide-react";
import { CategoryTag } from "../components/CategoryTag";
import { MemeCard } from "../components/MemeCard";
import { MetricBar } from "../components/MetricBar";
import { Sparkline } from "../components/Sparkline";
import { SectionHeading } from "../components/SectionHeading";
import { VerificationBadge, VerificationSection } from "../components/VerificationBadge";
import { VerificationEditForm } from "../components/VerificationEditForm";
import { GradeBadge } from "../components/GradeBadge";
import { RecordSection } from "../components/RecordSection";
import { useCategories } from "../lib/categoriesContext";
import { deleteMeme } from "../lib/api";

export function DetailView({ id, setView, user, scraps, toggleScrap, memeById, refreshMemes }) {
  const categoryNames = useCategories().map((c) => c.name);
  const meme = memeById(id);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [editVerification, setEditVerification] = useState(false);
  if (!meme) return <div className="max-w-5xl mx-auto px-5 py-20 text-center text-neutral-500">밈을 찾을 수 없어.</div>;

  const isScrapped = scraps.includes(meme.id);
  const isEditor = user && ["editor", "admin"].includes(user.role);

  // 삭제는 관리자 전용. 목록 갱신보다 화면 이동을 먼저 해서, 지워진 밈의 상세 화면이
  // 잠깐 "밈을 찾을 수 없어"로 바뀌었다가 넘어가는 깜빡임을 없앰.
  const handleDelete = async () => {
    if (!window.confirm(`"${meme.name}"을(를) 삭제할까? 랭킹·인증마크·스크랩 기록도 같이 지워지고 되돌릴 수 없어.`)) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteMeme(meme.id);
      setView({ name: "dictionary" });
      refreshMemes();
    } catch (err) {
      setDeleteError(err.message);
      setDeleting(false);
    }
  };
  const related = meme.relatedMemeIds.map(memeById).filter(Boolean);
  const relatedGrouped = categoryNames.map((cat) => ({
    cat,
    items: related.filter((m) => m.categories.includes(cat)),
  })).filter((g) => g.items.length > 0);


  // 관련 키워드 = 태그. 누르면 같은 키워드를 가진 밈을 검색 결과로 모아 보여줌.
  const keywordPills =
    meme.keywords.length > 0 ? (
      <span className="flex flex-wrap gap-1.5">
        {meme.keywords.map((k) => (
          <button
            key={k}
            onClick={() => setView({ name: "search", query: k })}
            title={`'${k}' 키워드가 있는 밈 모아 보기`}
            className="text-xs bg-violet-50 text-violet-700 rounded-full px-2.5 py-1 hover:bg-violet-100 transition-colors"
          >
            #{k}
          </button>
        ))}
      </span>
    ) : (
      <span className="text-neutral-400">없음</span>
    );

  const facts = [
    ["유행 시기", meme.period],
    ["주요 플랫폼", meme.platforms.join(", ")],
    ["대중화 시점", meme.popularized?.date],
  ].filter(([, v]) => v);

  // 2026-12-08 리디자인: 본문(설명·기록·유래) + 오른쪽 요약 칸(핵심 정보·키워드·유행 지표, 데스크톱에서 따라옴).
  // 비어 있는 관련 영상/인물/밈 섹션은 안 그림. 에디터용 인증마크 수정은 접어둠(본문 흐름을 안 끊게).
  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      {/* 밈은 유행어·상품·인물 등을 다 포괄하는 상위 개념 — "밈 › 유행어"처럼 위치를 보여줌(창화 피드백). */}
      <nav className="flex flex-wrap items-center gap-1 text-xs text-neutral-400 mb-4">
        <button onClick={() => setView({ name: "dictionary" })} className="hover:text-neutral-900 transition-colors">
          밈 사전
        </button>
        <ChevronRight size={12} className="text-neutral-300" />
        {meme.categories.map((c, i) => (
          <span key={c} className="inline-flex items-center gap-1">
            {i > 0 && <span className="text-neutral-300">·</span>}
            <button onClick={() => setView({ name: "dictionary", cat: c })} className="hover:text-neutral-900 transition-colors">
              {c}
            </button>
          </span>
        ))}
      </nav>

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {meme.categories.map((c) => (
            <CategoryTag key={c}>{c}</CategoryTag>
          ))}
          <VerificationBadge verification={meme.verification} />
          <GradeBadge grade={meme.grade} />
        </div>
        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="font-serif-kr text-3xl md:text-5xl text-neutral-900">{meme.name}</h1>
          <button
            onClick={() => (user ? toggleScrap(meme.id) : setView({ name: "auth" }))}
            className={`shrink-0 flex items-center gap-1.5 text-sm rounded-full px-3.5 py-2 transition-all duration-150 ${
              isScrapped
                ? "bg-rose-500 text-on-accent shadow-[0_4px_14px_-4px_rgba(244,63,94,0.6)]"
                : "ring-1 ring-neutral-200 text-neutral-600 hover:ring-rose-300 hover:text-rose-500 bg-white"
            }`}
          >
            <Heart size={14} fill={isScrapped ? "white" : "none"} /> {isScrapped ? "스크랩됨" : "스크랩"}
          </button>
        </div>
        <p className="text-neutral-500 md:text-lg">{meme.oneLiner}</p>
        {isEditor && (
          <div className="flex flex-wrap items-center gap-1 mt-3 -ml-2.5">
            <button onClick={() => setView({ name: "editMeme", id: meme.id })} className="btn-ghost !px-2.5 !py-1.5 text-xs">
              <Pencil size={13} /> 수정
            </button>
            {user.role === "admin" && (
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="btn-ghost !px-2.5 !py-1.5 text-xs hover:!bg-rose-50 hover:!text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={13} /> {deleting ? "삭제 중..." : "삭제"}
              </button>
            )}
            {deleteError && <span className="text-xs text-rose-600 ml-1">{deleteError}</span>}
          </div>
        )}
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
        {/* 본문 */}
        <div className="min-w-0">
          {/* 한 줄 요약 */}
          <div className="rounded-2xl p-5 sm:p-6 text-on-accent relative overflow-hidden mb-4">
            <div className="absolute inset-0 brand-gradient" />
            <div className="relative text-xs font-medium tracking-wider opacity-80 mb-1.5">한 줄 요약</div>
            <p className="relative font-serif-kr text-lg sm:text-xl leading-snug">{meme.oneLineSummary}</p>
          </div>

          {/* 설명 */}
          <div className="surface-card divide-y divide-neutral-100 mb-12">
            {[
              ["이게 뭐야?", meme.whatIsIt],
              ["왜 유행했어?", meme.whyPopular],
              ["어떻게 사용하는 거야?", meme.howToUse],
            ].map(([title, text]) => (
              <div key={title} className="p-5 sm:p-6">
                <h3 className="font-serif-kr text-base text-neutral-900 mb-2">{title}</h3>
                <p className="text-sm sm:text-[15px] text-neutral-600 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>

          {/* 기록과 근거(아카이브 등급·최초 기록·정점·확산 경로·원본 소재·미확인) */}
          <RecordSection meme={meme} />

          {/* 유래와 확산 과정 */}
          {meme.timeline.length > 0 && (
            <section className="mb-12">
              <SectionHeading title="유래와 확산 과정" />
              <div className="relative pl-6 space-y-6">
                <div className="absolute left-[3px] top-1 bottom-1 w-0.5 brand-gradient rounded-full opacity-30" />
                {meme.timeline.map((t, i) => (
                  <div key={i} className="relative">
                    <span className="absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full brand-gradient ring-4 ring-neutral-50" />
                    <div className="text-xs text-neutral-400 mb-0.5">{t.date}</div>
                    <div className="text-sm text-neutral-900">{t.text}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 에디터 인증 */}
          <VerificationSection verification={meme.verification} />
          {isEditor && (
            <div className="-mt-8 mb-12">
              <button
                onClick={() => setEditVerification((v) => !v)}
                aria-expanded={editVerification}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 hover:text-violet-900"
              >
                <ShieldCheck size={14} /> 에디터 전용 · 인증마크 수정
                <ChevronDown size={14} className={`transition-transform ${editVerification ? "rotate-180" : ""}`} />
              </button>
              {editVerification && <VerificationEditForm meme={meme} onUpdated={refreshMemes} />}
            </div>
          )}

          {/* 관련 영상 — 링크가 없는 참고 목록이라 재생 버튼처럼 보이지 않게 줄 목록으로 */}
          {meme.relatedVideos.length > 0 && (
            <section className="mb-12">
              <SectionHeading title="관련 영상" />
              <ul className="surface-card divide-y divide-neutral-100">
                {meme.relatedVideos.map((v, i) => (
                  <li key={i} className="flex items-center gap-3 px-4 py-3.5">
                    <PlayCircle size={20} className="shrink-0 text-fuchsia-500" />
                    <div className="min-w-0">
                      <div className="text-sm text-neutral-900 font-medium truncate">{v.title}</div>
                      <div className="text-xs text-neutral-400 mt-0.5">{v.channel}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 관련 인물 */}
          {meme.relatedPeople.length > 0 && (
            <section className="mb-12">
              <SectionHeading title="관련 인물" />
              <div className="space-y-3">
                {meme.relatedPeople.map((p, i) => (
                  <div key={i} className="flex gap-3 surface-card p-4">
                    <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 shrink-0">
                      <User size={18} />
                    </div>
                    <div>
                      <div className="text-neutral-900 text-sm font-medium">{p.name}</div>
                      <div className="text-xs text-neutral-500 mt-0.5">{p.reason}</div>
                      <div className="text-xs text-neutral-400 mt-1">출처: {p.content}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* 요약 칸 */}
        <aside className="mb-12 lg:mb-0">
          <div className="lg:sticky lg:top-24 space-y-4">
            <div className="surface-card p-5">
              <dl className="space-y-4 text-sm">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-neutral-400 mb-1">{label}</dt>
                    <dd className="text-neutral-900">{value}</dd>
                  </div>
                ))}
                <div>
                  <dt className="text-xs text-neutral-400 mb-1.5">관련 키워드</dt>
                  <dd>{keywordPills}</dd>
                </div>
              </dl>
            </div>
            <div className="surface-card p-5">
              <h2 className="font-serif-kr text-sm text-neutral-900 mb-4">유행 지표</h2>
              <div className={`space-y-4 ${meme.popularity.trend.length >= 2 ? "mb-6" : ""}`}>
                <MetricBar label="화제성" value={meme.popularity.buzz} />
                <MetricBar label="검색량" value={meme.popularity.search} />
                <MetricBar label="사용 빈도" value={meme.popularity.usage} />
              </div>
              {meme.popularity.trend.length >= 2 && <Sparkline label="최근 관심도 추이" values={meme.popularity.trend} />}
            </div>
          </div>
        </aside>
      </div>

      {/* 관련 밈 (카테고리별로 관련 유행어 / 관련 상품 / 관련 챌린지 등으로 구분) */}
      {relatedGrouped.length > 0 && (
        <section className="mt-4 pt-10 border-t border-neutral-200">
          <SectionHeading title="관련 밈" />
          <div className="space-y-6">
            {relatedGrouped.map((g) => (
              <div key={g.cat}>
                <h3 className="text-sm text-neutral-500 mb-3">관련 {g.cat}</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {g.items.map((m) => (
                    <MemeCard key={m.id} meme={m} onOpen={(mid) => setView({ name: "detail", id: mid })} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
