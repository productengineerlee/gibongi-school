"use client";

import { useState } from "react";
import { CARD, MAIN_BUTTON, StepBar } from "@/components/english/EnglishParts";
import type { ScienceQuiz } from "@/content/science/types";
import { shuffle } from "@/lib/review";

/** 확인 문제: 처음 틀리면 짚어 주고, 두 번 틀리면 답과 까닭을 보여 준다. 한 번에 맞힌 수를 돌려준다. */
export function ScienceQuizView({ quizzes, onDone }: { quizzes: ScienceQuiz[]; onDone: (score: number) => void }) {
  const [mixed] = useState(() => quizzes.map((q) => shuffle(q.choices)));
  const [no, setNo] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [right, setRight] = useState(false);
  const [score, setScore] = useState(0);
  const q = quizzes[no];
  const over = right || wrong.length >= 2;

  function answer(c: string) {
    if (c !== q.choices[0]) return setWrong([...wrong, c]);
    setRight(true);
    if (wrong.length === 0) setScore(score + 1);
  }
  function next() {
    if (no + 1 >= quizzes.length) return onDone(score);
    setNo(no + 1);
    setWrong([]);
    setRight(false);
  }

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <StepBar title="확인 문제" now={no} total={quizzes.length} />
      <h2 className="font-display break-keep text-xl font-bold leading-snug text-[var(--ink)]">{q.q}</h2>
      <div className="flex flex-col gap-2">
        {mixed[no].map((c) => {
          const good = over && c === q.choices[0];
          const bad = wrong.includes(c);
          return (
            <button
              key={c}
              type="button"
              disabled={over || bad}
              onClick={() => answer(c)}
              className={`min-h-12 break-keep rounded-xl border-2 px-4 py-3 text-left text-[17px] text-[var(--ink)] ${good ? "border-[var(--prime)] bg-[var(--prime-tint)] font-semibold" : "border-[var(--border)]"} ${bad ? "opacity-45" : ""}`}
            >
              {good ? "✅ " : ""}
              {c}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="flex flex-col gap-3">
        {!over && wrong.length === 1 && <p className="break-keep rounded-2xl bg-[var(--surface-soft)] p-4 leading-relaxed text-[var(--ink)]">🔎 {q.hint}</p>}
        {over && (
          <p className="break-keep rounded-2xl bg-[var(--surface-soft)] p-4 leading-relaxed text-[var(--ink)]">
            <b>{right ? "맞았어요! " : "답을 함께 봐요. "}</b>
            {q.why}
          </p>
        )}
      </div>
      {over && <button type="button" onClick={next} className={MAIN_BUTTON}>{no + 1 >= quizzes.length ? "마치기" : "다음 문제"}</button>}
    </div>
  );
}
