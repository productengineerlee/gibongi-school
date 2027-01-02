"use client";

import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, StepBar, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { Reading, ReadingQuestion } from "@/content/korean/readings";
import { saveReading } from "@/lib/korean/progress";
import { preloadTexts, sayKorean, stopKorean } from "@/lib/korean/voice";
import { shuffle } from "@/lib/review";
import { playCorrect } from "@/lib/sound";
import { Listen } from "./KoreanParts";

/** 이만큼 틀리면 답을 보여 준다 */
const SHOW_AFTER = 2;

/** 짧은 글 한 편: 읽기(듣기) → 문제 셋. 문제를 다 풀면 기록하고 onDone을 부른다. */
export function ReadingView({ reading, onDone }: { reading: Reading; onDone: (score: number) => void }) {
  const [step, setStep] = useState(-1);
  const [score, setScore] = useState(0);
  const total = reading.questions.length;

  useEffect(() => {
    preloadTexts([...reading.sentences, ...reading.questions.map((q) => q.ask)]);
    return stopKorean;
  }, [reading]);

  if (step < 0) {
    return (
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="text-5xl" aria-hidden="true">{reading.emoji}</span>
          <span className="text-sm text-[var(--ink-soft)]">{reading.kind}</span>
          <h2 className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{reading.title}</h2>
        </div>
        <p className="break-keep text-center text-sm text-[var(--ink-soft)]">소리 내어 읽고, ∨에서는 잠깐 쉬어요. 어려운 문장은 누르면 읽어 줘요.</p>
        <Story reading={reading} controls />
        <button
          type="button"
          onClick={() => {
            stopKorean();
            setStep(0);
            window.scrollTo({ top: 0 });
          }}
          className={MAIN_BUTTON}
        >
          다 읽었어요! 문제 풀기
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <StepBar title={reading.title} now={step} total={total} />
      <QuestionCard
        key={step}
        question={reading.questions[step]}
        sentences={reading.sentences}
        last={step + 1 >= total}
        onNext={(ok) => {
          const now = score + (ok ? 1 : 0);
          setScore(now);
          if (step + 1 < total) {
            setStep(step + 1);
            window.scrollTo({ top: 0 });
            return;
          }
          saveReading(reading.id, now);
          onDone(now);
        }}
      />
      <section className={`flex flex-col gap-3 ${CARD}`}>
        <h3 className="font-bold text-[var(--ink)]">📖 글 다시 보기</h3>
        <Story reading={reading} />
      </section>
    </div>
  );
}

/** 글. 문장을 누르면 그 문장을 읽는다. controls면 전체 듣기도 있다 */
function Story({ reading, controls = false }: { reading: Reading; controls?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  const [breaks, setBreaks] = useState(controls);
  return (
    <>
      {controls && <Listen say={(slow) => sayKorean(reading.sentences, slow, setNow)} />}
      {controls && (
        <button type="button" aria-pressed={breaks} onClick={() => setBreaks(!breaks)} className={`mx-auto break-keep ${SUB_BUTTON}`}>
          {breaks ? "∨ 쉬는 곳 숨기기" : "∨ 쉬는 곳 보기"}
        </button>
      )}
      <div className="flex flex-col gap-1">
        {reading.sentences.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => sayKorean([s], false, (n) => setNow(n === null ? null : i))}
            className={`break-keep rounded-xl px-3 py-2 text-left text-[clamp(19px,5vw,23px)] leading-relaxed text-[var(--ink)] hover:bg-[var(--surface-soft)] ${now === i ? "bg-[var(--prime-tint)]" : ""}`}
          >
            {breaks
              ? reading.phrased[i].split(" / ").map((part, n) => (
                  <span key={n}>
                    {n > 0 && <span aria-hidden="true" className="mx-0.5 font-bold text-[var(--prime)]">∨ </span>}
                    {part}{" "}
                  </span>
                ))
              : s}
          </button>
        ))}
      </div>
    </>
  );
}

function QuestionCard({ question: q, sentences, last, onNext }: { question: ReadingQuestion; sentences: string[]; last: boolean; onNext: (firstTry: boolean) => void }) {
  const [options] = useState(() => shuffle([q.answer, ...q.wrong]));
  const [wrong, setWrong] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const over = ok || wrong.length >= SHOW_AFTER;

  useEffect(() => {
    sayKorean([q.ask]);
    return stopKorean;
  }, [q]);

  const answer = (given: string) => {
    if (given === q.answer) {
      stopKorean();
      playCorrect();
      setOk(true);
      return;
    }
    setWrong([...wrong, given]);
    // 답을 말해 주지 않고, 답이 있는 문장을 읽어 준다.
    sayKorean(q.at.map((i) => sentences[i]));
  };

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="break-keep text-center text-[clamp(20px,5.4vw,25px)] font-bold leading-snug text-[var(--ink)]">{q.ask}</p>
      <button type="button" onClick={() => sayKorean([q.ask])} className={`mx-auto ${SUB_BUTTON}`}>
        🔊 문제 듣기
      </button>
      <div className="grid gap-2.5">
        {options.map((o) => {
          const right = over && o === q.answer;
          return (
            <button
              key={o}
              type="button"
              disabled={over || wrong.includes(o)}
              onClick={() => answer(o)}
              className={`min-h-14 break-keep rounded-2xl border-2 px-4 py-3 text-left text-lg font-semibold text-[var(--ink)] ${right ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]" : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)] disabled:opacity-40"}`}
            >
              {right && "✅ "}
              {o}
            </button>
          );
        })}
      </div>
      <div role="status" className="flex min-h-7 flex-col gap-2 break-keep text-center text-[var(--ink)]">
        {(ok || wrong.length > 0) && <p className="font-bold">{ok ? (wrong.length ? "맞았어요! 다시 읽고 찾아냈어요 🎉" : "맞았어요! 🎉") : over ? "답은 이거예요. 글에서 함께 찾아봐요." : "괜찮아요. 이 문장을 다시 읽어 봐요."}</p>}
        {wrong.length > 0 && (
          <div className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-left text-lg leading-relaxed">
            {q.at.map((i) => (
              <p key={i}>📖 {sentences[i]}</p>
            ))}
          </div>
        )}
      </div>
      {over && (
        <button type="button" onClick={() => onNext(ok && wrong.length === 0)} className={MAIN_BUTTON}>
          {last ? "다 풀었어요!" : "다음 문제"}
        </button>
      )}
    </div>
  );
}
