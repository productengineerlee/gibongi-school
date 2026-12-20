"use client";

import Link from "next/link";
import { useState } from "react";
import { findTopic, plainText, type Sokdam } from "@/content/sokdam";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { MIX_UNLOCK, learnedTopics, useDoneSets } from "@/lib/sokdam/progress";
import { makeQuiz, type QuizMode, type QuizQuestion } from "@/lib/sokdam/quiz";
import { ProverbLine, SpeakButton } from "./SokdamParts";

const COUNTS = [3, 5, 10] as const;

type Answer = { q: QuizQuestion; picked: string };

/**
 * 주제별 퀴즈(topicId 있음) 또는 종합퀴즈(배운 주제를 모두 섞음).
 * 점수는 저장하지 않고 이번 판에서만 보여 준다.
 */
export function SokdamQuiz({ topicId }: { topicId?: string }) {
  const done = useDoneSets();
  const topic = topicId ? findTopic(topicId) : undefined;
  const learned = learnedTopics(done);
  const pool: Sokdam[] = topic ? topic.items : learned.flatMap((t) => t.items);
  const backHref = topic ? `/sokdam/${topic.id}` : "/sokdam";

  const [mode, setMode] = useState<QuizMode>("basic");
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);

  if (!topic && learned.length < MIX_UNLOCK) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
        <p className="text-[var(--ink-soft)]">종합퀴즈는 주제를 {MIX_UNLOCK}개 이상 다 배우면 열려요. 지금 배운 주제는 {learned.length}개예요.</p>
        <Link href="/sokdam" className="w-fit rounded-xl bg-[var(--prime)] px-5 py-3 font-semibold text-[var(--surface)]">
          주제 배우러 가기
        </Link>
      </div>
    );
  }

  const start = (count: number) => {
    stopSpeaking();
    setQuestions(makeQuiz(pool, count, mode));
    setIndex(0);
    setPicked(null);
    setAnswers([]);
  };

  // 1) 문제 수 고르기
  if (!questions) {
    return (
      <div className="flex flex-col gap-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-[var(--ink-soft)]">문제 종류</p>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ["basic", "기본", "빈칸 · 뜻 · 상황"],
                ["deep", "심화", "사자성어 · 영어 · 한자"],
              ] as const
            ).map(([m, label, sub]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex flex-col items-center gap-0.5 rounded-2xl border-2 p-4 ${mode === m ? "border-[var(--prime)] bg-[var(--prime-tint)]" : "border-[var(--border)]"}`}
              >
                <span className="font-display text-lg font-bold text-[var(--ink)]">{label}</span>
                <span className="text-xs text-[var(--ink-soft)]">{sub}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-[var(--ink-soft)]">몇 문제 풀까요?</p>
          <div className="grid grid-cols-3 gap-3">
            {COUNTS.map((n) => (
              <button key={n} type="button" onClick={() => start(n)} className="rounded-2xl bg-[var(--prime)] py-5 font-display text-2xl font-bold text-[var(--surface)]">
                {n}문제
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 3) 결과
  if (index >= questions.length) {
    const correct = answers.filter((a) => a.picked === a.q.answer).length;
    const wrong = answers.filter((a) => a.picked !== a.q.answer);
    const perfect = correct === questions.length;
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow)]">
          <span className="text-6xl" aria-hidden="true">
            {perfect ? "🏆" : correct >= questions.length / 2 ? "🌟" : "💪"}
          </span>
          <p className="font-display text-3xl font-bold text-[var(--ink)]">
            {questions.length}문제 중 {correct}개 맞혔어요!
          </p>
          <p className="text-2xl" aria-label={`별 ${correct}개`}>
            {"⭐".repeat(correct)}
          </p>
          <p className="text-[var(--ink-soft)]">{perfect ? "모두 맞혔어요. 속담 박사!" : "틀린 속담을 한 번 더 읽어 볼까요?"}</p>
        </div>
        {wrong.length > 0 && (
          <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">다시 읽어 볼 속담</h2>
            {wrong.map((a, i) => (
              <div key={i} className="rounded-xl bg-[var(--surface-soft)] p-3">
                <p className="font-display text-[17px] font-bold text-[var(--ink)]">{plainText(a.q.item)}</p>
                <p className="mt-1 text-sm text-[var(--ink-soft)]">{a.q.item.meaning}</p>
              </div>
            ))}
          </section>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setQuestions(null)} className="rounded-xl bg-[var(--prime)] px-5 py-3 font-semibold text-[var(--surface)]">
            다시 풀기
          </button>
          <Link href={backHref} className="rounded-xl border border-[var(--border)] px-5 py-3 font-semibold text-[var(--ink-soft)]">
            {topic ? "카드 다시 보기" : "속담 홈으로"}
          </Link>
        </div>
      </div>
    );
  }

  // 2) 문제 풀기
  const q = questions[index];
  const answered = picked !== null;
  const correctSoFar = answers.filter((a) => a.picked === a.q.answer).length;

  const choose = (c: string) => {
    if (answered) return;
    setPicked(c);
    setAnswers((a) => [...a, { q, picked: c }]);
    const ok = c === q.answer;
    speak(ok ? `정답이야! ${plainText(q.item)}` : `아쉬워. 정답은 ${q.answer}. ${plainText(q.item)}`);
  };
  const next = () => {
    stopSpeaking();
    setPicked(null);
    setIndex((i) => i + 1);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-center justify-between text-sm font-semibold text-[var(--ink-soft)]">
          <span>
            {index + 1} / {questions.length} · {mode === "deep" ? "심화" : "기본"}
          </span>
          <span>⭐ {correctSoFar}</span>
        </div>
        <div className="mt-1.5 h-2.5 rounded-full bg-[var(--surface-soft)]">
          <div className="h-2.5 rounded-full bg-[var(--prime)] transition-all" style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
        <p className="text-sm font-bold text-[var(--composite)]">{q.ask}</p>
        {q.big && <p className="font-display text-[clamp(34px,8vw,52px)] font-bold leading-tight text-[var(--ink)]">{q.big}</p>}
        {q.kind === "blank" ? (
          <ProverbLine text={q.body} reveal={answered} />
        ) : q.kind === "english" ? (
          <p className="font-display text-[22px] font-bold text-[var(--ink)]">&ldquo;{q.body}&rdquo;</p>
        ) : (
          <p className={`leading-relaxed text-[var(--ink)] ${q.kind === "meaning" ? "font-display text-[22px] font-bold" : "text-[17px]"}`}>{q.body}</p>
        )}
        {q.kind !== "english" && q.kind !== "hanja" && (
          <div>
            <SpeakButton onClick={() => speak(`${q.body.replace(/\[[^\]]+\]/g, "무엇")}. ${q.ask}`)} label="🔊 문제 듣기" />
          </div>
        )}
      </div>

      <div className="grid gap-2.5">
        {q.choices.map((c, i) => {
          const isAnswer = c === q.answer;
          const isPicked = c === picked;
          const tone = !answered
            ? "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)]"
            : isAnswer
              ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]"
              : isPicked
                ? "border-[#E0483F] bg-[rgba(224,72,63,0.10)]"
                : "border-[var(--border)] bg-[var(--surface)] opacity-60";
          return (
            <button key={i} type="button" disabled={answered} onClick={() => choose(c)} className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[17px] font-semibold text-[var(--ink)] ${tone}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-soft)] text-sm font-bold text-[var(--ink-soft)]">
                {answered && isAnswer ? "✓" : answered && isPicked ? "✗" : i + 1}
              </span>
              <span>{c}</span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="flex flex-col gap-3 rounded-2xl bg-[var(--prime-tint)] p-4">
          <p className="font-display text-xl font-bold text-[var(--ink)]">{picked === q.answer ? "정답이에요! 🎉" : "아쉬워요! 정답을 확인해요."}</p>
          <p className="font-display text-[17px] font-bold text-[var(--ink)]">{plainText(q.item)}</p>
          <p className="text-[15px] leading-relaxed text-[var(--ink-soft)]">{q.item.meaning}</p>
          <button type="button" onClick={next} className="rounded-xl bg-[var(--prime)] py-3.5 font-semibold text-[var(--surface)]">
            {index + 1 === questions.length ? "결과 보기" : "다음 문제 →"}
          </button>
        </div>
      )}
    </div>
  );
}
