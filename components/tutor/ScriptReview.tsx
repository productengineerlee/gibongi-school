"use client";

import { useActionState, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { saveScriptEdits, type ScriptFormState } from "@/app/tutor/script-actions";
import { Scene } from "@/components/tutor/Scene";
import { canSpeak, speak, stopSpeaking } from "@/lib/hanja/speech";
import { tutorSpeech } from "@/lib/math/say";
import type { Scene as SceneData } from "@/lib/tutor/diagnosis";
import { sceneData, SECTIONS, textFields, type LintIssue, type Script, type ScriptScene, type TextField } from "@/lib/tutor/script";

const noop = () => () => {};
const PHASE: Record<string, string> = { hands_on: "손으로 해 보기", picture: "그림으로 보기", symbol: "식으로 쓰기" };
const ACTION: Record<string, string> = { watch: "보고 듣기", tap_count: "눌러 세기", choose: "고르기", number: "숫자 누르기" };
/** 여러 개가 나란히 있는 칸: 한 항목씩 묶어 보여 준다 */
const LISTS = new Set(["review", "steps", "misconceptions", "otherWays"]);

function toScene(s: ScriptScene | undefined): SceneData | null {
  return s ? sceneData(s) : null;
}

/** 경로로 대본 속 값 꺼내기 (그림·보기 같은 글 아닌 값 표시용) */
function at(script: Script, path: string): unknown {
  return path.split(".").reduce<unknown>((cur, p) => (cur && typeof cur === "object" ? (cur as Record<string, unknown>)[p] : undefined), script);
}

/** 검사 결과 경로 → 그 자리(부분, 또는 여러 개인 칸의 한 항목)의 화면 안 주소 */
function anchorOf(path: string): string {
  const [key, n] = path.split(".");
  return `sec-${LISTS.has(key) && n !== undefined && /^\d+$/.test(n) ? `${key}-${n}` : key}`;
}

function placeOf(path: string): string {
  const [key, n] = path.split(".");
  const label = SECTIONS.find(([k]) => k === key)?.[1] ?? key;
  return LISTS.has(key) && n !== undefined && /^\d+$/.test(n) ? `${label} ${Number(n) + 1}` : label;
}

/** 고쳐야 할 곳(빨강) 먼저, 그다음 살펴볼 곳. 누르면 그 자리로 간다 */
function IssueSummary({ lint }: { lint: LintIssue[] }) {
  if (lint.length === 0) return null;
  const sorted = [...lint.filter((i) => i.level === "error"), ...lint.filter((i) => i.level === "warn")];
  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
      <h2 className="font-display text-base font-bold text-[var(--ink)]">먼저 볼 곳 {sorted.length}</h2>
      <ul className="flex flex-col gap-1">
        {sorted.map((i, k) => (
          <li key={k} className="text-sm">
            <a href={`#${anchorOf(i.path)}`} className={`hover:underline ${i.level === "error" ? "font-semibold text-[var(--redpen)]" : "text-[var(--ochre,#b7791f)]"}`}>
              {i.level === "error" ? "● " : "▲ "}
              <span className="text-[var(--ink-soft)]">{placeOf(i.path)}</span> · {i.message}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Issues({ list }: { list: LintIssue[] }) {
  if (list.length === 0) return null;
  return (
    <ul className="flex flex-col gap-0.5">
      {list.map((i, k) => (
        <li key={k} className={`text-xs ${i.level === "error" ? "font-semibold text-[var(--redpen)]" : "text-[var(--ochre,#b7791f)]"}`}>
          {i.level === "error" ? "● 고쳐야 해요: " : "▲ 살펴봐요: "}
          {i.message}
        </li>
      ))}
    </ul>
  );
}

export function ScriptReview({ scriptId, script, lint, editable }: { scriptId: string; script: Script; lint: LintIssue[]; editable: boolean }) {
  const fields = useMemo(() => textFields(script), [script]);
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [playing, setPlaying] = useState(false);
  // 서버에서는 소리 버튼을 그리지 않는다 (화면과 서버 결과가 달라지지 않게)
  const speakable = useSyncExternalStore(noop, canSpeak, () => false);
  const queue = useRef<string[]>([]);
  const [state, action, pending] = useActionState(saveScriptEdits, { error: null } as ScriptFormState);
  const changed = Object.keys(edits).filter((p) => edits[p] !== fields.find((f) => f.path === p)?.value);

  const issuesAt = (path: string) => lint.filter((i) => i.path === path);

  const playAll = () => {
    if (playing) {
      queue.current = [];
      stopSpeaking();
      setPlaying(false);
      return;
    }
    const lessonKeys = ["review", "goal", "story", "steps", "think", "otherWays", "doubt", "closing"];
    queue.current = fields.filter((f) => f.kid && lessonKeys.includes(f.path.split(".")[0]) && f.label !== "보기").map((f) => f.value);
    setPlaying(true);
    const next = () => {
      const t = queue.current.shift();
      if (!t) return setPlaying(false);
      speak(tutorSpeech(t), { onEnd: next });
    };
    next();
  };

  // 컴포넌트가 아니라 그리기 함수로 둔다: 고치는 중에 글상자가 다시 만들어져 커서를 잃지 않게
  const row = (f: TextField) => (
    <div key={f.path} className="flex flex-col gap-1">
      <div className="flex items-start gap-2">
        <span className={`mt-0.5 w-[88px] shrink-0 text-xs ${f.kid ? "text-[var(--ink-soft)]" : "text-[var(--ink-faint)]"}`}>{f.label}</span>
        {editing && editable ? (
          <textarea
            defaultValue={edits[f.path] ?? f.value}
            onChange={(e) => setEdits((prev) => ({ ...prev, [f.path]: e.target.value }))}
            rows={Math.min(4, Math.ceil(f.value.length / 40))}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[15px] leading-relaxed text-[var(--ink)]"
          />
        ) : (
          <p className={`flex-1 break-keep text-[15px] leading-relaxed ${f.kid ? "text-[var(--ink)]" : "text-[var(--ink-soft)]"}`}>{f.value}</p>
        )}
        {f.kid && !editing && speakable && (
          <button type="button" onClick={() => speak(tutorSpeech(f.value))} className="shrink-0 text-sm" aria-label="자룡이 목소리로 듣기">
            🔊
          </button>
        )}
      </div>
      <div className="pl-[96px]">
        <Issues list={issuesAt(f.path)} />
      </div>
    </div>
  );

  const meta = (path: string) => {
    const item = at(script, path) as Record<string, unknown> | undefined;
    if (!item || typeof item !== "object") return null;
    const scene = toScene(item.scene as ScriptScene | undefined);
    const bits: string[] = [];
    if (typeof item.phase === "string") bits.push(PHASE[item.phase] ?? item.phase);
    if (typeof item.action === "string") bits.push(ACTION[item.action] ?? item.action);
    if (Array.isArray(item.choices) && item.choices.length && typeof item.choices[0] === "string") bits.push(`보기: ${(item.choices as string[]).join(" / ")}`);
    if (typeof item.answer === "string" && item.answer) bits.push(`답: ${item.answer}`);
    if (Array.isArray(item.choices) && item.choices.length && typeof item.choices[0] === "object")
      bits.push(`버튼: ${(item.choices as { label: string; sound: boolean }[]).map((c) => `${c.label}${c.sound ? " ✓" : ""}`).join(" / ")}`);
    return (
      <>
        {bits.length > 0 && <p className="text-xs text-[var(--composite)]">{bits.join(" · ")}</p>}
        {scene && (
          <div className="max-w-[420px] rounded-xl bg-[var(--surface-2,rgba(127,127,127,0.06))] p-3">
            <Scene scene={scene} />
          </div>
        )}
        <Issues list={issuesAt(`${path}.scene`)} />
      </>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="sticky top-2 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow)]">
        {speakable && (
          <button type="button" onClick={playAll} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink)]">
            {playing ? "■ 멈추기" : "🔊 수업 순서대로 듣기"}
          </button>
        )}
        {editable && !editing && (
          <button type="button" onClick={() => setEditing(true)} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink)]">
            ✏️ 글 고치기
          </button>
        )}
        {editing && (
          <form action={action} className="flex flex-wrap items-center gap-3">
            <input type="hidden" name="scriptId" value={scriptId} />
            <input type="hidden" name="edits" value={JSON.stringify(Object.fromEntries(changed.map((p) => [p, edits[p]])))} />
            <button type="submit" disabled={pending || changed.length === 0} className="rounded-lg bg-[var(--prime)] px-3 py-1.5 text-sm font-semibold text-[var(--surface)] disabled:opacity-50">
              {pending ? "저장하는 중…" : `새 버전으로 저장 (${changed.length}곳)`}
            </button>
            <button
              type="button"
              onClick={() => {
                setEdits({});
                setEditing(false);
              }}
              className="text-sm text-[var(--ink-soft)]"
            >
              취소
            </button>
            {state.error && <span className="text-sm text-[var(--redpen)]">{state.error}</span>}
          </form>
        )}
        <span className="text-xs text-[var(--ink-faint)]">
          진한 글 = 아이가 듣는 말 · 흐린 글 = 부모용 메모 · 고쳐야 할 곳 {lint.filter((i) => i.level === "error").length} · 살펴볼 곳 {lint.filter((i) => i.level === "warn").length}
        </span>
      </div>

      <IssueSummary lint={lint} />

      {SECTIONS.map(([key, label]) => {
        const mine = fields.filter((f) => f.path === key || f.path.startsWith(`${key}.`));
        const value = script[key];
        const groups = LISTS.has(key) && Array.isArray(value) ? value.map((_, i) => `${key}.${i}`) : [key];
        return (
          <section key={key} id={`sec-${key}`} className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">{label}</h2>
            <Issues list={issuesAt(key)} />
            {groups.map((g, gi) => {
              const rows = mine
                .filter((f) => f.path === g || f.path.startsWith(`${g}.`))
                .filter((f) => !f.path.endsWith(".answer") && !/\.choices\.\d+$/.test(f.path));
              // 글 칸·그림에 붙지 않는 검사 결과(예: 힌트 사다리 전체, 보기 묶음)는 이 묶음 머리에 보여 준다
              const shown = new Set([...rows.map((f) => f.path), `${g}.scene`, key]);
              const loose = lint.filter((i) => (i.path === g || i.path.startsWith(`${g}.`)) && !shown.has(i.path));
              return (
                <div
                  key={g}
                  id={groups.length > 1 ? `sec-${g.replace(".", "-")}` : undefined}
                  className={`flex scroll-mt-24 flex-col gap-2 ${groups.length > 1 ? "border-t border-[var(--border)] pt-3 first:border-t-0 first:pt-0" : ""}`}
                >
                  {groups.length > 1 && <span className="font-mono-num text-xs text-[var(--ink-faint)]">{gi + 1}</span>}
                  <Issues list={loose} />
                  {meta(g)}
                  {rows.map(row)}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
