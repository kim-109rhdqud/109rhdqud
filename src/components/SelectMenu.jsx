import { Check, ChevronDown } from "lucide-react";
import { usePopover } from "../lib/usePopover";

// 브라우저 기본 <select> 대신 쓰는 작은 선택 메뉴(정렬 등).
// options: [{ key, label, desc? }], value: 고른 key. icon: 버튼 앞 아이콘(선택). align: 메뉴를 버튼 오른쪽/왼쪽에 맞춤.
export function SelectMenu({ options, value, onChange, icon: Icon, label, align = "right" }) {
  const { open, setOpen, ref } = usePopover();
  const current = options.find((o) => o.key === value) ?? options[0];

  const onKeyDown = (e) => {
    if (!open) return;
    const i = options.findIndex((o) => o.key === value);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = options[(i + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length];
      onChange(next.key);
    } else if (e.key === "Enter") {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div ref={ref} className="relative" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm ring-1 transition-colors ${
          open ? "ring-violet-300 bg-violet-50 text-violet-700" : "ring-neutral-200 bg-white text-neutral-700 hover:ring-neutral-300"
        }`}
      >
        {Icon && <Icon size={14} className={open ? "text-violet-500" : "text-neutral-400"} />}
        <span className="font-medium">{current.label}</span>
        <ChevronDown size={14} className={`text-neutral-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute z-30 mt-2 ${align === "right" ? "right-0" : "left-0"} w-56 rounded-2xl bg-white p-1.5 ring-1 ring-neutral-200/80 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)]`}
        >
          {options.map((o) => {
            const on = o.key === value;
            return (
              <li key={o.key}>
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => {
                    onChange(o.key);
                    setOpen(false);
                  }}
                  className={`w-full flex items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                    on ? "bg-violet-50" : "hover:bg-neutral-50"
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
