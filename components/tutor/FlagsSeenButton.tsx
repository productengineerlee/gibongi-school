"use client";

import { useActionState } from "react";
import { markFlagsSeen } from "@/app/tutor/actions";

/** 걱정 이야기 '확인했어요' (그 아이의 아직 확인하지 않은 것 모두) */
export function FlagsSeenButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(markFlagsSeen, {
    error: null,
  });
  return (
    <form action={formAction} className="flex items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border-2 border-[var(--redpen)] px-4 py-1.5 text-sm font-semibold text-[var(--redpen)] hover:bg-[var(--redpen)] hover:text-white disabled:opacity-60"
      >
        {pending ? "저장 중…" : "확인했어요"}
      </button>
      {state.error && <span className="text-sm text-[var(--redpen)]">{state.error}</span>}
    </form>
  );
}
