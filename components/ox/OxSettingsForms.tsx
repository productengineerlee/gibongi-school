"use client";

import { useActionState } from "react";
import { setOxSensitive, type OxFormState } from "@/app/ox/actions";

const init: OxFormState = { error: null };

/** 부모 화면: 무서운 주제 문제 보이기 */
export function OxSensitiveForm({ on, titles }: { on: boolean; titles: string[] }) {
  const [state, action, pending] = useActionState(setOxSensitive, init);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
        <input type="checkbox" name="show_sensitive" defaultChecked={on} className="h-4 w-4 accent-[var(--prime)]" />
        귀신·죽음처럼 무서울 수 있는 문제도 내기
      </label>
      <ul className="list-disc pl-5 text-xs leading-relaxed text-[var(--ink-faint)]">
        {titles.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <button type="submit" disabled={pending} className="w-fit rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--ink)] disabled:opacity-60">
        저장
      </button>
      {state.error && <p className="text-sm font-semibold text-[var(--redpen)]">{state.error}</p>}
      {state.saved && <p className="text-sm font-semibold text-[var(--prime)]">저장했어요.</p>}
    </form>
  );
}
