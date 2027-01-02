"use client";

import { useState, type ReactNode } from "react";

/**
 * 해 보기 틀: 한 가지만 다르게 한 것을 골라 손잡이를 끝까지 움직여 본다.
 * 우리가 정한 대로 움직이는 모형이다. 본 것만 말하고 까닭은 말하지 않는다 (나중 생각에서 묻는다).
 */
export type Trial = {
  title: string;
  /** 손잡이 이름 (읽어 주는 기기용) */
  slider: string;
  /** 손잡이의 끝. 0부터 시작한다 */
  end: number;
  /** 손잡이 아래에 보이는 말 */
  mark: (n: number) => string;
  text: (n: number) => string;
  pics: (n: number) => ReactNode;
};

/** 시험을 모두 끝까지 보면 onSeen을 부른다 */
export function LabFrame({ trials, onSeen }: { trials: Trial[]; onSeen: () => void }) {
  const [no, setNo] = useState(0);
  const [at, setAt] = useState(() => trials.map(() => 0));
  const [seen, setSeen] = useState(() => trials.map(() => false));
  const trial = trials[no];
  const n = at[no];

  function move(to: number) {
    const m = Math.max(0, Math.min(trial.end, to));
    setAt(at.map((x, i) => (i === no ? m : x)));
    if (m === trial.end && !seen[no]) {
      const next = seen.map((x, i) => x || i === no);
      setSeen(next);
      if (next.every(Boolean)) onSeen();
    }
  }
  const step = "h-12 w-12 shrink-0 rounded-full border-2 border-[var(--border)] text-xl font-bold text-[var(--ink)] disabled:opacity-30";

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="무엇을 해 볼까요" className="grid grid-cols-2 gap-2">
        {trials.map((t, i) => (
          <button
            key={t.title}
            type="button"
            aria-pressed={i === no}
            onClick={() => setNo(i)}
            className={`min-h-12 break-keep rounded-xl border-2 px-2 py-2 font-bold ${i === no ? "border-[var(--prime)] bg-[var(--prime-tint)] text-[var(--ink)]" : "border-[var(--border)] text-[var(--ink-soft)]"}`}
          >
            {t.title} {seen[i] && "✅"}
          </button>
        ))}
      </div>
      <div className="flex justify-center gap-3">{trial.pics(n)}</div>
      <p aria-live="polite" className="break-keep rounded-2xl bg-[var(--surface-soft)] p-4 text-center text-[17px] font-semibold leading-relaxed text-[var(--ink)]">
        {trial.text(n)}
      </p>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="손잡이 뒤로" disabled={n === 0} onClick={() => move(n - 1)} className={step}>−</button>
        <input aria-label={trial.slider} aria-valuetext={trial.mark(n)} type="range" min={0} max={trial.end} value={n} onChange={(e) => move(Number(e.target.value))} className="h-12 min-w-0 flex-1 accent-[var(--prime)]" />
        <button type="button" aria-label="손잡이 앞으로" disabled={n === trial.end} onClick={() => move(n + 1)} className={step}>+</button>
      </div>
      <p className="text-center text-[15px] text-[var(--ink-soft)]">{trial.mark(n)}</p>
    </div>
  );
}

/** 그림 한 칸과 이름 */
export function LabPic({ name, label, box, wide = false, children }: { name: string; label: string; box: string; wide?: boolean; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <svg viewBox={box} className={`w-full ${wide ? "max-w-[280px]" : "max-w-[190px]"}`} role="img" aria-label={label}>
        {children}
      </svg>
      <figcaption className="break-keep text-center text-[15px] font-bold text-[var(--ink)]">{name}</figcaption>
    </figure>
  );
}

export const WATER = "#9CD3F0";
export const GLASS = "#7F98A6";
