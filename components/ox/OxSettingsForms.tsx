"use client";

import { useActionState } from "react";
import { setOxPin, setOxSensitive, type OxFormState } from "@/app/ox/actions";

const init: OxFormState = { error: null };

/** 부모 화면: 쿠폰 PIN 정하기 */
export function OxPinForm({ hasPin }: { hasPin: boolean }) {
  const [state, action, pending] = useActionState(setOxPin, init);
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-sm text-[var(--ink-soft)]">
        아이가 쿠폰을 쓸 때 이 PIN을 넣어야 점수가 깎여요. {hasPin ? "지금 PIN이 정해져 있어요. 새로 적으면 바뀌어요." : "아직 PIN이 없어요."}
      </p>
      <div className="flex flex-wrap gap-2">
        <input name="pin" type="password" inputMode="numeric" pattern="\d{4}" maxLength={4} required placeholder="숫자 4자리" autoComplete="off" className="w-32 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-sm" />
        <input name="pin2" type="password" inputMode="numeric" pattern="\d{4}" maxLength={4} required placeholder="한 번 더" autoComplete="off" className="w-32 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-sm" />
        <button type="submit" disabled={pending} className="rounded-lg bg-[var(--prime)] px-4 py-2 text-sm font-semibold text-[var(--surface)] disabled:opacity-60">
          {hasPin ? "PIN 바꾸기" : "PIN 정하기"}
        </button>
      </div>
      {state.error && <p className="text-sm font-semibold text-[var(--redpen)]">{state.error}</p>}
      {state.saved && <p className="text-sm font-semibold text-[var(--prime)]">PIN을 저장했어요.</p>}
    </form>
  );
}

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
