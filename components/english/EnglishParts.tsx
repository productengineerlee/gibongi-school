"use client";

import { useSyncExternalStore } from "react";
import { hasEnglishVoice, sayEnglish, sayWord, subscribeVoices } from "@/lib/english/speech";
import type { EnglishWord } from "@/content/english/words";

export const CARD = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]";
export const MAIN_BUTTON = "rounded-xl bg-[var(--prime)] px-5 py-3.5 text-[17px] font-semibold text-[var(--surface)] disabled:opacity-40";
export const SUB_BUTTON = "rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-semibold text-[var(--ink-soft)] hover:border-[var(--prime)]";

/** 듣기 · 느리게 듣기. sentence면 단어가 든 문장을 읽는다 */
export function ListenButtons({ word, sentence = false }: { word: EnglishWord; sentence?: boolean }) {
  const say = (slow: boolean) => (sentence ? sayEnglish(word.sentence, slow) : sayWord(word, slow));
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

export function StepBar({ title, now, total }: { title: string; now: number; total: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm font-semibold text-[var(--ink-soft)]">
        <span>{title}</span>
        <span>
          {Math.min(now + 1, total)} / {total}
        </span>
      </div>
      <div className="mt-1.5 h-2.5 rounded-full bg-[var(--surface-soft)]">
        <div className="h-2.5 rounded-full bg-[var(--prime)] transition-all" style={{ width: `${(now / total) * 100}%` }} />
      </div>
    </div>
  );
}

/** 이 기기에 영어 음성이 있는지 (음성 목록이 늦게 오면 다시 그린다) */
export const useEnglishVoice = () => useSyncExternalStore(subscribeVoices, hasEnglishVoice, () => true);

/** 듣고 고르는 문제의 소리. 영어 음성이 없는 기기에서는 글자도 보여 주어 문제를 풀 수 있게 한다. */
export function HearWord({ word }: { word: EnglishWord }) {
  const voice = useEnglishVoice();
  return (
    <>
      {!voice && (
        <p lang="en" className="text-3xl font-bold text-[var(--ink)]">
          {word.id}
        </p>
      )}
      <ListenButtons word={word} />
    </>
  );
}
