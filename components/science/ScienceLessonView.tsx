"use client";

import Link from "next/link";
import { useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, StepBar, SUB_BUTTON } from "@/components/english/EnglishParts";
import { Rich } from "@/components/math/Rich";
import type { ScienceLesson } from "@/content/science/types";
import { nextScience } from "@/content/science";
import { markAttend } from "@/lib/attend/store";
import { canListen } from "@/lib/ox/listen";
import { saveLesson, saveMic, saveThink, useScience } from "@/lib/science/progress";
import type { Thought } from "@/lib/science/think";
import { CupLab } from "./CupLab";
import { DryLab } from "./DryLab";
import { FormsLab } from "./FormsLab";
import { FreezeLab } from "./FreezeLab";
import { HomeTry, MicAsk, TwoThoughts } from "./ScienceParts";
import { ScienceQuizView } from "./ScienceQuizView";
import { StillLab } from "./StillLab";
import { ThinkStep } from "./ThinkStep";

const LABS = { forms: FormsLab, freeze: FreezeLab, dry: DryLab, cup: CupLab, still: StillLab };
const STEPS = ["예상하기", "처음 생각", "해 보기", "나중 생각", "견주기", "정리", "확인 문제"] as const;
type Step = (typeof STEPS)[number] | "마이크" | "끝";

