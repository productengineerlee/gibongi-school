"use client";

import { SUB_BUTTON } from "@/components/english/EnglishParts";
import type { KoreanWord } from "@/content/korean/words";
import { aroundBlank, inSentence } from "@/lib/korean/plan";

/** 듣기 · 느리게 듣기 */
export function Listen({ say }: { say: (slow: boolean) => void }) {
  return (
    <div className="mx-auto grid w-full max-w-[360px] grid-cols-2 gap-2">
      <button type="button" onClick={() => say(false)} className={SUB_BUTTON}>
        🔊 듣기
      </button>
      <button type="button" onClick={() => say(true)} className={SUB_BUTTON}>
        🐢 느리게
      </button>
    </div>
  );
}

/** 받아쓰기 문장. blank면 배우는 낱말 자리를 비운다 */
export function Sentence({ word, blank = false }: { word: KoreanWord; blank?: boolean }) {
  const [before, after] = aroundBlank(word);
  return (
    <p className="break-keep text-center text-[clamp(20px,5.4vw,26px)] font-semibold leading-relaxed text-[var(--ink)]">
      {before}
      {blank ? (
        <span role="img" aria-label="빈칸" className="mx-1 inline-block h-[1.1em] w-16 translate-y-1 rounded-lg border-2 border-dashed border-[var(--ink-faint)]" />
      ) : (
        <mark className="rounded-md bg-[var(--prime-tint)] px-1 text-[var(--ink)]">{inSentence(word)}</mark>
      )}
      {after}
    </p>
  );
}
