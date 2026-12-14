// 입력 칸 공용 틀(2026-12-08): 칸 위에 항상 이름표를 보여줌 — placeholder만 있으면 글자를 치는 순간 무슨 칸인지 사라져서.
// optional이면 오른쪽에 "선택", hint는 칸 아래 작은 설명.
// 안에 팝업(달력·SelectMenu)이 들어가면 as="div" — <label> 안이면 팝업 빈 곳 클릭이 버튼 클릭으로 바뀌어 닫힘.
export function Field({ label, hint, optional, children, className = "", as: Tag = "label" }) {
  return (
    <Tag className={`block ${className}`}>
      <span className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="text-xs font-medium text-neutral-600">{label}</span>
        {optional && <span className="text-[11px] text-neutral-400">선택</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-neutral-400 mt-1.5 leading-relaxed">{hint}</span>}
    </Tag>
  );
}
