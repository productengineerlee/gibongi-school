"use client";

import { useState } from "react";
import { MAIN_BUTTON } from "./EnglishParts";

/** 조각을 차례로 눌러 빈칸을 채운다 (글자로 단어, 낱말로 문장). 놓은 조각을 누르면 뺀다. lang은 조각의 언어. */
export function TilePicker({ tiles, slots, disabled, lang = "en", onSubmit }: { tiles: string[]; slots: number; disabled: boolean; lang?: string; onSubmit: (picked: string[]) => void }) {
  const [used, setUsed] = useState<number[]>([]);
  const tile = "min-h-14 min-w-14 rounded-2xl border-2 px-4 py-2 text-2xl font-bold text-[var(--ink)]";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-14 flex-wrap justify-center gap-2" aria-label="고른 순서">
        {Array.from({ length: slots }, (_, i) =>
          used[i] === undefined ? (
            <span key={i} aria-hidden="true" className={`${tile} border-dashed border-[var(--border)] bg-[var(--surface-soft)]`} />
          ) : (
            <button key={i} type="button" lang={lang} disabled={disabled} aria-label={`${tiles[used[i]]} 빼기`} onClick={() => setUsed(used.filter((_, j) => j !== i))} className={`${tile} border-[var(--prime)] bg-[var(--prime-tint)]`}>
              {tiles[used[i]]}
            </button>
          ),
        )}
      </div>
      {!disabled && (
        <>
          <div className="flex flex-wrap justify-center gap-2">
            {tiles.map((t, i) => (
              <button
                key={i}
                type="button"
                lang={lang}
                disabled={used.includes(i) || used.length >= slots}
                onClick={() => setUsed([...used, i])}
                className={`${tile} border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)] ${used.includes(i) ? "opacity-20" : ""}`}
              >
                {t}
              </button>
            ))}
          </div>
          <button type="button" disabled={used.length < slots} onClick={() => onSubmit(used.map((i) => tiles[i]))} className={MAIN_BUTTON}>
            이거예요!
          </button>
        </>
      )}
    </div>
  );
}
