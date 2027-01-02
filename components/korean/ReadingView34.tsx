"use client";

import { useState } from "react";
import { CARD, MAIN_BUTTON, StepBar } from "@/components/english/EnglishParts";
import { placeOf, type Reading34, type ReadingQuestion34 } from "@/content/korean/readings34";
import { saveReading34 } from "@/lib/korean/progress";
import { shuffle } from "@/lib/review";
import { playCorrect } from "@/lib/sound";

/** 이만큼 틀리면 답을 보여 준다 */
const SHOW_AFTER = 2;
const NTH = ["첫째", "둘째", "셋째"];
const OPTION = "min-h-14 break-keep rounded-2xl border-2 px-4 py-3 text-left text-lg font-semibold text-[var(--ink)]";

/**
 * 3·4학년 글 한 편: 제목과 첫 문장으로 내용 짐작하기 → 스스로 읽기 → 문제 넷.
 * 스스로 읽는 힘이 목표라 소리로 읽어 주지 않는다. 문제를 다 풀면 기록하고 onDone을 부른다.
 */
export function ReadingView34({ reading, onDone }: { reading: Reading34; onDone: (score: number) => void }) {
  const [guess, setGuess] = useState<string | null>(null);
  const [step, setStep] = useState(-1);
  const [score, setScore] = useState(0);
  const total = reading.questions.length;
  const poem = reading.kind === "시";

  const title = (
    <div className="flex flex-col items-center gap-1 text-center">
      <span className="text-5xl" aria-hidden="true">{reading.emoji}</span>
      <span className="text-sm text-[var(--ink-soft)]">{reading.kind}</span>
      <h2 className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{reading.title}</h2>
    </div>
  );

  if (guess === null) {
    return (
      <div className={`flex flex-col gap-4 ${CARD}`}>
        {title}
        <p className="break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-4 text-center text-[clamp(19px,5vw,23px)] font-semibold leading-relaxed text-[var(--ink)]">
          {poem ? reading.paragraphs[0].slice(0, 2).join(" ") : reading.paragraphs[0][0]} …
        </p>
        <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">어떤 내용이 나올 것 같나요?</p>
        <p className="-mt-3 break-keep text-center text-sm text-[var(--ink-soft)]">맞고 틀림은 없어요. 내 생각과 가까운 것을 골라요.</p>
        <div className="grid gap-2.5">
          {reading.guesses.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGuess(g);
                window.scrollTo({ top: 0 });
              }}
              className={`${OPTION} border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)]`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (step < 0) {
    return (
      <div className={`flex flex-col gap-5 ${CARD}`}>
        {title}
        <p className="break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-center text-[var(--ink-soft)]">🔎 내 짐작: {guess}. 읽으면서 확인해 봐요.</p>
        <Passage reading={reading} />
        <button
          type="button"
          onClick={() => {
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
        reading={reading}
        question={reading.questions[step]}
        last={step + 1 >= total}
        onNext={(ok) => {
          const now = score + (ok ? 1 : 0);
          setScore(now);
          if (step + 1 < total) {
            setStep(step + 1);
            window.scrollTo({ top: 0 });
            return;
          }
          saveReading34(reading.id, now);
          onDone(now);
        }}
      />
      <section className={`flex flex-col gap-4 ${CARD}`}>
        <h3 className="font-bold text-[var(--ink)]">📖 글 다시 보기</h3>
        <Passage reading={reading} numbered />
      </section>
    </div>
  );
}

/** 글. numbered면 문제에서 말하는 ‘둘째 문단’을 찾기 쉽게 차례를 붙인다 */
function Passage({ reading, numbered = false }: { reading: Reading34; numbered?: boolean }) {
  const poem = reading.kind === "시";
  return (
    <div className="flex flex-col gap-5 text-[clamp(18px,4.8vw,21px)] leading-[1.9] text-[var(--ink)]">
      {reading.paragraphs.map((lines, i) => (
        <div key={i}>
          {numbered && !poem && <p className="text-sm font-semibold leading-normal text-[var(--prime)]">{NTH[i]} 문단</p>}
          {poem ? (
            <p className="break-keep text-center">
              {lines.map((l) => (
                <span key={l} className="block">{l}</span>
              ))}
            </p>
          ) : (
            <p className="break-keep indent-[1em]">{lines.join(" ")}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function QuestionCard({ reading, question: q, last, onNext }: { reading: Reading34; question: ReadingQuestion34; last: boolean; onNext: (firstTry: boolean) => void }) {
  const [options] = useState(() => shuffle([q.answer, ...q.wrong]));
  const [wrong, setWrong] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const over = ok || wrong.length >= SHOW_AFTER;
  const unit = reading.kind === "시" ? "연" : "문단";

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="break-keep text-center text-[clamp(20px,5.4vw,25px)] font-bold leading-snug text-[var(--ink)]">{q.ask}</p>
      <div className="grid gap-2.5">
        {options.map((o) => {
          const right = over && o === q.answer;
          return (
            <button
              key={o}
              type="button"
              disabled={over || wrong.includes(o)}
              onClick={() => {
                if (o !== q.answer) return setWrong([...wrong, o]);
                playCorrect();
                setOk(true);
              }}
              className={`${OPTION} ${right ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]" : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)] disabled:opacity-40"}`}
            >
              {right && "✅ "}
              {o}
            </button>
          );
        })}
      </div>
      <div role="status" className="flex min-h-7 flex-col gap-2 break-keep text-center text-[var(--ink)]">
        {(ok || wrong.length > 0) && <p className="font-bold">{ok ? (wrong.length ? "맞았어요! 다시 읽고 찾아냈어요 🎉" : "맞았어요! 🎉") : over ? "답은 이거예요. 글에서 함께 찾아봐요." : "괜찮아요. 이 부분을 다시 읽어 봐요."}</p>}
        {over && <p className="leading-relaxed">{q.why}</p>}
        {wrong.length > 0 && (
          <div className="flex flex-col gap-2 rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-left text-[17px] leading-relaxed">
            {q.at.map((at) => {
              const { paragraph, text } = placeOf(reading, at);
              return (
                <p key={at}>
                  <span className="block text-sm font-semibold text-[var(--prime)]">📖 {NTH[paragraph - 1]} {unit}</span>
                  {text}
                </p>
              );
            })}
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
