"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import { TilePicker } from "@/components/english/TilePicker";
import { BASE_LESSONS, clueText, type BaseItem, type BaseRead } from "@/content/korean/base";
import { KOREAN_STEPS, type KoreanWord } from "@/content/korean/words";
import { answerCheck, CHECK_BASE, startCheck, type CheckResult, type CheckState } from "@/lib/korean/check";
import { makeQuestion } from "@/lib/korean/plan";
import { saveStart } from "@/lib/korean/progress";
import { sayKorean, sayWordAndSentence, stopKorean } from "@/lib/korean/voice";
import { shuffle } from "@/lib/review";
import { PictureChoices, SyllableChoices } from "./BaseParts";
import { Listen, Sentence } from "./KoreanParts";

type Question =
  | { kind: "listen"; item: BaseItem; options: string[] }
  | { kind: "read"; item: BaseRead; options: BaseRead[] }
  | { kind: "word"; word: KoreanWord; tiles: string[] };

/** picks: 이번에 쓸 단계별 낱말 차례 (다시 찾을 때마다 달라진다) */
function questionOf(s: CheckState, picks: KoreanWord[][]): Question {
  const nth = s.hit + s.miss;
  if (s.at.kind === "word") {
    const word = picks[s.at.step - 1][nth];
    return { kind: "word", word, tiles: makeQuestion(word, "spell").options };
  }
  const [no, kind, what] = CHECK_BASE[s.at.group].questions[nth];
  const lesson = BASE_LESSONS[no - 1];
  if (kind === "read") return { kind, item: lesson.reads.find((r) => r.word === what)!, options: shuffle(lesson.reads) };
  const item = lesson.items.find((i) => i.syllable === what)!;
  return { kind, item, options: shuffle([item.syllable, ...item.others]) };
}

type Run = { state: CheckState; picks: KoreanWord[][]; question: Question; count: number };

/** 시작 단계 찾기. 맞았는지 틀렸는지는 알려 주지 않고 다음 문제로 넘어간다. 규칙은 lib/korean/check.ts */
export function StartCheck() {
  const [run, setRun] = useState<Run | null>(null);
  const result = run?.state.result;

  if (!run) {
    return (
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <p className="text-center text-6xl" aria-hidden="true">🧭</p>
        <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">나에게 맞는 시작 단계를 찾아요</p>
        <ul className="flex flex-col gap-2 break-keep text-[17px] text-[var(--ink)]">
          <li>🔊 소리가 나와요. 소리를 켜 주세요.</li>
          <li>🙂 시험이 아니에요. 틀려도 괜찮아요.</li>
          <li>🤔 모르면 ‘모르겠어요’를 눌러요.</li>
        </ul>
        <p className="break-keep text-sm text-[var(--ink-soft)]">옆에서 도와주지 않아야 꼭 맞는 단계를 찾을 수 있어요.</p>
        <button
          type="button"
          onClick={() => {
            const state = startCheck();
            const picks = KOREAN_STEPS.map((st) => shuffle(st.words));
            setRun({ state, picks, question: questionOf(state, picks), count: 1 });
          }}
          className={MAIN_BUTTON}
        >
          시작하기
        </button>
      </div>
    );
  }
  if (result) return <Result result={result} />;

  return (
    <CheckCard
      key={run.count}
      question={run.question}
      count={run.count}
      onAnswer={(ok) => {
        stopKorean();
        window.scrollTo({ top: 0 });
        const state = answerCheck(run.state, ok);
        if (state.result) {
          saveStart(state.result);
          setRun({ ...run, state });
        } else setRun({ ...run, state, question: questionOf(state, run.picks), count: run.count + 1 });
      }}
    />
  );
}

function CheckCard({ question: q, count, onAnswer }: { question: Question; count: number; onAnswer: (ok: boolean) => void }) {
  const say = (slow = false) => {
    if (q.kind === "listen") sayKorean([clueText(q.item)], slow);
    else if (q.kind === "word") sayWordAndSentence(q.word, slow);
  };
  useEffect(() => {
    if (q.kind === "listen") sayKorean([clueText(q.item)]);
    else if (q.kind === "word") sayWordAndSentence(q.word);
    return stopKorean;
  }, [q]);

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="text-sm font-semibold text-[var(--ink-soft)]">{count}번째 문제</p>
      <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">
        {q.kind === "listen" ? "잘 듣고 글자를 골라요" : q.kind === "read" ? "읽고 그림을 골라요" : "잘 듣고 글자를 차례로 놓아요"}
      </p>
      {q.kind !== "read" && <Listen say={say} />}
      {q.kind === "listen" && <SyllableChoices options={q.options} onPick={(c) => onAnswer(c === q.item.syllable)} />}
      {q.kind === "read" && (
        <>
          <p className="break-keep text-center text-[clamp(52px,16vw,76px)] font-bold leading-tight text-[var(--ink)]">{q.item.word}</p>
          <PictureChoices options={q.options} onPick={(w) => onAnswer(w === q.item.word)} />
        </>
      )}
      {q.kind === "word" && (
        <>
          <p className="break-keep text-center text-[var(--ink-soft)]">{q.word.meaning}</p>
          <Sentence word={q.word} blank />
          <TilePicker lang="ko" tiles={q.tiles} slots={q.word.word.length} disabled={false} onSubmit={(p) => onAnswer(p.join("") === q.word.word)} />
        </>
      )}
      <button type="button" onClick={() => onAnswer(false)} className={SUB_BUTTON}>
        🤔 모르겠어요
      </button>
    </div>
  );
}

function Result({ result: { base, step } }: { result: CheckResult }) {
  return (
    <div className={`flex flex-col items-center gap-4 text-center ${CARD}`}>
      <span className="text-6xl" aria-hidden="true">🚩</span>
      <p className="text-[var(--ink-soft)]">끝까지 잘했어요! 여기부터 시작해요</p>
      <p className="font-display break-keep text-2xl font-bold text-[var(--ink)]">
        {base ? `한글 기초 ${base} · ${BASE_LESSONS[base - 1].title}` : `낱말 ${step}단계 · ${KOREAN_STEPS[step - 1].title}`}
      </p>
      <p className="break-keep text-[var(--ink-soft)]">
        {base ? "하루에 한 차시씩 배우고, 다 배우면 낱말 공부로 이어져요." : step > 1 ? "앞 단계 낱말은 뒤 단계를 다 배운 다음에 나와요." : "쉬운 낱말부터 차근차근 배워요."}
      </p>
      <Link href="/korean/today" className={`w-full ${MAIN_BUTTON}`}>오늘의 공부 하러 가기</Link>
      <Link href="/korean" className={`w-full ${SUB_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
