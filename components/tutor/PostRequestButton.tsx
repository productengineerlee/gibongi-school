"use client";

import { useActionState } from "react";
import { requestPostDiagnosis } from "@/app/tutor/diagnosis-actions";

/** 부모 화면: 사후 진단(다시 재 보기) 요청. 누르면 아이 홈에 놀이 버튼이 뜬다 */
export function PostRequestButton({ id, label = "다시 재 보기 열기" }: { id: string; label?: string }) {
  const [state, formAction, pending] = useActionState(requestPostDiagnosis, { error: null });
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm("아이 홈에 '숫자 놀이 다시 하기'를 열까요? 처음 진단과 같은 방식(다른 숫자)으로 10문제쯤 풀어요. 진도는 바뀌지 않아요.")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="rounded-lg bg-[var(--prime)] px-4 py-2 text-sm font-semibold text-[var(--surface)] disabled:opacity-60">
        {pending ? "여는 중…" : label}
      </button>
      {state.error && <span className="break-keep text-sm text-[var(--redpen)]">{state.error}</span>}
    </form>
  );
}
