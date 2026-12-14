import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { getUsers, updateUserRole } from "../lib/api";
import { SelectMenu } from "../components/SelectMenu";

const ROLE_LABEL = { user: "일반", editor: "에디터", admin: "관리자" };
const ROLE_OPTIONS = [
  { key: "user", label: ROLE_LABEL.user, desc: "보기·스크랩·제보" },
  { key: "editor", label: ROLE_LABEL.editor, desc: "+ 밈 등록·수정, 제보 승인, 인증마크" },
  { key: "admin", label: ROLE_LABEL.admin, desc: "+ 밈 삭제, 사용자·카테고리 관리, 통계" },
];

export function AdminUsersView({ user }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, []);

  if (user?.role !== "admin") {
    return <div className="max-w-md mx-auto px-5 py-20 text-center text-neutral-500">관리자 권한이 필요해.</div>;
  }

  const changeRole = (id, role) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
    updateUserRole(id, role).catch(() => {
      getUsers().then(setUsers);
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <h1 className="font-serif-kr text-3xl mb-1 flex items-center gap-2">
        <ShieldCheck size={22} className="text-violet-500" /> 사용자 관리
      </h1>
      <p className="text-sm text-neutral-400 mb-8">역할을 바꾸면 즉시 적용돼(제보 승인/인증마크 갱신 권한).</p>

      {loading ? (
        <p className="text-sm text-neutral-400">불러오는 중...</p>
      ) : (
        <div className="surface-card divide-y divide-neutral-100">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-4 py-4 px-5">
              <div className="min-w-0">
                <div className="text-neutral-900 font-medium truncate">
                  {u.nickname} <span className="text-xs text-neutral-400">@{u.username}</span>
                </div>
                <div className="text-xs text-neutral-400 truncate">{u.email}</div>
              </div>
              <div className="shrink-0">
                <SelectMenu
                  label={`${u.nickname} 역할`}
                  options={ROLE_OPTIONS}
                  value={u.role}
                  onChange={(v) => changeRole(u.id, v)}
                  disabled={u.id === user.id}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
