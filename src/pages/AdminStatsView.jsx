import { useEffect, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { getStatsSummary } from "../lib/api";
import { PillTabs } from "../components/PillTabs";
import { GRADES } from "../data/grades";

const RANGES = [
  { key: 7, label: "7일" },
  { key: 30, label: "30일" },
  { key: 90, label: "90일" },
];
const ROLE_LABEL = { user: "일반", editor: "에디터", admin: "관리자" };
const STATUS_LABEL = { pending: "대기", approved: "승인", rejected: "반려" };
// 막대는 한 가지 색만(한 차트 = 한 지표라 범례 불필요). violet-500, 흰 바탕 대비 검증 통과.
const BAR = "bg-violet-500";

const shortDate = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

function Kpi({ label, value, sub }) {
  return (
    <div className="surface-card p-4">
      <div className="text-xs text-neutral-400 mb-1">{label}</div>
      <div className="font-serif-kr text-2xl text-neutral-900 tabular-nums">{value.toLocaleString()}</div>
      {sub && <div className="text-[11px] text-neutral-400 mt-0.5">{sub}</div>}
    </div>
  );
}

// 날짜별 세로 막대(한 지표). 막대에 마우스를 올리면 날짜·값 툴팁, 0인 날은 바닥선만.
function DailyBars({ title, data, field, unit }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => d[field]));
  const total = data.reduce((a, d) => a + d[field], 0);
  return (
    <section className="surface-card p-5">
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="text-sm font-medium text-neutral-800">{title}</h3>
        <span className="text-xs text-neutral-400 tabular-nums">
          합계 {total.toLocaleString()}
          {unit}
        </span>
      </div>
      <div className="relative">
        <div className="absolute -top-1 left-0 text-[10px] text-neutral-300 tabular-nums">{max}</div>
        <div className="flex items-end gap-[2px] h-32 pt-3 border-b border-neutral-200" onMouseLeave={() => setHover(null)}>
          {data.map((d, i) => (
            <div key={d.date} className="relative flex-1 h-full flex items-end" onMouseEnter={() => setHover(i)}>
              <div
                className={`w-full rounded-t-[4px] ${BAR} transition-opacity ${hover !== null && hover !== i ? "opacity-40" : ""}`}
                style={{ height: `${(d[field] / max) * 100}%`, minHeight: d[field] > 0 ? 2 : 0 }}
              />
              {hover === i && (
                <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-lg bg-neutral-900 text-white text-[11px] px-2 py-1 pointer-events-none">
                  {d.date} · {d[field].toLocaleString()}
                  {unit}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-neutral-400 mt-1 tabular-nums">
          <span>{shortDate(data[0].date)}</span>
          <span>{shortDate(data.at(-1).date)}</span>
        </div>
      </div>
    </section>
  );
}

// 항목별 가로 막대 목록(순위·분포). 값은 막대 옆 텍스트로 직접 표시.
function HBarList({ title, rows, empty, onOpen }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="surface-card p-5">
      <h3 className="text-sm font-medium text-neutral-800 mb-4">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-neutral-400">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.key} className="text-xs">
              <div className="flex justify-between mb-1 gap-2">
                {onOpen && r.id ? (
                  <button onClick={() => onOpen(r.id)} className="text-neutral-700 hover:text-violet-600 truncate text-left">
                    {r.label}
                  </button>
                ) : (
                  <span className="text-neutral-700 truncate">{r.label}</span>
                )}
                <span className="text-neutral-500 tabular-nums shrink-0">{r.count.toLocaleString()}</span>
              </div>
              <div className="h-1.5 rounded-full bg-neutral-100">
                <div className={`h-full rounded-full ${BAR}`} style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// 관리자 전용 사이트 통계(2026-12-07). 데이터는 GET /stats/summary 한 번으로 받음.
// 방문 = 브라우저 세션당 1회, 밈 조회 = 세션당 밈마다 1회(개인 정보 없이 날짜별 숫자만 저장).
export function AdminStatsView({ user, setView }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [showTable, setShowTable] = useState(false);

  const isAdmin = user?.role === "admin";
  useEffect(() => {
    if (!isAdmin) return;
    getStatsSummary(days)
      .then((d) => {
        setData(d);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, [days, isAdmin]);

  if (!isAdmin) {
    return <div className="max-w-md mx-auto px-5 py-20 text-center text-neutral-500">관리자 권한이 필요해.</div>;
  }

  const openMeme = (id) => setView({ name: "detail", id });
  const periodVisits = data?.daily.reduce((a, d) => a + d.visits, 0) ?? 0;
  const periodViews = data?.daily.reduce((a, d) => a + d.memeViews, 0) ?? 0;
  // 기간 탭을 바꾼 직후 새 데이터가 오기 전까지는 라벨도 지금 보이는 숫자의 기간(data.days)을 따름.
  const shown = data?.days ?? days;
  const fill = (n) => (data.archive.total ? Math.round((n / data.archive.total) * 100) : 0);

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
        <div>
          <h1 className="font-serif-kr text-3xl mb-1 flex items-center gap-2">
            <BarChart3 size={22} className="text-violet-500" /> 사이트 통계
          </h1>
          <p className="text-sm text-neutral-400">방문은 브라우저 세션당 1번, 밈 조회는 세션당 밈마다 1번 세. 날짜는 한국 시간 기준.</p>
        </div>
        <PillTabs options={RANGES} value={days} onChange={setDays} />
      </div>

      {error && <p className="text-xs text-rose-600 bg-rose-50 rounded-lg px-3 py-2 mb-4">{error}</p>}
      {!data ? (
        !error && <p className="text-sm text-neutral-400">불러오는 중...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Kpi label="오늘 방문" value={data.today.visits} />
            <Kpi label={`${shown}일 방문`} value={periodVisits} />
            <Kpi label={`${shown}일 밈 조회`} value={periodViews} />
            <Kpi label="회원" value={data.totals.users} />
            <Kpi label="밈" value={data.totals.memes} sub={`인증 ${data.totals.verified}개`} />
            <Kpi label="스크랩" value={data.totals.scraps} />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <DailyBars title="일별 방문" data={data.daily} field="visits" unit="회" />
            <DailyBars title="일별 밈 조회" data={data.daily} field="memeViews" unit="회" />
            <DailyBars title="일별 가입" data={data.daily} field="signups" unit="명" />
            <DailyBars title="일별 밈 등록" data={data.daily} field="newMemes" unit="개" />
          </div>

          <div>
            <button onClick={() => setShowTable((v) => !v)} className="btn-ghost !px-2.5 !py-1.5 text-xs">
              <Table2 size={13} /> {showTable ? "표 닫기" : "날짜별 숫자 표로 보기"}
            </button>
            {showTable && (
              <div className="surface-card mt-2 overflow-x-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead className="text-neutral-400">
                    <tr className="border-b border-neutral-100">
                      {["날짜", "방문", "밈 조회", "가입", "밈 등록"].map((h) => (
                        <th key={h} className="text-left font-normal px-4 py-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.daily].reverse().map((d) => (
                      <tr key={d.date} className="border-b border-neutral-50 text-neutral-700">
                        <td className="px-4 py-1.5">{d.date}</td>
                        <td className="px-4 py-1.5">{d.visits}</td>
                        <td className="px-4 py-1.5">{d.memeViews}</td>
                        <td className="px-4 py-1.5">{d.signups}</td>
                        <td className="px-4 py-1.5">{d.newMemes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <HBarList
              title={`많이 본 밈 TOP 10 (${shown}일)`}
              rows={data.topViewed.map((r) => ({ key: r.id, id: r.id, label: r.name, count: r.count }))}
              empty="아직 조회 기록이 없어."
              onOpen={openMeme}
            />
            <HBarList
              title="스크랩 많은 밈 TOP 10"
              rows={data.topScrapped.map((r) => ({ key: r.id, id: r.id, label: r.name, count: r.count }))}
              empty="아직 스크랩이 없어."
              onOpen={openMeme}
            />
            <HBarList
              title="카테고리별 밈 수"
              rows={data.categories.map((c) => ({ key: c.name, label: c.name, count: c.count }))}
              empty="카테고리가 없어."
            />
            <HBarList
              title="등급별 밈 수"
              rows={[
                ...Object.entries(GRADES).map(([k, g]) => ({ key: k, label: g.label, count: data.grades[k] })),
                { key: "none", label: "미분류", count: data.grades.none },
              ]}
              empty=""
            />
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <section className="surface-card p-5">
              <h3 className="text-sm font-medium text-neutral-800 mb-1">아카이브 기록 채움률</h3>
              <p className="text-[11px] text-neutral-400 mb-4">전체 밈 {data.archive.total}개 중 칸이 채워진 비율</p>
              <ul className="space-y-2.5 text-xs">
                {[
                  ["최초 확인 기록", data.archive.firstRecord],
                  ["정점 시기", data.archive.peak],
                  ["확산 경로", data.archive.spreadPath],
                  ["원본 소재 링크", data.archive.sourceLinks],
                ].map(([label, n]) => (
                  <li key={label}>
                    <div className="flex justify-between mb-1">
                      <span className="text-neutral-700">{label}</span>
                      <span className="text-neutral-500 tabular-nums">
                        {n}개 · {fill(n)}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-neutral-100">
                      <div className={`h-full rounded-full ${BAR}`} style={{ width: `${fill(n)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="surface-card p-5">
              <h3 className="text-sm font-medium text-neutral-800 mb-4">회원 역할</h3>
              <ul className="space-y-2 text-sm">
                {Object.entries(ROLE_LABEL).map(([k, label]) => (
                  <li key={k} className="flex justify-between">
                    <span className="text-neutral-600">{label}</span>
                    <span className="text-neutral-900 tabular-nums">{data.usersByRole[k]}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="surface-card p-5">
              <h3 className="text-sm font-medium text-neutral-800 mb-4">제보</h3>
              <ul className="space-y-2 text-sm">
                {Object.entries(STATUS_LABEL).map(([k, label]) => (
                  <li key={k} className="flex justify-between">
                    <span className="text-neutral-600">{label}</span>
                    <span className="text-neutral-900 tabular-nums">{data.submissionsByStatus[k]}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
