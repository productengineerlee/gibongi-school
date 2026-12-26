"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { findTopic } from "@/content/sokdam";
import { isTopicLearned, learnedCount, pickToday, resetTopic, useLearned } from "@/lib/sokdam/progress";
import { SokdamArt } from "./SokdamArt";

const COUNTS = [3, 5, 10] as const;

/** 주제 화면: 오늘 배울 속담 수 고르기 + 주제별 퀴즈 */
export function SokdamTopicView({ topicId }: { topicId: string }) {
  const topic = findTopic(topicId)!;
  const learned = useLearned();
  const router = useRouter();
  const total = topic.items.length;
  const count = learnedCount(learned, topic);
  const all = isTopicLearned(learned, topic);
  const start = (n: number) => {
    const { ids, review } = pickToday(topic, n);
    router.push(`/sokdam/${topic.id}/learn?ids=${ids.join(",")}${review ? "&review=1" : ""}`);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
        <div className="mx-auto max-w-[560px]">
          <SokdamArt name={topic.art} />
        </div>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[var(--ink)]">📖 카드로 배우기</h2>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${all ? "bg-[var(--prime-tint)] text-[var(--prime)]" : "bg-[var(--surface-soft)] text-[var(--ink-soft)]"}`}>
            {all ? "다 배웠어요 ✓" : `${count} / ${total} 배웠어요`}
          </span>
        </div>
        <div className="h-3 rounded-full bg-[var(--surface-soft)]">
          <div className="h-3 rounded-full bg-[var(--prime)] transition-all" style={{ width: `${(count / total) * 100}%` }} />
        </div>
        <p className="text-[15px] font-semibold text-[var(--ink)]">{all ? "다 배웠어요! 복습할 속담을 골라 볼까요?" : "오늘 몇 개 배울까요?"}</p>
        <div className="grid grid-cols-3 gap-3">
          {COUNTS.map((n) => (
            <button key={n} type="button" onClick={() => start(n)} className="rounded-2xl bg-[var(--prime)] py-4 font-display text-xl font-bold text-[var(--surface)]">
              {n}개
            </button>
          ))}
        </div>
        <p className="text-sm text-[var(--ink-soft)]">
          {all ? `${total}개 중에서 무작위로 골라 보여 줘요.` : `아직 안 배운 속담부터 순서대로 보여 줘요. 남은 속담 ${total - count}개.`}
        </p>
        {count > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`${topic.title} 진도를 지우고 처음부터 배울까요?`)) resetTopic(topic);
            }}
            className="w-fit text-sm text-[var(--ink-faint)] underline hover:text-[var(--ink-soft)]"
          >
            처음부터 다시 배우기
          </button>
        )}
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
