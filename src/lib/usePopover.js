import { useEffect, useRef, useState } from "react";

// 팝업(달력·정렬 메뉴 등) 열림 상태. 바깥을 누르거나 Esc를 누르면 닫힘.
// ref는 버튼과 팝업을 함께 감싼 요소에 붙일 것.
export function usePopover() {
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
