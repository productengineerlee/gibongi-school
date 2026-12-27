"use client";

import { LESSONS } from "@/content/english/phonics";
import { lessonDone, MASTERED } from "@/lib/english/plan";
import { useEnglish } from "@/lib/english/progress";
import { sayWord } from "@/lib/english/speech";
import { EnglishPic } from "./EnglishPic";
import { CARD, SUB_BUTTON } from "./EnglishParts";
import { MarkedWord, saySound } from "./Phonics";

/** 소리책: 2단계 차시마다 소리와 읽을 단어. 누르면 읽어 준다. 진도에는 영향이 없다. */
export function SoundBook() {
  const s = useEnglish();
  return (
    <div className="flex flex-col gap-4">
      {LESSONS.map((l, i) => (
        <section key={l.id} className={`flex flex-col gap-3 ${CARD}`}>
          <h2 className="flex items-baseline justify-between gap-2 font-display text-xl font-bold text-[var(--ink)]">
            <span>
              {i + 1}. <span lang="en">{l.title}</span>
            </span>
            {lessonDone(s, l) && <span className="text-sm text-[var(--prime)]">배웠어요 ✓</span>}
          </h2>
          {l.sounds.map((x) => (
            <div key={x.g} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button type="button" onClick={() => saySound(x)} className={SUB_BUTTON}>
                🔊 <b lang="en" className="text-xl text-[var(--prime)]">{x.g}</b>
              </button>
              <span className="flex flex-wrap gap-x-3 text-[17px] text-[var(--ink)]">
                {x.examples.map((w) => (
                  <MarkedWord key={w} word={w} sound={x} />
                ))}
              </span>
              <span className="w-full break-keep text-sm text-[var(--ink-soft)]">{x.hint}</span>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {l.words.map((w) => (
              <button key={w.id} type="button" onClick={() => sayWord(w)} className="flex flex-col items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[var(--prime)]">
                <EnglishPic word={w} size={52} />
                <span lang="en" className="text-lg font-bold text-[var(--ink)]">{w.id}</span>
                <span className="break-keep text-center text-sm text-[var(--ink-soft)]">{w.ko}</span>
                {s.reads[w.id]?.[0] === MASTERED && <span className="text-xs font-semibold text-[var(--prime)]">익혔어요 ✓</span>}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
