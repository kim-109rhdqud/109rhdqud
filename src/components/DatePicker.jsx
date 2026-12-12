import { useEffect, useId, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { toISO } from "../lib/dates";

// 브라우저 기본 달력(<input type="date">) 대신 쓰는 달력(2026-12-12). 기본 달력은 브라우저마다 모양이 다르고
// 사이트 디자인과 따로 놀아서 직접 만듦. 값은 기본 입력과 같은 "YYYY-MM-DD" 문자열(빈 값은 "").
// - DatePicker: 날짜 하나(생년월일 등). 제목을 누르면 연·월을 바로 고를 수 있어서 먼 과거 날짜도 빨리 감.
// - DateRangePicker: 기간(트렌드 "직접 설정"). 시작 → 끝 순서로 두 번 누르고, 자주 쓰는 기간은 버튼 한 번.

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
const formatDot = (s) => (s ? s.replaceAll("-", ".") : "");
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const todayISO = () => toISO(new Date());

// 바깥을 누르거나 Esc를 누르면 닫힘.
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

// 달력 본체. selected: 고른 날짜(하나), range: [시작, 끝](기간), hoverEnd: 끝을 고르는 중 마우스가 올라간 날.
function Calendar({ initialMonth, selected, range, onPick, onHover, min, max, openTo = "days" }) {
  const [view, setView] = useState(() => {
    const d = parseISO(initialMonth) ?? new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  // "days" = 날짜 칸, "years" = 연도 목록(스크롤), "months" = 12달. 머리줄의 연도·월을 각각 눌러서 바로 바꿈.
  const [mode, setMode] = useState(openTo);
  const today = todayISO();
  const maxYear = parseISO(max)?.getFullYear() ?? new Date().getFullYear() + 10;
  const minYear = parseISO(min)?.getFullYear() ?? 1920;
  const yearListRef = useRef(null);
  useEffect(() => {
    if (mode !== "years") return;
    yearListRef.current?.querySelector("[data-on]")?.scrollIntoView({ block: "center" });
  }, [mode]);

  const shift = (n) =>
    setView((v) => {
      const d = new Date(v.y, v.m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const first = new Date(view.y, view.m, 1);
  const start = addDays(first, -first.getDay());
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const [r0, r1] = range ?? [];
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i);

  const headBtn = (on) =>
    `inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-sm font-medium transition-colors ${
      on ? "bg-violet-50 text-violet-700" : "text-neutral-900 hover:bg-neutral-100"
    }`;

  return (
    <div className="w-[17.5rem] p-3">
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={() => shift(-1)}
          aria-label="이전 달"
          className={`w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 ${mode !== "days" ? "invisible" : ""}`}
        >
          <ChevronLeft size={16} />
        </button>
        <div className="flex items-center">
          <button type="button" onClick={() => setMode(mode === "years" ? "days" : "years")} aria-expanded={mode === "years"} className={headBtn(mode === "years")}>
            {view.y}년 <ChevronDown size={14} className={`transition-transform ${mode === "years" ? "rotate-180" : ""}`} />
          </button>
          <button type="button" onClick={() => setMode(mode === "months" ? "days" : "months")} aria-expanded={mode === "months"} className={headBtn(mode === "months")}>
            {view.m + 1}월 <ChevronDown size={14} className={`transition-transform ${mode === "months" ? "rotate-180" : ""}`} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => shift(1)}
          aria-label="다음 달"
          className={`w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 ${mode !== "days" ? "invisible" : ""}`}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {mode === "years" && (
        <div ref={yearListRef} className="grid grid-cols-4 gap-1 h-64 overflow-y-auto overscroll-contain pr-1">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              data-on={y === view.y ? "" : undefined}
              onClick={() => {
                setView((v) => ({ ...v, y }));
                setMode("months");
              }}
              className={`h-10 rounded-lg text-sm transition-colors ${
                y === view.y ? "bg-accent text-on-accent font-medium" : "text-neutral-700 hover:bg-violet-50 hover:text-violet-700"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      )}

      {mode === "months" && (
        <div className="grid grid-cols-3 gap-1 h-64 content-center">
          {Array.from({ length: 12 }, (_, m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setView((v) => ({ ...v, m }));
                setMode("days");
              }}
              className={`h-12 rounded-lg text-sm transition-colors ${
                m === view.m ? "bg-accent text-on-accent font-medium" : "text-neutral-700 hover:bg-violet-50 hover:text-violet-700"
              }`}
            >
              {m + 1}월
            </button>
          ))}
        </div>
      )}

      {mode === "days" && (
        <>
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((w, i) => (
              <span key={w} className={`h-7 flex items-center justify-center text-[11px] font-medium ${i === 0 ? "text-rose-400" : i === 6 ? "text-blue-400" : "text-neutral-400"}`}>
                {w}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5" onMouseLeave={() => onHover?.(null)}>
            {cells.map((d) => {
              const iso = toISO(d);
              const inMonth = d.getMonth() === view.m;
              const disabled = (min && iso < min) || (max && iso > max);
              const isSel = iso === selected || iso === r0 || iso === r1;
              const inRange = r0 && r1 && iso > r0 && iso < r1;
              const edgeStart = r0 && r1 && r0 !== r1 && iso === r0;
              const edgeEnd = r0 && r1 && r0 !== r1 && iso === r1;
              return (
                <div
                  key={iso}
                  className={`relative h-9 flex items-center justify-center ${inRange ? "bg-violet-50" : ""} ${
                    edgeStart ? "bg-gradient-to-r from-transparent from-50% to-violet-50 to-50%" : ""
                  } ${edgeEnd ? "bg-gradient-to-r from-violet-50 from-50% to-transparent to-50%" : ""}`}
                >
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onPick(iso)}
                    onMouseEnter={() => onHover?.(iso)}
                    aria-label={`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`}
                    aria-pressed={isSel}
                    className={`relative w-9 h-9 rounded-full text-sm transition-colors disabled:opacity-25 disabled:pointer-events-none ${
                      isSel
                        ? "brand-gradient text-on-accent font-semibold shadow-[0_4px_12px_-4px_rgba(124,58,237,0.6)]"
                        : inRange
                          ? "text-violet-800 hover:bg-violet-100"
                          : inMonth
                            ? `hover:bg-neutral-100 ${d.getDay() === 0 ? "text-rose-500" : d.getDay() === 6 ? "text-blue-500" : "text-neutral-800"}`
                            : "text-neutral-300 hover:bg-neutral-50"
                    }`}
                  >
                    {d.getDate()}
                    {iso === today && !isSel && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-violet-500" />}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function Trigger({ id, open, onClick, children, empty, className = "" }) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-expanded={open}
      className={`input-field flex items-center gap-2 text-left ${open ? "!border-violet-400 !bg-white ring-4 ring-violet-500/10" : ""} ${className}`}
    >
      <CalendarDays size={15} className={empty ? "text-neutral-400 shrink-0" : "text-violet-500 shrink-0"} />
      <span className={`flex-1 truncate ${empty ? "text-neutral-400" : "text-neutral-900"}`}>{children}</span>
    </button>
  );
}

const panelClass =
  "absolute z-30 mt-2 left-0 rounded-2xl bg-white shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)] ring-1 ring-neutral-200/80";

// 달력이 화면 오른쪽 밖으로 나가면(좁은 화면의 오른쪽 칸 등) 오른쪽 끝에 맞춰 펼침.
function useAlign(ref) {
  const [alignRight, setAlignRight] = useState(false);
  const measure = () => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setAlignRight(r.left + 300 > window.innerWidth - 8);
  };
  return [alignRight ? "!left-auto right-0" : "", measure];
}

// openTo="years": 값이 비어 있으면 연도 목록부터 열림(생년월일처럼 먼 날짜). defaultMonth: 비어 있을 때 처음 보여줄 달.
export function DatePicker({ value, onChange, placeholder = "날짜 선택", min, max, id, openTo, defaultMonth }) {
  const { open, setOpen, ref } = usePopover();
  const [alignClass, measure] = useAlign(ref);
  const autoId = useId();
  return (
    <div ref={ref} className="relative">
      <Trigger
        id={id ?? autoId}
        open={open}
        onClick={() => {
          measure();
          setOpen((o) => !o);
        }}
        empty={!value}
      >
        {value ? formatDot(value) : placeholder}
      </Trigger>
      {open && (
        <div role="dialog" aria-label="날짜 고르기" className={`${panelClass} ${alignClass}`}>
          <Calendar
            initialMonth={value || defaultMonth || max}
            openTo={value ? "days" : openTo}
            selected={value}
            min={min}
            max={max}
            onPick={(iso) => {
              onChange(iso);
              setOpen(false);
            }}
          />
          <div className="flex items-center justify-between border-t border-neutral-100 px-3 py-2">
            <button type="button" onClick={() => onChange("")} className="text-xs text-neutral-400 hover:text-neutral-700">
              지우기
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-xs font-medium text-violet-600 hover:text-violet-800">
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const PRESETS = [
  ["최근 7일", 6],
  ["최근 30일", 29],
  ["최근 90일", 89],
];

export function DateRangePicker({ start, end, onChange, max }) {
  const { open, setOpen, ref } = usePopover();
  // 시작만 고른 상태에서 마우스를 올린 날까지 미리 칠해 보여줌.
  const [hover, setHover] = useState(null);
  const picking = start && !end;
  const preview = picking && hover ? (hover < start ? [hover, start] : [start, hover]) : [start, end];

  const pick = (iso) => {
    if (!start || end) return onChange(iso, "");
    if (iso < start) onChange(iso, start);
    else onChange(start, iso);
    setOpen(false);
  };

  const empty = !start;
  return (
    <div ref={ref} className="relative inline-block">
      <div className="flex items-center gap-1.5">
        <Trigger open={open} onClick={() => setOpen((o) => !o)} empty={empty} className="!w-auto min-w-[15rem] bg-white">
          {empty ? "기간을 골라줘" : `${formatDot(start)} ~ ${end ? formatDot(end) : "끝 날짜 선택"}`}
        </Trigger>
        {!empty && (
          <button type="button" onClick={() => onChange("", "")} aria-label="기간 지우기" className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700">
            <X size={15} />
          </button>
        )}
      </div>
      {open && (
        <div role="dialog" aria-label="기간 고르기" className={`${panelClass} sm:flex`}>
          <div className="flex sm:flex-col gap-1 p-2 border-b sm:border-b-0 sm:border-r border-neutral-100 overflow-x-auto">
            {PRESETS.map(([label, days]) => {
              const to = max ?? todayISO();
              const from = toISO(addDays(parseISO(to), -days));
              const on = start === from && end === to;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    onChange(from, to);
                    setOpen(false);
                  }}
                  className={`shrink-0 text-left text-xs rounded-lg px-3 py-2 whitespace-nowrap transition-colors ${
                    on ? "bg-violet-50 text-violet-700 font-medium" : "text-neutral-600 hover:bg-neutral-100"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div>
            <Calendar initialMonth={start || max} range={preview} max={max} onPick={pick} onHover={picking ? setHover : undefined} />
            <p className="border-t border-neutral-100 px-3 py-2 text-[11px] text-neutral-400">
              {picking ? "끝 날짜를 눌러줘." : "시작 날짜를 눌러줘."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
