"use client";

import Link from "next/link";
import { findTopic, setItems } from "@/content/sokdam";
import { isSetDone, useDoneSets } from "@/lib/sokdam/progress";
import { SokdamArt } from "./SokdamArt";

/** 주제 화면: 묶음 고르기 + 주제별 퀴즈 */
export function SokdamTopicView({ topicId }: { topicId: string }) {
  const topic = findTopic(topicId)!;
  const done = useDoneSets();

  return (
    <div className="flex flex-col gap-6">
      <div className="overflow-hidden rounded-3xl border border-[var(--border)] shadow-[var(--shadow)]">
        <SokdamArt name={topic.art} />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">📖 카드로 배우기</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {topic.sets.map((s) => {
            const ok = isSetDone(done, topic.id, s.id);
            const first = setItems(topic, s.id)[0];
            return (
              <Link key={s.id} href={`/sokdam/${topic.id}/${s.id}`} className="flex flex-col gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] hover:border-[var(--prime)]">
                <span className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold text-[var(--ink)]">{s.title}</span>
                  {ok && <span className="rounded-full bg-[var(--prime-tint)] px-2.5 py-1 text-xs font-bold text-[var(--prime)]">배웠어요 ✓</span>}
                </span>
                <span className="text-sm text-[var(--ink-soft)]">
                  속담 {s.ids.length}개 · &ldquo;{first ? first.text.replace(/[[\]]/g, "") : ""}&rdquo; …
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">✏️ {topic.title} 퀴즈</h2>
        <p className="text-sm text-[var(--ink-soft)]">3·5·10문제 중에 골라서 풀어요. 점수는 이번 한 번만 보여 줘요.</p>
        <Link href={`/sokdam/${topic.id}/quiz`} className="w-fit rounded-xl bg-[var(--prime)] px-5 py-3 font-semibold text-[var(--surface)]">
          퀴즈 풀기
        </Link>
      </section>
    </div>
  );
}
