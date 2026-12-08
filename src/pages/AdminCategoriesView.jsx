import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import { createCategory, deleteCategory, reorderCategories, updateCategory } from "../lib/api";
import { CATEGORY_COLORS } from "../data/categoryColors";

// 색 고르기: 팔레트 점들을 버튼으로. 라벨은 title로만(점이 작아서).
function ColorPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {Object.entries(CATEGORY_COLORS).map(([key, c]) => (
        <button
          key={key}
          type="button"
          title={c.label}
          onClick={() => onChange(key)}
          className={`w-6 h-6 rounded-full ${c.dot} transition-all ${
            value === key ? "ring-2 ring-offset-2 ring-neutral-900" : "opacity-60 hover:opacity-100"
          }`}
        />
      ))}
    </div>
  );
}

// 관리자 전용 카테고리 관리(2026-12-07). 목록·순서·이름·색·필터 표시를 여기서 바꾸고,
// 저장할 때마다 refreshCategories()로 앱 전체(필터·폼·태그 색)에 바로 반영함.
export function AdminCategoriesView({ user, categories, memes, refreshCategories }) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("violet");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [colorOpenId, setColorOpenId] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user?.role !== "admin") {
    return <div className="max-w-md mx-auto px-5 py-20 text-center text-neutral-500">관리자 권한이 필요해.</div>;
  }

  const usage = (name) => memes.filter((m) => m.categories.includes(name)).length;

  // 모든 변경을 같은 흐름으로: 서버 호출 → 성공하면 다시 받아오기, 실패하면 서버가 준 이유를 보여줌.
  const run = async (fn) => {
    setError("");
    setBusy(true);
    try {
      await fn();
      await refreshCategories();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (await run(() => createCategory({ name: newName, color: newColor }))) setNewName("");
  };

  const saveName = async (c) => {
    if (await run(() => updateCategory(c.id, { name: editName }))) setEditingId(null);
  };

  const move = (index, delta) => {
    const ids = categories.map((c) => c.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    run(() => reorderCategories(ids));
  };

  const remove = (c) => {
    if (!window.confirm(`"${c.name}" 카테고리를 삭제할까?`)) return;
    run(() => deleteCategory(c.id));
  };

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <h1 className="font-serif-kr text-3xl mb-1 flex items-center gap-2">
        <Tags size={22} className="text-violet-500" /> 카테고리 관리
      </h1>
      <p className="text-sm text-neutral-400 mb-8">
        밈 사전·트렌드 필터, 제보·등록 폼, 태그 색에 바로 반영돼. 이름을 바꾸면 그 카테고리를 쓰던 밈도 같이 바뀌어.
      </p>

      <form onSubmit={add} className="surface-card p-5 mb-6 space-y-3">
        <div className="text-sm font-medium text-neutral-800">새 카테고리</div>
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="예: 명대사"
            maxLength={20}
            className="input-field"
          />
          <button type="submit" disabled={busy || !newName.trim()} className="btn-primary shrink-0">
            <Plus size={15} /> 추가
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-400 shrink-0">태그 색</span>
          <ColorPicker value={newColor} onChange={setNewColor} />
        </div>
      </form>

      {error && <p className="text-xs text-rose-600 bg-rose-50 rounded-lg px-3 py-2 mb-4">{error}</p>}

      <div className="surface-card divide-y divide-neutral-100 overflow-hidden">
        {categories.length === 0 && <p className="p-5 text-sm text-neutral-400">카테고리가 없어. 위에서 추가해줘.</p>}
        {categories.map((c, i) => {
          const count = usage(c.name);
          const color = CATEGORY_COLORS[c.color] ?? CATEGORY_COLORS.neutral;
          return (
            <div key={c.id} className="p-4 sm:px-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex flex-col">
                  <button
                    type="button"
                    disabled={busy || i === 0}
                    onClick={() => move(i, -1)}
                    title="위로"
                    className="text-neutral-400 hover:text-neutral-900 disabled:opacity-20"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={busy || i === categories.length - 1}
                    onClick={() => move(i, 1)}
                    title="아래로"
                    className="text-neutral-400 hover:text-neutral-900 disabled:opacity-20"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>

                {editingId === c.id ? (
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={20}
                      autoFocus
                      className="input-field !py-1.5"
                    />
                    <button type="button" disabled={busy} onClick={() => saveName(c)} title="저장" className="btn-ghost !p-2">
                      <Check size={15} />
                    </button>
                    <button type="button" onClick={() => setEditingId(null)} title="취소" className="btn-ghost !p-2">
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => setColorOpenId(colorOpenId === c.id ? null : c.id)}
                      aria-expanded={colorOpenId === c.id}
                      title={`색 바꾸기 (지금: ${color.label})`}
                      className={`w-5 h-5 rounded-full shrink-0 ${color.dot} ring-2 ring-offset-2 transition-all ${
                        colorOpenId === c.id ? "ring-neutral-900" : "ring-transparent hover:ring-neutral-300"
                      }`}
                    />
                    <span className={`pill ${color.tag}`}>{c.name}</span>
                    <span className="text-xs text-neutral-400 whitespace-nowrap">밈 {count}개</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(c.id);
                        setEditName(c.name);
                      }}
                      title="이름 바꾸기"
                      className="text-neutral-300 hover:text-neutral-700"
                    >
                      <Pencil size={13} />
                    </button>
                  </div>
                )}

                <label className="flex items-center gap-1.5 text-xs text-neutral-500 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.inFilter}
                    disabled={busy}
                    onChange={(e) => run(() => updateCategory(c.id, { inFilter: e.target.checked }))}
                  />
                  필터에 표시
                </label>
                <button
                  type="button"
                  disabled={busy || count > 0}
                  onClick={() => remove(c)}
                  title={count > 0 ? "이 카테고리를 쓰는 밈이 있어서 지울 수 없어" : "삭제"}
                  className="text-neutral-300 hover:text-rose-500 disabled:opacity-30 disabled:hover:text-neutral-300 shrink-0"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              {colorOpenId === c.id && (
                <div className="pl-7 flex items-center gap-3">
                  <span className="text-xs text-neutral-400 shrink-0">색 고르기</span>
                  <ColorPicker
                    value={c.color}
                    onChange={(key) => {
                      setColorOpenId(null);
                      if (key !== c.color) run(() => updateCategory(c.id, { color: key }));
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-neutral-400 mt-3">
        * 색 동그라미를 누르면 태그 색을 바꿀 수 있어. 쓰는 밈이 있는 카테고리는 지울 수 없어. "필터에 표시"를 끄면 밈 사전·트렌드 상단 필터에서만 빠지고 태그로는 계속 보여.
      </p>
    </div>
  );
}
