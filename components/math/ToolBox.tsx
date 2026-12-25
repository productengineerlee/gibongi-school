"use client";

import { useState } from "react";
import { fix } from "@/lib/math/kit";
import type { Tool } from "@/lib/math/types";
import { MathFig } from "./MathFig";
import { Rich } from "./Rich";

/** 직접 해 보기: 손잡이를 움직여 그림이 바뀌는 것을 본다 */
export function ToolBox({ tool }: { tool: Tool }) {
  const [v, setV] = useState(() => tool.sliders.map((s) => s.init));
  const out = tool.view(v);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-h-[170px] items-center justify-center">
        <MathFig fig={out.fig} />
      </div>
      <p className="break-keep rounded-2xl bg-[var(--prime-tint)] p-4 text-center text-[17px] font-bold leading-[1.8] text-[var(--ink)]" aria-live="polite">
        <Rich>{fix(out.text)}</Rich>
      </p>
      {tool.sliders.map((s, i) => {
        const set = (x: number) => setV((now) => now.map((y, k) => (k === i ? Math.max(s.min, Math.min(s.max, x)) : y)));
        const btn = "h-11 w-11 shrink-0 rounded-full border-2 border-[var(--border)] text-xl font-bold text-[var(--ink)] disabled:opacity-30";
        return (
          <div key={s.label} className="flex items-center gap-3">
            <span className="w-24 shrink-0 break-keep text-[15px] font-bold text-[var(--ink)]">
              {s.label} <span className="font-mono-num text-[var(--prime)]">{v[i]}</span>
            </span>
            <button type="button" aria-label={`${s.label} 줄이기`} className={btn} disabled={v[i] <= s.min} onClick={() => set(v[i] - (s.step ?? 1))}>
              −
            </button>
            <input aria-label={s.label} type="range" min={s.min} max={s.max} step={s.step ?? 1} value={v[i]} onChange={(e) => set(Number(e.target.value))} className="h-10 min-w-0 flex-1 accent-[var(--prime)]" />
            <button type="button" aria-label={`${s.label} 늘리기`} className={btn} disabled={v[i] >= s.max} onClick={() => set(v[i] + (s.step ?? 1))}>
              +
            </button>
          </div>
        );
      })}
    </div>
  );
}
