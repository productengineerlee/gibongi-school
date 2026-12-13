"use client";

import { useActionState } from "react";
import { deleteChild } from "@/app/tutor/actions";

export function DeleteChildButton({ id, nickname }: { id: string; nickname: string }) {
  const [state, formAction, pending] = useActionState(deleteChild, { error: null });
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(`'${nickname}' 프로필을 지울까요? 이 아이의 기록도 모두 지워지고 되돌릴 수 없어요.`)) e.preventDefault();
      }}
      className="flex items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="text-sm text-[var(--redpen)] underline-offset-2 hover:underline disabled:opacity-60">
        {pending ? "지우는 중…" : "프로필 지우기"}
      </button>
      {state.error && <span className="text-sm text-[var(--redpen)]">{state.error}</span>}
    </form>
  );
}
