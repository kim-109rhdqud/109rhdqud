import { useEffect, useRef, useState } from "react";
import { PlusCircle, Sparkles, Trash2 } from "lucide-react";
import { createMeme, updateMeme } from "../lib/api";
import { useCategories } from "../lib/categoriesContext";
import { Field } from "../components/Field";
import { GRADES } from "../data/grades";
import { SelectMenu } from "../components/SelectMenu";

// 등재 기준(창화, 2026-12-08). [기준, 설명]
const CRITERIA = [
  ["일반인의 일상에 녹아 있다", "커뮤니티 일부만 아는 말이 아니라 평범한 사람도 알고 쓰는 말"],
  ["시대상을 반영한다", "그 말을 보면 당시 사회 분위기가 보임"],
  ["당시의 기록이 남아 있다", "기사·국어원 자료 등 확인할 수 있는 근거가 있음"],
];

// 임시저장 — 이 앱에서 localStorage를 쓰는 유일한 곳. 막혀 있거나(사생활 보호 모드) 꽉 차면 그냥 저장 없이 동작.
const DRAFT_PREFIX = "trendbook:meme-draft:";
function loadDraft(key) {
  try {
    const d = JSON.parse(localStorage.getItem(key));
    return d && typeof d.values === "object" && d.values ? d : null;
  } catch {
    return null;
  }
}
function saveDraft(key, draft) {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}
function clearDraft(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // 저장소를 못 쓰는 환경 — 지울 것도 없음
  }
}
function formatSavedAt(ts) {
  return new Date(ts).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

// "2007.03 ~ 2008.12" → ["2007.03", "2008.12"]. 끝이 "진행중"이면 뒤 칸은 비움.
function splitPeriod(period) {
  if (!period) return ["", ""];
  const [start, ...rest] = period.split("~");
  const end = rest.join("~").trim();
  return [start.trim(), /^진행\s*중$/.test(end) ? "" : end];
}

function splitCsv(text) {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// 등록 폼을 주제별 카드로 나눔(2026-12-08) — 칸이 30개 가까이라 한 덩어리면 어디까지 썼는지 알기 어려움.
function Section({ title, desc, optional, children }) {
  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3 mb-1">
        <h2 className="font-serif-kr text-base text-neutral-900">{title}</h2>
        {optional && <span className="text-[11px] text-neutral-400 shrink-0">선택</span>}
      </div>
      {desc && <p className="text-xs text-neutral-400 mb-5">{desc}</p>}
      <div className="space-y-4">{children}</div>
    </section>
  );
}

// 타임라인/관련 영상/관련 인물처럼 "행을 추가/삭제하는 목록" UI를 한 군데서 재사용.
function RowListField({ label, rows, setRows, fields, addLabel }) {
  const emptyRow = Object.fromEntries(fields.map((f) => [f.key, ""]));
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="block text-xs font-medium text-neutral-600">{label}</span>
        <button
          type="button"
          onClick={() => setRows([...rows, emptyRow])}
          className="text-xs text-violet-600 hover:text-violet-700 flex items-center gap-1"
        >
          <PlusCircle size={13} /> {addLabel}
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="text-xs text-neutral-400 rounded-xl border border-dashed border-neutral-200 px-3 py-2.5">아직 없어.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, i) => (
            <div key={i} className="flex items-start gap-2 bg-neutral-50 rounded-xl p-2.5">
              <div className={`flex-1 grid gap-1.5 ${fields.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                {fields.map((f) => (
                  <input
                    key={f.key}
                    value={row[f.key]}
                    onChange={(e) => {
                      const next = [...rows];
                      next[i] = { ...next[i], [f.key]: e.target.value };
                      setRows(next);
                    }}
                    placeholder={f.placeholder}
                    className="input-field !py-1.5 text-sm"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRows(rows.filter((_, idx) => idx !== i))}
                className="text-neutral-300 hover:text-rose-500 mt-1.5 shrink-0"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 등록과 수정을 같은 폼으로 처리함. editing(기존 밈)이 있으면 수정 모드 — 기존 값으로 채워서 시작하고,
// 서버가 필드를 통째로 교체하므로 손 안 댄 필드도 그대로 다시 보냄. id는 URL에 쓰여서 수정 불가.
export function RegisterMemeView(props) {
  // 임시저장을 지우고 처음부터 다시 쓸 때 key를 바꿔 폼 전체를 새로 만듦.
  const [nonce, setNonce] = useState(0);
  return <RegisterMemeForm key={nonce} {...props} onReset={() => setNonce((n) => n + 1)} />;
}

function RegisterMemeForm({ user, setView, memes, refreshMemes, prefill, editing, onReset }) {
  const categoryNames = useCategories().map((c) => c.name);
  // 임시저장(창화 2026-12-12): 쓰는 도중 인터넷이 끊기거나 창을 닫아도 남게 이 브라우저에 자동 저장.
  // 새 등록 / 제보 등록 / 밈별 수정마다 따로 저장하고, 등록·저장에 성공하면 지움.
  const draftKey = `${DRAFT_PREFIX}${editing ? `edit:${editing.id}` : prefill?.submissionId ? `sub:${prefill.submissionId}` : "new"}`;
  const [saved] = useState(() => loadDraft(draftKey));
  const init = (k, fallback) => (saved?.values && k in saved.values ? saved.values[k] : fallback);
  const [id, setId] = useState(init("id", editing?.id ?? ""));
  const [name, setName] = useState(init("name", editing?.name ?? prefill?.name ?? ""));
  const [categories, setCategories] = useState(init("categories", editing?.categories ?? (prefill?.category ? [prefill.category] : [])));
  const [oneLiner, setOneLiner] = useState(init("oneLiner", editing?.oneLiner ?? prefill?.oneLiner ?? ""));
  const [oneLineSummary, setOneLineSummary] = useState(init("oneLineSummary", editing?.oneLineSummary ?? ""));
  const [whatIsIt, setWhatIsIt] = useState(init("whatIsIt", editing?.whatIsIt ?? ""));
  const [whyPopular, setWhyPopular] = useState(init("whyPopular", editing?.whyPopular ?? ""));
  const [howToUse, setHowToUse] = useState(init("howToUse", editing?.howToUse ?? ""));
  const [platforms, setPlatforms] = useState(init("platforms", editing?.platforms.join(", ") ?? ""));
  const [periodStart, setPeriodStart] = useState(init("periodStart", splitPeriod(editing?.period)[0]));
  const [periodEnd, setPeriodEnd] = useState(init("periodEnd", splitPeriod(editing?.period)[1]));
  const [keywords, setKeywords] = useState(init("keywords", editing?.keywords.join(", ") ?? ""));
  const [buzz, setBuzz] = useState(init("buzz", editing?.popularity.buzz ?? 50));
  const [search, setSearch] = useState(init("search", editing?.popularity.search ?? 50));
  const [usage, setUsage] = useState(init("usage", editing?.popularity.usage ?? 50));
  const [trend, setTrend] = useState(init("trend", editing?.popularity.trend.join(",") ?? ""));
  const [timeline, setTimeline] = useState(init("timeline", editing?.timeline ?? []));
  const [relatedVideos, setRelatedVideos] = useState(init("relatedVideos", editing?.relatedVideos ?? []));
  const [relatedPeople, setRelatedPeople] = useState(init("relatedPeople", editing?.relatedPeople ?? []));
  const [relatedMemeIds, setRelatedMemeIds] = useState(init("relatedMemeIds", editing?.relatedMemeIds ?? []));
  // 아카이브 기록·근거(전부 선택). 날짜는 "2007" / "2007.03" / "2007.03.12" 문자열 — 2000년대 밈은 연/월만 확실한 경우가 많아서.
  const [grade, setGrade] = useState(init("grade", editing?.grade ?? ""));
  const [popularized, setPopularized] = useState(init("popularized", {
    date: editing?.popularized?.date ?? "",
    evidence: editing?.popularized?.evidence ?? "",
    url: editing?.popularized?.url ?? "",
  }));
  // 등재 기준 체크(창화 2026-12-08). 새로 등록할 때만 확인 — 셋 다 해당돼야 등록, 애매하면 노션 조사 표에 먼저.
  const [criteria, setCriteria] = useState([false, false, false]);
  const [firstRecord, setFirstRecord] = useState(init("firstRecord", {
    date: editing?.firstRecord?.date ?? "",
    source: editing?.firstRecord?.source ?? "",
    url: editing?.firstRecord?.url ?? "",
  }));
  const [peak, setPeak] = useState(init("peak", {
    date: editing?.peak?.date ?? "",
    evidence: editing?.peak?.evidence ?? "",
    url: editing?.peak?.url ?? "",
  }));
  const [spreadPath, setSpreadPath] = useState(init("spreadPath", editing?.spreadPath.join(", ") ?? ""));
  const [sourceLinks, setSourceLinks] = useState(init("sourceLinks", editing?.sourceLinks ?? []));
  const [unverified, setUnverified] = useState(init("unverified", editing?.unverified.join("\n") ?? ""));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  const values = {
    id, name, categories, oneLiner, oneLineSummary, whatIsIt, whyPopular, howToUse, platforms, periodStart, periodEnd,
    keywords, buzz, search, usage, trend, timeline, relatedVideos, relatedPeople, relatedMemeIds, grade, popularized,
    firstRecord, peak, spreadPath, sourceLinks, unverified,
  };
  const snapshot = JSON.stringify(values);
  // 처음 화면 그대로면(아무것도 안 고쳤으면) 저장하지 않음 — 열어보기만 해도 임시저장이 생기는 걸 막음.
  const initialSnapshot = useRef(snapshot);
  const [savedAt, setSavedAt] = useState(saved?.savedAt ?? null);
  useEffect(() => {
    if (done || snapshot === initialSnapshot.current) return;
    const t = setTimeout(() => {
      const at = Date.now();
      if (saveDraft(draftKey, { savedAt: at, values: JSON.parse(snapshot) })) setSavedAt(at);
    }, 600);
    return () => clearTimeout(t);
  }, [snapshot, draftKey, done]);

  const discardDraft = () => {
    if (!window.confirm("임시저장된 내용을 지우고 처음부터 다시 쓸까?")) return;
    clearDraft(draftKey);
    onReset();
  };

  if (!user || !["editor", "admin"].includes(user.role)) {
    return <div className="max-w-md mx-auto px-5 py-20 text-center text-neutral-500">에디터 권한이 필요해.</div>;
  }

  // 수정 중인 밈 자신은 관련 밈 후보에서 뺌.
  const otherMemes = memes.filter((m) => m.id !== editing?.id);

  const toggleCategory = (c) => {
    setCategories((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const toggleRelated = (rid) => {
    setRelatedMemeIds((prev) => (prev.includes(rid) ? prev.filter((x) => x !== rid) : [...prev, rid]));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (categories.length === 0) return setError("카테고리를 하나 이상 선택해줘");
    if (!editing && !criteria.every(Boolean)) return setError("등재 기준 세 가지를 확인해줘. 애매하면 노션 '과거 밈 조사'에 먼저 올려두자");
    const trendNums = splitCsv(trend)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (trendNums.length === 1) return setError("관심도 추이는 비워두거나, 숫자를 2개 이상 콤마로 구분해서 입력해줘 (예: 40,52,61)");
    const period = periodEnd.trim() ? `${periodStart.trim()} ~ ${periodEnd.trim()}` : `${periodStart.trim()} ~ 진행중`;

    const fields = {
      name,
      categories,
      oneLiner,
      oneLineSummary,
      whatIsIt,
      whyPopular,
      howToUse,
      platforms: splitCsv(platforms),
      period,
      keywords: splitCsv(keywords),
      // 등록 시점은 화면에서 안 받음(창화 2026-12-12) — 새 밈은 오늘, 수정은 기존 값 그대로.
      registeredAt: editing?.registeredAt ?? new Date().toISOString(),
      buzz: Number(buzz),
      search: Number(search),
      usage: Number(usage),
      trend: trendNums,
      timeline: timeline.filter((t) => t.date && t.text),
      relatedVideos: relatedVideos.filter((v) => v.title && v.channel),
      relatedPeople: relatedPeople.filter((p) => p.name && p.reason && p.content),
      relatedMemeIds,
      grade: grade || null,
      popularized,
      firstRecord,
      peak,
      spreadPath: splitCsv(spreadPath),
      sourceLinks: sourceLinks.filter((l) => l.title || l.url),
      unverified: unverified
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    setSubmitting(true);
    try {
      if (editing) {
        await updateMeme(editing.id, fields);
        clearDraft(draftKey);
        await refreshMemes();
        setView({ name: "detail", id: editing.id });
        return;
      }
      const created = await createMeme({ id: id.trim(), submissionId: prefill?.submissionId, ...fields });
      clearDraft(draftKey);
      await refreshMemes();
      setDone(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-sm mx-auto px-5 py-20 text-center pop-in">
        <div className="w-14 h-14 rounded-full brand-gradient text-on-accent flex items-center justify-center mx-auto mb-5">
          <Sparkles size={22} />
        </div>
        <h1 className="font-serif-kr text-2xl mb-2">등록 완료</h1>
        <p className="text-sm text-neutral-500 mb-8">"{done.name}"이(가) 밈 사전에 새로 등록됐어.</p>
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setView({ name: "detail", id: done.id })} className="btn-primary">
            등록된 밈 보기
          </button>
          {prefill?.submissionId ? (
            <button onClick={() => setView({ name: "submissionQueue" })} className="btn-secondary">
              제보 큐로 돌아가기
            </button>
          ) : (
            // 같은 view로 다시 가면 App의 key가 안 바뀌어 폼이 리셋되지 않아서, 매번 다른 ts를 실어 강제로 새로 마운트시킴.
            <button onClick={() => setView({ name: "registerMeme", ts: Date.now() })} className="btn-secondary">
              하나 더 등록
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <p className="text-xs font-medium tracking-wider text-violet-600 mb-2">에디터</p>
      <h1 className="font-serif-kr text-3xl sm:text-4xl mb-2">{editing ? "밈 수정" : "밈 등록"}</h1>
      <p className="text-sm text-neutral-500 mb-8">
        {editing
          ? `"${editing.name}"의 내용을 고쳐서 저장해.`
          : prefill
            ? "승인된 제보를 실제 밈 콘텐츠로 검수해서 등록해."
            : "밈을 직접 등록해. 과거 밈이면 아래 \"기록과 근거\"까지 채워줘."}
      </p>

      {prefill?.sourceUrl && (
        <div className="surface-card p-4 mb-6 text-sm">
          <span className="text-neutral-400">제보자가 알려준 출처: </span>
          <a href={prefill.sourceUrl} target="_blank" rel="noreferrer" className="text-violet-600 hover:underline break-all">
            {prefill.sourceUrl}
          </a>
        </div>
      )}

      {saved && (
        <div className="rounded-xl bg-amber-50 ring-1 ring-amber-200 px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-amber-900">
            임시저장된 내용을 불러왔어 <span className="text-amber-700/80">({formatSavedAt(saved.savedAt)})</span>
          </span>
          <button type="button" onClick={discardDraft} className="text-xs font-medium text-amber-800 underline underline-offset-2 hover:text-amber-950">
            지우고 처음부터 쓰기
          </button>
        </div>
      )}

      <form onSubmit={submit} className="space-y-5">
        <Section title="기본 정보" desc="이름과 분류. 목록 카드와 상세 화면 맨 위에 나와.">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="이름">
              <input value={name} onChange={(e) => setName(e.target.value)} required className="input-field" />
            </Field>
            <Field label="고유 ID" hint={editing ? "링크가 깨지지 않게 바꿀 수 없어." : "영문 소문자. 주소(/meme/...)에 쓰여."}>
              <input
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="예: ddujjonkku"
                required
                disabled={!!editing}
                className="input-field disabled:text-neutral-400 disabled:cursor-not-allowed"
              />
            </Field>
          </div>
          <div>
            <span className="block text-xs font-medium text-neutral-600 mb-1.5">카테고리 (1개 이상)</span>
            <div className="flex flex-wrap gap-1.5">
              {categoryNames.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggleCategory(c)}
                  aria-pressed={categories.includes(c)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors ${
                    categories.includes(c)
                      ? "bg-accent text-on-accent ring-accent"
                      : "bg-white text-neutral-600 ring-neutral-200 hover:ring-neutral-400"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <Field label="한 줄 소개" hint="카드와 제목 아래에 나오는 짧은 설명.">
            <input value={oneLiner} onChange={(e) => setOneLiner(e.target.value)} required className="input-field" />
          </Field>
          <Field label="관련 키워드" hint="콤마로 구분. 태그처럼 쓰여서 밈 사전 필터와 검색에 걸려.">
            <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="예: 감정표현, 예능" required className="input-field" />
          </Field>
        </Section>

        <Section title="설명" desc="상세 화면 본문.">
          <Field label="한 줄 요약" hint="상세 화면 맨 위 강조 칸에 크게 나와.">
            <input value={oneLineSummary} onChange={(e) => setOneLineSummary(e.target.value)} required className="input-field" />
          </Field>
          <Field label="이게 뭐야?">
            <textarea value={whatIsIt} onChange={(e) => setWhatIsIt(e.target.value)} required rows={3} className="input-field resize-y" />
          </Field>
          <Field label="왜 유행했어?">
            <textarea value={whyPopular} onChange={(e) => setWhyPopular(e.target.value)} required rows={3} className="input-field resize-y" />
          </Field>
          <Field label="어떻게 사용해?">
            <textarea value={howToUse} onChange={(e) => setHowToUse(e.target.value)} required rows={3} className="input-field resize-y" />
          </Field>
        </Section>

        <Section title="유행 정보" desc="언제·어디서 유행했는지와 지표.">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-neutral-600 mb-1.5">유행 시기</span>
              <div className="flex items-center gap-2">
                <input value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} placeholder="2007.03" aria-label="유행 시작" required className="input-field" />
                <span className="text-neutral-400 shrink-0">~</span>
                <input value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} placeholder="2008.12" aria-label="유행 끝" className="input-field" />
              </div>
              <span className="block text-[11px] text-neutral-400 mt-1.5">아직 유행 중이면 뒤 칸은 비워둬. "진행중"으로 들어가.</span>
            </div>
            <Field label="주요 플랫폼" hint="콤마로 구분.">
              <input value={platforms} onChange={(e) => setPlatforms(e.target.value)} placeholder="예: 인스타그램, 틱톡" required className="input-field" />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="화제성">
              <input type="number" min="0" max="100" value={buzz} onChange={(e) => setBuzz(e.target.value)} className="input-field" />
            </Field>
            <Field label="검색량">
              <input type="number" min="0" max="100" value={search} onChange={(e) => setSearch(e.target.value)} className="input-field" />
            </Field>
            <Field label="사용 빈도">
              <input type="number" min="0" max="100" value={usage} onChange={(e) => setUsage(e.target.value)} className="input-field" />
            </Field>
          </div>
          <Field label="관심도 추이" optional hint="0~100 숫자를 콤마로 2개 이상. 상세 화면의 작은 그래프가 돼. 과거 밈처럼 숫자가 없으면 비워둬 — 그래프가 안 나와.">
            <input value={trend} onChange={(e) => setTrend(e.target.value)} placeholder="예: 40,52,61,70,78,82" className="input-field" />
          </Field>
        </Section>

        <Section title="유래 · 영상 · 인물" desc="있는 것만 추가해. 비워두면 상세 화면에서 그 구역은 안 보여." optional>
        <RowListField
          label="유래와 확산 과정"
          rows={timeline}
          setRows={setTimeline}
          fields={[
            { key: "date", placeholder: "시기(예: 2025.02)" },
            { key: "text", placeholder: "무슨 일이 있었는지" },
          ]}
          addLabel="타임라인 추가"
        />
        <RowListField
          label="관련 영상"
          rows={relatedVideos}
          setRows={setRelatedVideos}
          fields={[
            { key: "title", placeholder: "영상 제목" },
            { key: "channel", placeholder: "채널명" },
          ]}
          addLabel="영상 추가"
        />
        <RowListField
          label="관련 인물"
          rows={relatedPeople}
          setRows={setRelatedPeople}
          fields={[
            { key: "name", placeholder: "이름/활동명" },
            { key: "reason", placeholder: "관련된 이유" },
            { key: "content", placeholder: "출처(영상명 등)" },
          ]}
          addLabel="인물 추가"
        />

        </Section>

        {/* 아카이브 기록·근거 — "데이터 수집 방안" 양식. 전부 선택이라 지금 유행 중인 밈은 비워두고 등록해도 됨. */}
        <Section title="기록과 근거" desc="과거 밈을 검증된 아카이브로 만들 때 채워. 날짜는 2007 / 2007.03 / 2007.03.12 형식." optional>
          <div>
            <span className="block text-xs font-medium text-neutral-600 mb-1.5">등급</span>
            <SelectMenu
              variant="field"
              label="등급"
              options={[
                { key: "", label: "미분류", desc: "아직 판정 안 함" },
                ...Object.entries(GRADES).map(([k, g]) => ({ key: k, label: g.label, desc: g.desc })),
              ]}
              value={grade}
              onChange={setGrade}
            />
          </div>
          <div className="rounded-lg bg-violet-50/50 ring-1 ring-violet-200 p-4">
            <span className="block text-xs font-medium text-violet-700">대중화 시점 · 등재 연도 기준</span>
            <span className="block text-[11px] text-neutral-400 mt-0.5 mb-1.5">
              언론이 새 현상으로 다루기 시작한 때, 또는 기사 수가 전년보다 크게 늘어난 때. 역사 화면에서 이 날짜의 해·달에 들어가.
            </span>
            <div className="grid sm:grid-cols-[7rem_1fr] gap-1.5">
              <input value={popularized.date} onChange={(e) => setPopularized({ ...popularized, date: e.target.value })} placeholder="2007.05" className="input-field bg-white" />
              <input value={popularized.evidence} onChange={(e) => setPopularized({ ...popularized, evidence: e.target.value })} placeholder="근거 (예: 언론 첫 보도 / 기사 수 전년 대비 5배)" className="input-field bg-white" />
            </div>
            <input value={popularized.url} onChange={(e) => setPopularized({ ...popularized, url: e.target.value })} placeholder="근거 링크 (선택, https://...)" className="input-field bg-white mt-1.5" />
          </div>
          <div>
            <span className="block text-xs font-medium text-neutral-600 mb-1.5">가장 이른 확인 기록 (참고)</span>
            <div className="grid sm:grid-cols-[7rem_1fr] gap-1.5">
              <input value={firstRecord.date} onChange={(e) => setFirstRecord({ ...firstRecord, date: e.target.value })} placeholder="2007.03" className="input-field bg-white" />
              <input value={firstRecord.source} onChange={(e) => setFirstRecord({ ...firstRecord, source: e.target.value })} placeholder="출처 (예: 국립국어원 2007 신어 보고서)" className="input-field bg-white" />
            </div>
            <input value={firstRecord.url} onChange={(e) => setFirstRecord({ ...firstRecord, url: e.target.value })} placeholder="출처 링크 (선택, https://...)" className="input-field bg-white mt-1.5" />
          </div>
          <div>
            <span className="block text-xs font-medium text-neutral-600 mb-1.5">정점 시기 (참고)</span>
            <div className="grid sm:grid-cols-[7rem_1fr] gap-1.5">
              <input value={peak.date} onChange={(e) => setPeak({ ...peak, date: e.target.value })} placeholder="2007.08" className="input-field bg-white" />
              <input value={peak.evidence} onChange={(e) => setPeak({ ...peak, evidence: e.target.value })} placeholder="근거 (예: 연말 결산 기사 '올해의 유행어' 선정)" className="input-field bg-white" />
            </div>
            <input value={peak.url} onChange={(e) => setPeak({ ...peak, url: e.target.value })} placeholder="근거 링크 (선택, https://...)" className="input-field bg-white mt-1.5" />
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-neutral-600 mb-1.5">확산 경로 (콤마 구분, 순서대로)</span>
            <input value={spreadPath} onChange={(e) => setSpreadPath(e.target.value)} placeholder="예: 디시인사이드, 다음 카페, 방송" className="input-field bg-white" />
          </label>
          <RowListField
            label="원본 소재 링크 (재배포 대신 링크만)"
            rows={sourceLinks}
            setRows={setSourceLinks}
            fields={[
              { key: "title", placeholder: "제목 (예: 원본 영상)" },
              { key: "url", placeholder: "https://..." },
            ]}
            addLabel="링크 추가"
          />
          <label className="block">
            <span className="block text-xs font-medium text-neutral-600 mb-1.5">아직 확인하지 못한 것 (한 줄에 하나)</span>
            <textarea value={unverified} onChange={(e) => setUnverified(e.target.value)} placeholder={"예: 최초 발화자 미확인\n예: 2005년 이전 기록 못 찾음"} rows={2} className="input-field bg-white resize-none" />
          </label>
        </Section>

        {otherMemes.length > 0 && (
          <Section title="관련 밈" desc="같이 보면 좋은 밈을 골라. 상세 화면 아래에 카드로 나와." optional>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {otherMemes.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => toggleRelated(m.id)}
                  className={`pill ring-1 transition-colors ${
                    relatedMemeIds.includes(m.id)
                      ? "bg-violet-100 text-violet-700 ring-violet-300"
                      : "bg-white text-neutral-500 ring-neutral-200"
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </Section>
        )}

        {!editing && (
          <fieldset className="surface-card p-5 sm:p-6 ring-1 ring-violet-200/70">
            <legend className="sr-only">등재 기준 확인</legend>
            <h2 className="font-serif-kr text-base text-neutral-900 mb-1">등재 기준 확인</h2>
            <p className="text-xs text-neutral-400 mb-3">셋 다 해당돼야 등록해. 애매하면 노션 "과거 밈 조사"에 먼저 올려두고 같이 판단하자.</p>
            <div className="space-y-2">
              {CRITERIA.map(([title, hint], i) => (
                <label key={title} className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={criteria[i]}
                    onChange={() => setCriteria((prev) => prev.map((v, j) => (j === i ? !v : v)))}
                    className="mt-0.5 accent-violet-600"
                  />
                  <span className="text-sm text-neutral-700">
                    {title}
                    <span className="block text-xs text-neutral-400">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {error && <p className="text-xs text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
        <p className="text-xs text-neutral-400 text-center">
          {savedAt
            ? `이 브라우저에 자동으로 임시저장됨 · ${formatSavedAt(savedAt)}`
            : "쓰는 내용은 이 브라우저에 자동으로 임시저장돼. 창을 닫거나 인터넷이 끊겨도 다시 열면 이어서 쓸 수 있어."}
        </p>
        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {editing ? (submitting ? "저장 중..." : "수정 저장") : submitting ? "등록 중..." : "밈으로 등록하기"}
        </button>
      </form>
    </div>
  );
}
