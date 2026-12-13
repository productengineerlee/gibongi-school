"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/tutor/actions";
import { DAILY_MINUTES, DEFAULT_CHILD, GRADES, MAX_STAGES, NICKNAME_MAX, VOICE_MODES, type Child } from "@/lib/tutor/children";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

const label = "text-sm font-semibold text-[var(--ink)]";
const hint = "text-xs leading-relaxed text-[var(--ink-faint)]";

function Choice({ name, value, checked, children }: { name: string; value: string | number; checked: boolean; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-sm text-[var(--ink)] has-[:checked]:border-[var(--prime)] has-[:checked]:bg-[var(--surface)]">
      <input type="radio" name={name} value={value} defaultChecked={checked} className="accent-[var(--prime)]" />
      {children}
    </label>
  );
}

/**
 * 아이 프로필 만들기·고치기 폼. child가 있으면 고치기.
 * 실명 대신 별명만 받는다 (개인정보 원칙).
 */
export function ChildForm({ action, child, submitLabel }: { action: Action; child?: Child; submitLabel: string }) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const v = child ?? { ...DEFAULT_CHILD, id: "" };

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {child && <input type="hidden" name="id" value={child.id} />}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`nickname-${v.id}`} className={label}>
          별명
        </label>
        <input
          id={`nickname-${v.id}`}
          name="nickname"
          required
          maxLength={NICKNAME_MAX}
          defaultValue={v.nickname}
          placeholder="예: 꼬마곰"
          className="max-w-[260px] rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--prime)]"
        />
        <p className={hint}>자룡이가 아이를 부를 이름이에요. 실명이 아니어도 괜찮아요. 이름·학교·주소는 저장하지 않아요.</p>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className={label}>학년</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {GRADES.map((g) => (
            <Choice key={g.value} name="grade" value={g.value} checked={v.grade === g.value}>
              {g.label}
            </Choice>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className={label}>말·글 방식</legend>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          {VOICE_MODES.map((m) => (
            <Choice key={m.value} name="voice_mode" value={m.value} checked={v.voice_mode === m.value}>
              <span className="flex flex-col">
                <span>{m.label}</span>
                <span className={hint}>{m.hint}</span>
              </span>
            </Choice>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className={label}>하루 수업 시간</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {DAILY_MINUTES.map((m) => (
            <Choice key={m} name="daily_minutes" value={m} checked={v.daily_minutes === m}>
              {m}분
            </Choice>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className={label}>선행 범위</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {MAX_STAGES.map((s) => (
            <Choice key={s.value} name="max_stage" value={s.value} checked={v.max_stage === s.value}>
              {s.label}
            </Choice>
          ))}
        </div>
        <p className={hint}>잘하는 아이도 먼저 심화(생각 넓히기)로 가고, 다음 진도는 여기까지만 나가요.</p>
      </fieldset>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--prime)] px-5 py-2.5 text-sm font-semibold text-[var(--surface)] disabled:opacity-60"
        >
          {pending ? "저장하는 중…" : submitLabel}
        </button>
        {state.saved && !pending && <span className="text-sm text-[var(--composite)]">저장했어요.</span>}
        {state.error && <span className="text-sm text-[var(--redpen)]">{state.error}</span>}
      </div>
    </form>
  );
}
