"use client";

import { useActionState, useState } from "react";
import { setOxPin, setOxSensitive, type OxFormState } from "@/app/ox/actions";

const init: OxFormState = { error: null };

const FIELD = "rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-sm text-[var(--ink)]";

function PinField({ name, label }: { name: string; label: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--ink)]">
      {label}
      <input name={name} type="password" inputMode="numeric" pattern="\d{4}" maxLength={4} required placeholder="숫자 4자리" autoComplete="off" className={`w-32 ${FIELD}`} />
    </label>
  );
}

/** 부모 화면: 쿠폰 PIN 정하기. 처음에는 계정 비밀번호, 바꿀 때는 지금 PIN(잊었으면 계정 비밀번호)을 함께 받는다. */
export function OxPinForm({ hasPin }: { hasPin: boolean }) {
  const [state, action, pending] = useActionState(setOxPin, init);
  const [forgot, setForgot] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="break-keep text-sm text-[var(--ink-soft)]">
        아이가 쿠폰을 쓸 때 이 PIN을 넣어야 점수가 깎여요. {hasPin ? "바꾸려면 지금 PIN을 먼저 넣어 주세요." : "아직 PIN이 없어요. 아이가 정하지 못하게, 계정 비밀번호를 함께 넣어 주세요."}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        {hasPin && !forgot ? (
          <PinField key="current" name="current" label="지금 PIN" />
        ) : (
          <label key="password" className="flex flex-col gap-1 text-sm font-semibold text-[var(--ink)]">
            계정 비밀번호
            {/* 저장된 비밀번호가 저절로 채워지지 않게 한다 */}
            <input name="password" type="password" required placeholder="로그인할 때 쓰는 비밀번호" autoComplete="new-password" className={`w-56 ${FIELD}`} />
          </label>
        )}
        <PinField name="pin" label={hasPin ? "새 PIN" : "PIN"} />
        <PinField name="pin2" label="한 번 더" />
        <button type="submit" disabled={pending} className="rounded-lg bg-[var(--prime)] px-4 py-2 text-sm font-semibold text-[var(--surface)] disabled:opacity-60">
          {hasPin ? "PIN 바꾸기" : "PIN 정하기"}
        </button>
      </div>
      {hasPin && (
        <button type="button" onClick={() => setForgot(!forgot)} className="w-fit text-sm font-semibold text-[var(--composite)] hover:underline">
          {forgot ? "지금 PIN으로 바꾸기" : "PIN을 잊었어요"}
        </button>
      )}
      {state.error && <p role="alert" className="text-sm font-semibold text-[var(--redpen)]">{state.error}</p>}
      {state.saved && <p role="status" className="text-sm font-semibold text-[var(--prime)]">PIN을 저장했어요.</p>}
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
