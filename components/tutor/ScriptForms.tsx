"use client";

import { useActionState } from "react";
import { approveScript, createScript, regenerateScriptSection, type ScriptFormState } from "@/app/tutor/script-actions";
import { SECTIONS, type ScriptStatus } from "@/lib/tutor/script";

const INIT: ScriptFormState = { error: null };
const field = "w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]";
const button = "w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)] disabled:opacity-50";

function Waiting() {
  return <p className="text-sm text-[var(--ink-soft)]">자룡이 대본을 쓰는 중이에요… 1~3분쯤 걸려요. 이 화면을 닫지 말아 주세요.</p>;
}

function Result({ state }: { state: ScriptFormState }) {
  if (state.error) return <p className="text-sm text-[var(--redpen)]">{state.error}</p>;
  if (state.done) return <p className="text-sm text-[var(--composite)]">{state.done}</p>;
  return null;
}

export function CreateScriptForm({ objectiveId, disabled, again = false }: { objectiveId: string; disabled: boolean; again?: boolean }) {
  const [state, action, pending] = useActionState(createScript, INIT);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (again && !window.confirm("대본 전체를 새로 만들까요? 지금 버전은 그대로 남고 새 버전이 생겨요. (비용 약 350원, 1~2분)")) e.preventDefault();
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="objectiveId" value={objectiveId} />
      <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-soft)]">
        요청 메모 (선택)
        <textarea name="note" maxLength={300} rows={2} className={field} placeholder="예: 이야기 소재는 놀이터로, 말은 더 짧게" />
      </label>
      <button type="submit" disabled={disabled || pending} className={button}>
        {pending ? "만드는 중…" : again ? "새로 만들기" : "대본 만들기"}
      </button>
      {disabled && <p className="text-xs text-[var(--ink-faint)]">API 키가 있는 곳(로컬)에서만 만들 수 있어요.</p>}
      {pending && <Waiting />}
      <Result state={state} />
    </form>
  );
}

export function RegenerateForm({ scriptId, disabled }: { scriptId: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(regenerateScriptSection, INIT);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="scriptId" value={scriptId} />
      <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-soft)]">
        다시 만들 부분
        <select name="section" className={field} defaultValue="story">
          {SECTIONS.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-soft)]">
        요청 메모 (선택)
        <textarea name="note" maxLength={300} rows={2} className={field} placeholder="예: 이야기를 더 짧게, 간식 대신 장난감으로" />
      </label>
      <button type="submit" disabled={disabled || pending} className={button}>
        {pending ? "만드는 중…" : "이 부분 다시 만들기"}
      </button>
      {disabled && <p className="text-xs text-[var(--ink-faint)]">API 키가 있는 곳(로컬)에서만 할 수 있어요. 글을 직접 고치는 것은 어디서나 돼요.</p>}
      {pending && <Waiting />}
      <Result state={state} />
    </form>
  );
}

export function ApproveForm({ scriptId, status, errors }: { scriptId: string; status: ScriptStatus; errors: number }) {
  const [state, action, pending] = useActionState(approveScript, INIT);
  if (status === "approved")
    return <p className="text-sm font-semibold text-[var(--composite)]">✓ 이 버전이 수업에 쓰이고 있어요.</p>;
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("이 버전을 승인할까요? 앞으로 자룡이 수업에서 이 대본을 써요.")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="scriptId" value={scriptId} />
      <button type="submit" disabled={pending || errors > 0} className={button}>
        {pending ? "승인하는 중…" : "이 버전 승인"}
      </button>
      {errors > 0 && <span className="text-sm text-[var(--redpen)]">고쳐야 할 곳 {errors}개를 먼저 고쳐 주세요.</span>}
      <Result state={state} />
    </form>
  );
}
