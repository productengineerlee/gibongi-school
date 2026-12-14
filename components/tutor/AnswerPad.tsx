"use client";

import { useState } from "react";
import { ChoiceView, ShapeIcon } from "./Scene";
import type { Scene, ShapeKind } from "@/lib/tutor/diagnosis";

const big =
  "flex min-h-[72px] min-w-[96px] items-center justify-center rounded-2xl border-4 border-[var(--border)] bg-[var(--surface)] px-5 py-3 font-display text-2xl font-bold text-[var(--ink)] shadow-[var(--shadow)] transition active:scale-95 hover:border-[var(--prime)] disabled:opacity-50";

/** 고르기: 큰 버튼. 도형 문항은 돌려 놓은 모양 그대로 보여 준다 */
export function ChoicePad({ choices, scene, disabled, onPick }: { choices: string[]; scene: Scene | null; disabled?: boolean; onPick: (v: string) => void }) {
  const rotation = (v: string) => (scene?.kind === "shapes" ? (scene.options.find((o) => o.shape === v)?.rotation ?? 0) : 0);
  const pictures = new Set(["circle", "triangle", "square", "box", "cylinder", "ball"]);
  const long = choices.some((c) => c.length > 6 && !pictures.has(c));
  return (
    <div className={`flex flex-wrap justify-center gap-3 ${long ? "flex-col items-stretch" : ""}`}>
      {choices.map((c) => (
        <button key={c} type="button" disabled={disabled} onClick={() => onPick(c)} className={`${big} ${long ? "text-xl" : ""}`}>
          {scene?.kind === "shapes" ? <ShapeIcon shape={c as ShapeKind} rotation={rotation(c)} /> : <ChoiceView value={c} />}
        </button>
      ))}
    </div>
  );
}

/** 숫자 입력: 0~9 큰 숫자 패드, 네 자리까지 (2학년 네 자리 수) */
export function NumberPad({ disabled, onSubmit }: { disabled?: boolean; onSubmit: (v: string) => void }) {
  const [value, setValue] = useState("");
  const press = (d: string) => setValue((v) => (v.length >= 4 ? v : v === "0" ? d : v + d));
  const key = "flex h-16 items-center justify-center rounded-2xl border-2 border-[var(--border)] font-display text-3xl font-bold active:scale-95 disabled:opacity-50";
  const plain = `${key} bg-[var(--surface)] text-[var(--ink)]`;
  return (
    <div className="flex w-full max-w-[320px] flex-col items-center gap-3">
      <div className="flex h-20 min-w-36 items-center px-4 justify-center rounded-2xl border-4 border-[var(--composite)] bg-[var(--surface)] font-display text-5xl font-bold text-[var(--ink)]" aria-live="polite">
        {value || <span className="text-[var(--ink-faint)]">?</span>}
      </div>
      <div className="grid w-full grid-cols-3 gap-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} type="button" disabled={disabled} onClick={() => press(d)} className={plain}>
            {d}
          </button>
        ))}
        <button type="button" disabled={disabled || !value} onClick={() => setValue((v) => v.slice(0, -1))} className={`${plain} text-2xl`} aria-label="지우기">
          ⌫
        </button>
        <button type="button" disabled={disabled} onClick={() => press("0")} className={plain}>
          0
        </button>
        <button
          type="button"
          disabled={disabled || !value}
          onClick={() => {
            onSubmit(value);
            setValue("");
          }}
          className={`${key} border-[var(--prime)] bg-[var(--prime)] text-xl text-[var(--surface)]`}
        >
          다 했어
        </button>
      </div>
    </div>
  );
}
