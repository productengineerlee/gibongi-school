"use client";

import { useState } from "react";
import { parseNum } from "@/lib/math/check";
import type { Q } from "@/lib/math/types";

const input =
  "rounded-xl border-2 border-[var(--composite)] bg-[var(--surface)] text-center font-mono-num font-bold text-[var(--ink)] outline-none focus:border-[var(--prime)] focus:ring-2 focus:ring-[var(--prime-tint)] disabled:opacity-60";
const clean = (s: string, dot: boolean) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(dot ? /[^0-9.]/g : /[^0-9]/g, "");

/** 답 써넣기: 수, 소수, 분수(자연수·분자·분모), 칸이 여러 개인 답 */
export function AnswerBox({ q, disabled, onSubmit }: { q: Q; disabled: boolean; onSubmit: (v: string) => void }) {
  const parts = q.answer.split("|");
  const isFrac = parts.map((p) => p.includes("/"));
  const mixed = parts.map((p) => /\s/.test(p));
  const [v, setV] = useState<string[][]>(parts.map(() => ["", "", ""]));
  const set = (i: number, k: number, s: string) => setV((now) => now.map((x, a) => (a === i ? x.map((y, b) => (b === k ? s : y)) : x)));

  const values = parts.map((_, i) => {
    const [w, n, d] = v[i];
    if (!isFrac[i]) return w;
    if (!n && !d) return w; // 분수 자리에 자연수만 쓴 경우
    return n && d ? `${w && w !== "0" ? `${w} ` : ""}${n}/${d}` : "";
  });
  const ready = values.every((x) => parseNum(x) !== null);

  return (
    <form
      className="flex flex-col items-center gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !disabled) onSubmit(values.join("|"));
      }}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        {parts.map((_, i) => (
          <label key={i} className="flex items-center gap-2 text-lg font-bold text-[var(--ink)]">
            {q.fields?.[i]}
            {isFrac[i] ? (
              <span className="flex items-center gap-2">
                {(mixed[i] || !q.exact) && <input aria-label="자연수 자리" placeholder={mixed[i] ? "" : "·"} inputMode="numeric" autoComplete="off" disabled={disabled} value={v[i][0]} onChange={(e) => set(i, 0, clean(e.target.value, false))} maxLength={4} className={`${input} h-14 w-14 text-2xl ${mixed[i] ? "" : "border-dashed border-[var(--border)]"}`} />}
                <span className="flex flex-col items-center gap-1.5">
                  <input aria-label="분자" inputMode="numeric" autoComplete="off" disabled={disabled} value={v[i][1]} onChange={(e) => set(i, 1, clean(e.target.value, false))} maxLength={4} className={`${input} h-11 w-16 text-xl`} />
                  <span className="h-[3px] w-20 rounded bg-[var(--ink)]" />
                  <input aria-label="분모" inputMode="numeric" autoComplete="off" disabled={disabled} value={v[i][2]} onChange={(e) => set(i, 2, clean(e.target.value, false))} maxLength={4} className={`${input} h-11 w-16 text-xl`} />
                </span>
              </span>
            ) : (
              <input aria-label={q.fields?.[i] ?? "답"} inputMode="decimal" autoComplete="off" disabled={disabled} value={v[i][0]} onChange={(e) => set(i, 0, clean(e.target.value, true))} maxLength={16} className={`${input} h-14 text-2xl ${parts.length > 1 ? "w-24" : "w-40"}`} />
            )}
          </label>
        ))}
        {q.unit && <span className="text-lg font-bold text-[var(--ink)]">{q.unit}</span>}
      </div>
      {isFrac.some((x, i) => x && (mixed[i] || !q.exact)) && <p className="text-xs text-[var(--ink-faint)]">왼쪽 칸은 대분수의 자연수 자리예요. 필요 없으면 비워 두세요.</p>}
      <button type="submit" disabled={!ready || disabled} className="rounded-xl bg-[var(--prime)] px-8 py-3 text-lg font-bold text-[var(--surface)] disabled:opacity-40">
        확인
      </button>
    </form>
  );
}
