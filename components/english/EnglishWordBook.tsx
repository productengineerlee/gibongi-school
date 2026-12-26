"use client";

import { ENGLISH_TOPICS, ENGLISH_WORDS } from "@/content/english/words";
import { MASTERED } from "@/lib/english/plan";
import { useEnglish } from "@/lib/english/progress";
import { sayWord } from "@/lib/english/speech";
import { EnglishPic } from "./EnglishPic";

/** 단어장: 모든 단어를 주제별로. 누르면 읽어 준다. 진도에는 영향이 없다. */
export function EnglishWordBook() {
  const { words: states } = useEnglish();
  return (
    <div className="flex flex-col gap-8">
      {ENGLISH_TOPICS.map((t) => (
        <section key={t.id} id={t.id} className="flex scroll-mt-24 flex-col gap-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {t.emoji} {t.title}
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {ENGLISH_WORDS.filter((w) => w.topic === t.id).map((w) => {
              const box = states[w.id]?.[0];
              return (
                <button key={w.id} type="button" onClick={() => sayWord(w)} className="flex flex-col items-center justify-end gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[var(--prime)]">
                  <EnglishPic word={w} size={64} />
                  <span lang="en" className="text-lg font-bold text-[var(--ink)]">{w.id}</span>
                  {!w.label && <span className="break-keep text-center text-sm text-[var(--ink-soft)]">{w.ko}</span>}
                  <span className={`text-xs font-semibold ${box === MASTERED ? "text-[var(--prime)]" : "text-[var(--ink-faint)]"}`}>
                    {box === MASTERED ? "익혔어요 ✓" : box ? "배웠어요" : "아직"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
