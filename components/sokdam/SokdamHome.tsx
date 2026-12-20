"use client";

import Link from "next/link";
import { SOKDAM_LEVELS, SOKDAM_TOPICS, findTopic } from "@/content/sokdam";
import { MIX_UNLOCK, isSetDone, isTopicLearned, learnedTopics, useDoneSets } from "@/lib/sokdam/progress";
import { SokdamArt } from "./SokdamArt";

/** 속담 홈: 레벨 → 주제 고르기, 종합퀴즈 */
export function SokdamHome() {
  const done = useDoneSets();
  const learned = learnedTopics(done);
  const mixOpen = learned.length >= MIX_UNLOCK;

  return (
    <div className="flex flex-col gap-8">
      {SOKDAM_LEVELS.map((level) => (
        <section key={level.id} className="flex flex-col gap-4">
          <div className="flex items-baseline gap-3">
            <span className="rounded-full bg-[var(--prime)] px-3 py-1 text-sm font-bold text-[var(--surface)]">{level.title}</span>
            <span className="text-sm text-[var(--ink-soft)]">{level.lede}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {SOKDAM_TOPICS.filter((t) => t.level === level.id).map((t) => {
              const doneCount = t.sets.filter((s) => isSetDone(done, t.id, s.id)).length;
              const ok = isTopicLearned(done, t);
              return (
                <Link key={t.id} href={`/sokdam/${t.id}`} className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] hover:border-[var(--prime)]">
                  <div className="overflow-hidden rounded-xl">
                    <SokdamArt name={t.art} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xl font-bold text-[var(--ink)]">
                      {t.emoji} {t.title}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ok ? "bg-[var(--prime-tint)] text-[var(--prime)]" : "bg-[var(--surface-soft)] text-[var(--ink-faint)]"}`}>
                      {ok ? "다 배웠어요 ✓" : `${doneCount} / ${t.sets.length} 묶음`}
                    </span>
                  </div>
                  <span className="text-sm text-[var(--ink-soft)]">
                    속담 {t.items.length}개 · {t.lede}
                  </span>
                </Link>
              );
            })}
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--ink-faint)]">
              <span className="text-3xl" aria-hidden="true">
                📚
              </span>
              다른 주제는 준비 중이에요
            </div>
          </div>
        </section>
      ))}

      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">🎲 종합퀴즈</h2>
        <p className="text-sm leading-relaxed text-[var(--ink-soft)]">배운 주제들을 모두 섞어서 문제를 내요. 주제를 {MIX_UNLOCK}개 이상 다 배우면 열려요.</p>
        <p className="text-sm text-[var(--ink-soft)]">배운 주제: {learned.length ? learned.map((t) => findTopic(t.id)!.title).join(", ") : "아직 없어요"}</p>
        {mixOpen ? (
          <Link href="/sokdam/quiz" className="w-fit rounded-xl bg-[var(--composite)] px-5 py-3 font-semibold text-[var(--surface)]">
            종합퀴즈 풀기
          </Link>
        ) : (
          <span className="w-fit rounded-xl bg-[var(--surface-soft)] px-5 py-3 font-semibold text-[var(--ink-faint)]">
            🔒 {MIX_UNLOCK - learned.length}개 주제를 더 배우면 열려요
          </span>
        )}
      </section>
    </div>
  );
}
