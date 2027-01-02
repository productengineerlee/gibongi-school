"use client";

import { Fragment, useState } from "react";
import { MAIN_BUTTON } from "./EnglishParts";

/**
 * 조각을 차례로 눌러 빈칸을 채운다 (글자로 단어, 낱말로 문장). 놓은 조각을 누르면 뺀다. lang은 조각의 언어.
 * frame은 빈칸 사이에 놓을 글(빈칸보다 하나 많게)이고, names는 작아서 알아보기 어려운 조각(문장 부호)의 이름이다.
 */
export function TilePicker({ tiles, slots, disabled, lang = "en", frame, names, onSubmit }: { tiles: string[]; slots: number; disabled: boolean; lang?: string; frame?: string[]; names?: Record<string, string>; onSubmit: (picked: string[]) => void }) {
  const [used, setUsed] = useState<number[]>([]);
  const tile = `min-h-14 min-w-14 rounded-2xl border-2 px-4 py-2 font-bold text-[var(--ink)] ${frame ? "break-keep text-xl" : "text-2xl"}`;
  const slot = (i: number) =>
    used[i] === undefined ? (
      <span key={i} aria-hidden="true" className={`${tile} border-dashed border-[var(--border)] bg-[var(--surface-soft)]`} />
    ) : (
      <button key={i} type="button" lang={lang} disabled={disabled} aria-label={`${names?.[tiles[used[i]]] ?? tiles[used[i]]} 빼기`} onClick={() => setUsed(used.filter((_, j) => j !== i))} className={`${tile} border-[var(--prime)] bg-[var(--prime-tint)]`}>
        {tiles[used[i]]}
      </button>
    );
  return (
    <div className="flex flex-col gap-4">
      {frame ? (
        <p className="whitespace-pre-line break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-4 text-center text-xl font-semibold leading-[4.25rem] text-[var(--ink)]">
          {frame.map((text, i) => (
            <Fragment key={i}>
              {i > 0 && <span className="mx-1 inline-flex align-middle leading-snug">{slot(i - 1)}</span>}
              {text}
            </Fragment>
          ))}
        </p>
      ) : (
        <div className="flex min-h-14 flex-wrap justify-center gap-2" aria-label="고른 순서">
          {Array.from({ length: slots }, (_, i) => slot(i))}
        </div>
      )}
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
                {names?.[t] && <span className="block text-xs font-semibold text-[var(--ink-soft)]">{names[t]}</span>}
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
