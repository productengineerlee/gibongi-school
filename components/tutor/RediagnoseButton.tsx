"use client";

import { useActionState } from "react";
import { requestRediagnosis } from "@/app/tutor/diagnosis-actions";

export function RediagnoseButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(requestRediagnosis, { error: null });
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm("진단을 다시 할 수 있게 할까요? 이전 보고서는 그대로 남아요.")) e.preventDefault();
      }}
      className="flex items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="text-sm text-[var(--composite)] underline-offset-2 hover:underline disabled:opacity-60">
        {pending ? "여는 중…" : "진단 다시 하기"}
      </button>
      {state.error && <span className="text-sm text-[var(--redpen)]">{state.error}</span>}
    </form>
  );
}
