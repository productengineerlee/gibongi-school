"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Scene } from "@/components/tutor/Scene";
import { loadUnit } from "@/content/math";
import { findUnit } from "@/content/math/curriculum";
import { saveStars, testId } from "@/lib/math/progress";
import type { Gen, TermContent } from "@/lib/math/types";
import { MathFig } from "./MathFig";
import { SpokenCard } from "./MathTutor";
import { QuizPlay } from "./QuizPlay";
import { Rich } from "./Rich";
import { ToolBox } from "./ToolBox";
import { WordNote } from "./WordNote";

export const LESSON_SIZE = 8;
export const TEST_SIZE = 12;
/** 아직 글 읽기가 서툰 1~2학년은 자룡이가 읽어 준다 */
const VOICE_GRADE = 2;
const main = "rounded-xl bg-[var(--prime)] px-6 py-3 text-center font-bold text-[var(--surface)] disabled:opacity-40";
const sub = "rounded-xl border-2 border-[var(--border)] px-6 py-3 text-center font-bold text-[var(--ink)] disabled:opacity-40";

function useUnitContent(unitId: string) {
  const [state, setState] = useState<TermContent | "error" | null>(null);
  useEffect(() => {
    let live = true;
    loadUnit(unitId).then(
      (c) => live && setState(c),
      () => live && setState("error"),
    );
    return () => {
      live = false;
    };
  }, [unitId]);
  return state;
}
const Notice = ({ children }: { children: React.ReactNode }) => <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[var(--ink-soft)]">{children}</p>;

/** 차시 하나: 개념 카드 → 직접 해 보기 → 문제 풀기 */
export function LessonPlay({ unitId, lessonId }: { unitId: string; lessonId: string }) {
  const content = useUnitContent(unitId);
  const [step, setStep] = useState(0);
  if (content === null) return <Notice>불러오는 중이에요…</Notice>;
  if (content === "error") return <Notice>내용을 불러오지 못했어요. 새로고침해 주세요.</Notice>;
  const lesson = content[lessonId];
  if (!lesson) return <Notice>이 차시는 준비 중이에요.</Notice>;

  const pages = lesson.cards.length + (lesson.tool ? 1 : 0);
  const unit = findUnit(unitId)!;
  const spoken = unit.grade <= VOICE_GRADE;
  const nextLesson = unit.lessons[unit.lessons.findIndex((l) => l.id === lessonId) + 1];

  if (step >= pages)
    return (
      <div className="flex flex-col gap-4">
        <button type="button" onClick={() => setStep(0)} className="w-fit text-sm font-bold text-[var(--composite)] hover:underline">
          ← 개념 카드 다시 보기
        </button>
        <QuizPlay
          gens={lesson.gens}
          count={LESSON_SIZE}
          spoken={spoken}
          onFinish={(s) => saveStars(lessonId, s)}
          footer={(retry) => (
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" onClick={retry} className={sub}>
                한 번 더 풀기
              </button>
              <Link href={nextLesson ? `/math/${unitId}/${nextLesson.id}` : `/math/${unitId}/test`} className={main}>
                {nextLesson ? "다음 차시" : "단원 마무리"}
              </Link>
              <Link href={`/math/${unitId}`} className={sub}>
                단원으로
              </Link>
            </div>
          )}
        />
      </div>
    );

  const card = lesson.cards[step];
  const scene = card?.scene && (
    <div className="-my-2 flex max-w-full justify-center overflow-x-auto overflow-y-hidden py-2">
      <Scene scene={card.scene} />
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-center gap-2" aria-label={`${pages}장 중 ${step + 1}장`}>
        {Array.from({ length: pages }, (_, i) => (
          <span key={i} className={`h-2.5 rounded-full transition-all ${i === step ? "w-7 bg-[var(--prime)]" : "w-2.5 bg-[var(--border)]"}`} />
        ))}
      </div>
      <section key={step} className="flex min-h-[340px] flex-col gap-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-7">
        <h2 className="font-display break-keep text-2xl font-bold text-[var(--ink)]">
          <Rich>{card ? card.title : `🖐️ ${lesson.tool!.title}`}</Rich>
        </h2>
        {card ? (
          <>
            {card.fig && (
              <div className="flex justify-center">
                <MathFig fig={card.fig} />
              </div>
            )}
            {spoken ? (
              <SpokenCard body={card.body} scene={scene} />
            ) : (
              <>
                {scene}
                <p className="break-keep text-[18px] leading-[1.95] text-[var(--ink)]">
                  <Rich>{card.body}</Rich>
                </p>
              </>
            )}
            <WordNote lessonId={lessonId} title={card.title} />
          </>
        ) : (
          <ToolBox tool={lesson.tool!} />
        )}
      </section>
      <div className="flex justify-between gap-3">
        <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className={sub}>
          이전
        </button>
        <button type="button" onClick={() => setStep(step + 1)} className={main}>
          {step + 1 === pages ? "문제 풀기" : "다음"}
        </button>
      </div>
    </div>
  );
}

/** 단원 마무리: 모든 차시의 문제를 섞어서 낸다 */
export function UnitTest({ unitId }: { unitId: string }) {
  const content = useUnitContent(unitId);
  if (content === null) return <Notice>불러오는 중이에요…</Notice>;
  if (content === "error") return <Notice>내용을 불러오지 못했어요. 새로고침해 주세요.</Notice>;
  const lists = findUnit(unitId)!.lessons.map((l) => content[l.id]?.gens ?? []).filter((g) => g.length);
  // 차시마다 뒤쪽(어려운) 틀부터 한 개씩 번갈아 뽑는다
  const gens: Gen[] = Array.from({ length: TEST_SIZE }, (_, i) => {
    const g = lists[i % lists.length];
    return g[(g.length - 1 - (Math.floor(i / lists.length) % g.length) + g.length) % g.length];
  });
  return (
    <QuizPlay
      gens={gens}
      count={TEST_SIZE}
      spoken={findUnit(unitId)!.grade <= VOICE_GRADE}
      onFinish={(s) => saveStars(testId(unitId), s)}
      footer={(retry) => (
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={retry} className={sub}>
            한 번 더 풀기
          </button>
          <Link href={`/math/${unitId}`} className={main}>
            단원으로
          </Link>
        </div>
      )}
    />
  );
}
