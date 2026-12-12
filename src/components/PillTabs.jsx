import { useEffect, useRef } from "react";

const VARIANT_CLASS = {
  solid: {
    base: "text-sm px-3.5 py-1.5 rounded-full transition-all duration-150",
    active: "brand-gradient text-on-accent shadow-[0_2px_10px_-2px_rgba(124,58,237,0.5)]",
    inactive: "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900",
  },
  outline: {
    base: "text-xs px-3 py-1.5 rounded-full border transition-all duration-150",
    active: "border-violet-500 bg-violet-50 text-violet-700 font-medium",
    inactive: "border-neutral-200 text-neutral-600 hover:border-neutral-400",
  },
};

export function PillTabs({ options, value, onChange, variant = "solid", wrap = true, shrink = false }) {
  const style = VARIANT_CLASS[variant];
  const rowRef = useRef(null);
  const activeRef = useRef(null);
  // 가로 스크롤 줄(wrap=false)에서는 선택된 탭이 화면 밖에 있으면 안 보이니까 가운데로 당겨옴(예: 역사 화면 연도 탭).
  useEffect(() => {
    const row = rowRef.current;
    const el = activeRef.current;
    if (wrap || !row || !el) return;
    row.scrollLeft = el.offsetLeft - row.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2;
  }, [value, wrap]);
  return (
    <div ref={rowRef} className={`flex gap-1.5 ${wrap ? "flex-wrap" : "overflow-x-auto pb-2"}`}>
      {options.map((opt) => (
        <button
          key={opt.key}
          ref={value === opt.key ? activeRef : undefined}
          onClick={() => onChange(opt.key)}
          className={`${shrink ? "shrink-0 " : ""}${style.base} ${value === opt.key ? style.active : style.inactive}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
