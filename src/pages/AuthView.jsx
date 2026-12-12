import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { DatePicker } from "../components/DatePicker";
import { toISO } from "../lib/dates";
import { Field } from "../components/Field";
import { login, signup } from "../lib/api";

const SUCCESS_DELAY_MS = 700;

export function AuthView({ setView, onAuth }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [realName, setRealName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successUser, setSuccessUser] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    // 달력은 기본 입력이 아니라서 required가 안 걸림 — 직접 확인.
    if (mode === "signup" && !birthDate) return setError("생년월일을 골라줘");
    setSubmitting(true);
    try {
      const user =
        mode === "login"
          ? await login({ username, password })
          : await signup({ username, password, nickname, email, realName, birthDate, phone });
      // 로그인/가입 직후 바로 화면을 넘기지 않고, 짧게 성공했다는 걸 보여준 다음 이동함
      // — 아무 반응 없이 페이지가 툭 바뀌는 느낌을 없애려는 용도.
      setSuccessUser(user);
      setTimeout(() => {
        onAuth(user);
        setView({ name: "mypage" });
      }, SUCCESS_DELAY_MS);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  if (successUser) {
    return (
      <div className="max-w-sm mx-auto px-5 py-24 text-center">
        <div className="surface-card p-10">
          <span className="pop-in inline-flex w-14 h-14 rounded-full bg-emerald-50 text-emerald-500 items-center justify-center mb-4">
            <CheckCircle2 size={28} />
          </span>
          <p className="font-serif-kr text-lg text-neutral-900">
            {successUser.nickname}님, {mode === "login" ? "반가워요" : "환영해요"}!
          </p>
          <p className="text-sm text-neutral-400 mt-1">잠시만 기다려줘...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-5 py-12">
      <div className="text-center mb-8">
        <span className="inline-block w-10 h-10 rounded-2xl brand-gradient mb-3" />
        <h1 className="font-serif-kr text-2xl">{mode === "login" ? "다시 만나서 반가워" : "유행도감에 합류하기"}</h1>
        <p className="text-sm text-neutral-500 mt-1.5">
          {mode === "login" ? "스크랩과 제보를 이어서 할 수 있어." : "가입하면 밈을 스크랩하고 제보할 수 있어."}
        </p>
      </div>

      <div className="surface-card p-6 sm:p-7">
        <div className="flex gap-1 mb-6 bg-neutral-100 rounded-full p-1">
          {["login", "signup"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={`flex-1 text-sm py-2 rounded-full transition-all duration-150 ${
                mode === m ? "bg-white text-neutral-900 shadow-sm font-medium" : "text-neutral-400 hover:text-neutral-600"
              }`}
            >
              {m === "login" ? "로그인" : "회원가입"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Field label="아이디">
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required className="input-field" />
          </Field>
          <Field label="비밀번호" hint={mode === "signup" ? "8자 이상" : undefined}>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={8}
              className="input-field"
            />
          </Field>

          {mode === "signup" && (
            <>
              <Field label="닉네임" hint="사이트에서 보이는 이름이야.">
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} required className="input-field" />
          </Field>
              <Field label="이메일">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required className="input-field" />
          </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="실명">
            <input value={realName} onChange={(e) => setRealName(e.target.value)} required className="input-field" />
          </Field>
                {/* Field(label)로 감싸면 달력 안 빈 곳을 눌러도 버튼이 눌려 닫혀서 div로 따로 씀 */}
                <div>
                  <span className="block text-xs font-medium text-neutral-600 mb-1.5">생년월일</span>
                  <DatePicker value={birthDate} onChange={setBirthDate} placeholder="날짜 선택" max={toISO(new Date())} openTo="years" defaultMonth="2000-01-01" />
                </div>
              </div>
              <Field label="휴대전화번호">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="010-1234-5678" required className="input-field" />
          </Field>
            </>
          )}

          {error && <p className="text-xs text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
          <button type="submit" disabled={submitting} className="btn-primary w-full mt-2 py-2.5">
            {submitting ? "처리 중..." : mode === "login" ? "로그인" : "가입하기"}
          </button>
        </form>
      </div>
    </div>
  );
}
