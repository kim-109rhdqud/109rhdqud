import { useState } from "react";
import { Megaphone } from "lucide-react";
import { Field } from "../components/Field";
import { createSubmission } from "../lib/api";
import { useCategories } from "../lib/categoriesContext";
import { SelectMenu } from "../components/SelectMenu";

export function SubmitMemeView({ user, setView }) {
  const categoryNames = useCategories().map((c) => c.name);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categoryNames[0] ?? "");
  const [oneLiner, setOneLiner] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-5 py-20 text-center">
        <p className="text-neutral-600 mb-4">밈을 제보하려면 로그인이 필요해.</p>
        <button onClick={() => setView({ name: "auth" })} className="btn-primary">
          로그인하러 가기
        </button>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await createSubmission({ name, category, oneLiner, sourceUrl });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-sm mx-auto px-5 py-20 text-center pop-in">
        <div className="w-14 h-14 rounded-full brand-gradient text-on-accent flex items-center justify-center mx-auto mb-5">
          <Megaphone size={22} />
        </div>
        <h1 className="font-serif-kr text-2xl mb-2">제보 접수 완료</h1>
        <p className="text-sm text-neutral-500 mb-8">에디터가 검토한 뒤 등록 여부를 결정할 거야.</p>
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setView({ name: "mySubmissions" })} className="btn-primary">
            내 제보 목록 보기
          </button>
          <button
            onClick={() => {
              setName("");
              setCategory(categoryNames[0] ?? "");
              setOneLiner("");
              setSourceUrl("");
              setDone(false);
            }}
            className="btn-secondary"
          >
            또 제보하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-5 py-12">
      <p className="text-xs font-medium tracking-wider text-violet-600 mb-2">제보</p>
      <h1 className="font-serif-kr text-3xl mb-2">밈 제보하기</h1>
      <p className="text-sm text-neutral-500 mb-8">요즘 뜨는 밈·유행어·상품을 알려줘. 에디터가 검토 후 등록할게.</p>

      <div className="surface-card p-6 sm:p-7">
        <form onSubmit={submit} className="space-y-4">
          <Field label="밈 이름">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 킹받네" required className="input-field" />
          </Field>
          <Field label="카테고리" as="div">
            <SelectMenu
              variant="field"
              label="카테고리"
              options={categoryNames.map((c) => ({ key: c, label: c }))}
              value={category}
              onChange={setCategory}
            />
          </Field>
          <Field label="한 줄 설명" hint="무슨 뜻이고 어디서 쓰이는지 짧게 적어줘.">
            <textarea
              value={oneLiner}
              onChange={(e) => setOneLiner(e.target.value)}
              required
              rows={3}
              className="input-field resize-none"
            />
          </Field>
          <Field label="출처 링크" hint="원본 게시물·영상·기사처럼 확인할 수 있는 주소.">
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              type="url"
              placeholder="https://..."
              required
              className="input-field"
            />
          </Field>

          {error && <p className="text-xs text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
          <button type="submit" disabled={submitting} className="btn-primary w-full mt-2 py-2.5">
            {submitting ? "제출 중..." : "제보하기"}
          </button>
        </form>
      </div>
    </div>
  );
}
