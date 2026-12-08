import { useState } from "react";
import { updateMe } from "../lib/api";
import { Field } from "../components/Field";

export function EditProfileView({ user, onUpdate, setView }) {
  const [nickname, setNickname] = useState(user?.nickname ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [realName, setRealName] = useState(user?.realName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-5 py-20 text-center">
        <p className="text-neutral-600 mb-4">로그인이 필요해.</p>
        <button onClick={() => setView({ name: "auth" })} className="btn-primary">
          로그인하러 가기
        </button>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setDone(false);
    setSubmitting(true);
    try {
      const updated = await updateMe({ nickname, email, realName, phone });
      onUpdate(updated);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-12">
      <p className="text-xs font-medium tracking-wider text-violet-600 mb-2">마이페이지</p>
      <h1 className="font-serif-kr text-3xl mb-8">내 정보 수정</h1>

      <div className="surface-card p-6 sm:p-7">
        <form onSubmit={submit} className="space-y-4">
          <Field label="닉네임" hint="사이트에서 보이는 이름이야.">
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} required className="input-field" />
          </Field>
          <Field label="이메일">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="input-field" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="실명">
            <input value={realName} onChange={(e) => setRealName(e.target.value)} required className="input-field" />
          </Field>
            <Field label="휴대전화번호">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" required className="input-field" />
          </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-neutral-100">
            <Field label="아이디" hint="바꿀 수 없어.">
              <input value={user.username} disabled className="input-field bg-neutral-100 text-neutral-400 cursor-not-allowed" />
            </Field>
            <Field label="생년월일" hint="바꿀 수 없어.">
              <input
                value={user.birthDate?.slice(0, 10) ?? ""}
                disabled
                className="input-field bg-neutral-100 text-neutral-400 cursor-not-allowed"
              />
            </Field>
          </div>

          {error && <p className="text-xs text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
          {done && <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">저장됐어.</p>}
          <button type="submit" disabled={submitting} className="btn-primary w-full mt-2 py-2.5">
            {submitting ? "저장 중..." : "저장하기"}
          </button>
        </form>
      </div>
    </div>
  );
}
