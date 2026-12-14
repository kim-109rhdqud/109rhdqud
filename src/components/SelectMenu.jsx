import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { usePopover } from "../lib/usePopover";

// 브라우저 기본 <select> 대신 쓰는 작은 선택 메뉴(정렬 등).
// options: [{ key, label, desc? }], value: 고른 key. icon: 버튼 앞 아이콘(선택). align: 메뉴를 버튼 오른쪽/왼쪽에 맞춤.
// variant="field": 입력 폼용 — 칸 전체 폭, .input-field와 같은 모양, 메뉴도 칸 폭. "compact"(기본): 정렬 버튼처럼 작게.
// <label>(=Field 기본값) 안에 넣지 말 것 — Field as="div"로 감쌀 것.
export function SelectMenu({ options, value, onChange, icon: Icon, label, align = "right", variant = "compact", disabled = false }) {
  const { open: isOpen, setOpen, ref } = usePopover();
  const open = isOpen && !disabled;
  const field = variant === "field";
  const current = options.find((o) => o.key === value) ?? options[0];

  // 키보드: ↑↓는 강조만 옮기고 Enter로 고름(역할 변경처럼 바로 저장되는 곳에서 화살표만으로 바뀌면 안 돼서).
  const [active, setActive] = useState(-1);
  const pick = (key) => {
    if (key !== value) onChange(key);
    setOpen(false);
  };
  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const from = active >= 0 ? active : options.findIndex((o) => o.key === value);
      setActive((from + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(options[active].key);
    }
  };

  return (
    <div ref={ref} className={`relative ${field ? "w-full" : ""}`} onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        disabled={disabled}
        onClick={() => {
          setActive(-1);
          setOpen((o) => !o);
        }}
        className={
          field
            ? `w-full flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm text-left outline-none focus-visible:border-violet-400 focus-visible:ring-4 focus-visible:ring-violet-500/10 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
                open ? "border-violet-400 bg-white ring-4 ring-violet-500/10" : "border-neutral-200 bg-neutral-50 hover:border-neutral-300"
              }`
            : `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm ring-1 outline-none focus-visible:ring-2 focus-visible:ring-violet-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                open ? "ring-violet-300 bg-violet-50 text-violet-700" : "ring-neutral-200 bg-white text-neutral-700 hover:ring-neutral-300"
              }`
        }
      >
        {Icon && <Icon size={14} className={open ? "text-violet-500" : "text-neutral-400"} />}
        <span className={field ? "flex-1 min-w-0 truncate text-neutral-900" : "font-medium"}>{current.label}</span>
        <ChevronDown size={14} className={`text-neutral-400 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute z-30 mt-2 ${
            field ? "left-0 right-0 max-h-80 overflow-y-auto" : `${align === "right" ? "right-0" : "left-0"} w-56`
          } rounded-2xl bg-white p-1.5 ring-1 ring-neutral-200/80 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)]`}
        >
          {options.map((o, i) => {
            const on = o.key === value;
            return (
              <li key={o.key}>
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => pick(o.key)}
                  onMouseEnter={() => setActive(i)}
                  className={`w-full flex items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                    on ? "bg-violet-50" : i === active ? "bg-neutral-100" : "hover:bg-neutral-50"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${on ? "font-semibold text-violet-700" : "text-neutral-800"}`}>{o.label}</span>
                    {o.desc && <span className="block text-xs text-neutral-400 mt-0.5">{o.desc}</span>}
                  </span>
                  {on && <Check size={15} className="text-violet-600 mt-0.5 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