/** 과학 한 차시: 예상 → 처음 생각 → 해 보기 → 나중 생각 → 견주기 → 정리 → 확인 문제 → 출석 도장 */
export function ScienceLessonView({ lesson }: { lesson: ScienceLesson }) {
  const { mic } = useScience();
  const [step, setStep] = useState<Step>("예상하기");
  const [guess, setGuess] = useState<string | null>(null);
  const [before, setBefore] = useState<Thought | null>(null);
  const [after, setAfter] = useState<Thought | null>(null);
  const [seen, setSeen] = useState(false);
  const [changed, setChanged] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const Lab = LABS[lesson.lab];
  const following = nextScience(lesson.id);

  const go = (next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };
  const again = () => {
    setGuess(null);
    setBefore(null);
    setAfter(null);
    setSeen(false);
    setChanged(null);
    go("예상하기");
  };

  if (step === "마이크") {
    return (
      <MicAsk
        onChoose={(on) => {
          saveMic(on);
          go("처음 생각");
        }}
      />
    );
  }
  if (step === "확인 문제") {
    return (
      <ScienceQuizView
        quizzes={lesson.quizzes}
        onDone={(n) => {
          saveLesson(lesson.id, n);
          markAttend();
          setScore(n);
          go("끝");
        }}
      />
    );
  }
  if (step === "끝") {
    return (
      <div className="flex flex-col gap-4">
        <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
          <span className="text-6xl" aria-hidden="true">{lesson.emoji}</span>
          <p className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{lesson.title} · 다 했어요!</p>
          <p className="break-keep text-[var(--ink-soft)]">{lesson.quizzes.length}문제 중 {score}문제를 한 번에 맞혔어요. 내 생각은 생각 공책에 모였어요.</p>
        </div>
        <AttendNudge />
        <HomeTry home={lesson.home} />
        <button type="button" onClick={again} className={SUB_BUTTON}>🔄 한 번 더 하기</button>
        {following && <Link href={`/science/${following.id}`} className={`break-keep text-center ${MAIN_BUTTON}`}>다음 차시: {following.title}</Link>}
        <Link href="/science" className={`text-center ${following ? SUB_BUTTON : MAIN_BUTTON}`}>과학 홈으로</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <StepBar title={step} now={STEPS.indexOf(step)} total={STEPS.length} />
      {step === "예상하기" && (
        <div className={`flex flex-col gap-4 ${CARD}`}>
          <p className="break-keep rounded-2xl bg-[var(--surface-soft)] p-4 text-[17px] leading-relaxed text-[var(--ink)]">{lesson.guess.scene}</p>
          <h2 className="font-display break-keep text-2xl font-bold leading-snug text-[var(--ink)]">{lesson.guess.ask}</h2>
          <div role="group" aria-label="예상 고르기" className="flex flex-col gap-2">
            {lesson.guess.choices.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={guess === c}
                onClick={() => setGuess(c)}
                className={`min-h-12 break-keep rounded-xl border-2 px-4 py-3 text-left text-[17px] text-[var(--ink)] ${guess === c ? "border-[var(--prime)] bg-[var(--prime-tint)] font-semibold" : "border-[var(--border)]"}`}
              >
                {c}
              </button>
            ))}
          </div>
          <p className="break-keep text-[15px] text-[var(--ink-soft)]">예상이 달라도 괜찮아요. 과학자도 먼저 예상하고 확인해요.</p>
          <button type="button" disabled={!guess} onClick={() => go(mic === null && canListen() ? "마이크" : "처음 생각")} className={MAIN_BUTTON}>다음</button>
        </div>
      )}
      {step === "처음 생각" && (
        <ThinkStep
          key="before"
          ask={lesson.before}
          mic={mic === 1}
          onDone={(t) => {
            setBefore(t);
            go("해 보기");
          }}
        />
      )}
      {step === "해 보기" && (
        <div className={`flex flex-col gap-4 ${CARD}`}>
          <h2 className="font-display break-keep text-2xl font-bold text-[var(--ink)]">🖐️ {lesson.labTitle}</h2>
          <p className="break-keep text-[17px] leading-relaxed text-[var(--ink-soft)]">{lesson.labGuide}</p>
          <Lab onSeen={() => setSeen(true)} />
          <button type="button" disabled={!seen} onClick={() => go("나중 생각")} className={MAIN_BUTTON}>다 봤어요</button>
        </div>
      )}
      {step === "나중 생각" && (
        <ThinkStep
          key="after"
          ask={lesson.after}
          mic={mic === 1}
          onDone={(t) => {
            setAfter(t);
            if (before) saveThink(lesson.id, before, t);
            go("견주기");
          }}
        />
      )}
      {step === "견주기" && before && after && (
        <div className={`flex flex-col gap-4 ${CARD}`}>
          <h2 className="font-display break-keep text-2xl font-bold text-[var(--ink)]">내 생각이 바뀌었나요?</h2>
          <TwoThoughts before={before} after={after} />
          <div className="grid grid-cols-2 gap-2">
            {([["바뀌었어요", true], ["그대로예요", false]] as const).map(([name, v]) => (
              <button
                key={name}
                type="button"
                aria-pressed={changed === v}
                onClick={() => setChanged(v)}
                className={`min-h-12 rounded-xl border-2 font-bold text-[var(--ink)] ${changed === v ? "border-[var(--prime)] bg-[var(--prime-tint)]" : "border-[var(--border)]"}`}
              >
                {name}
              </button>
            ))}
          </div>
          {changed !== null && (
            <p role="status" className="break-keep rounded-2xl bg-[var(--surface-soft)] p-4 text-[17px] leading-relaxed text-[var(--ink)]">
              {changed ? "🌟 새로 알아냈네요! 본 것을 보고 생각을 바꾸는 것이 과학이에요." : "🔍 본 것으로 내 생각을 다시 살펴봤네요! 다음 장에서 정리해 봐요."}
            </p>
          )}
          <button type="button" disabled={changed === null} onClick={() => go("정리")} className={MAIN_BUTTON}>다음</button>
        </div>
      )}
      {step === "정리" && (
        <div className={`flex flex-col gap-4 ${CARD}`}>
          <h2 className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{lesson.emoji} {lesson.title}</h2>
          {lesson.card.body.map((b) => (
            <p key={b} className="break-keep text-[18px] leading-[1.9] text-[var(--ink)]"><Rich>{b}</Rich></p>
          ))}
          <aside aria-label="낱말 풀이" className="flex flex-col gap-3 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-4">
            <h3 className="text-sm font-bold text-[var(--ink-soft)]">🔎 낱말 풀이 · {lesson.card.word.name}</h3>
            <div className="flex flex-wrap items-center gap-2 empty:hidden">
              {lesson.card.word.parts.map(([root, gloss]) => (
                <span key={root} className="flex flex-col items-center rounded-xl border border-[var(--border)] px-3 py-1.5">
                  <span className="font-display text-2xl leading-tight text-[var(--ink)]">{root}</span>
                  <span className="text-xs text-[var(--ink-soft)]">{gloss}</span>
                </span>
              ))}
            </div>
            <p className="break-keep text-[15px] leading-relaxed text-[var(--ink-soft)]">{lesson.card.word.mean}</p>
          </aside>
          <button type="button" onClick={() => go("확인 문제")} className={MAIN_BUTTON}>확인 문제 풀기</button>
        </div>
      )}
    </div>
  );
}
