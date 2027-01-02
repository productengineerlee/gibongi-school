"use client";

import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, StepBar } from "@/components/english/EnglishParts";
import { BASE_LESSONS, clueText, type BaseItem, type BaseLesson, type BaseRead } from "@/content/korean/base";
import { joinSyllable, splitSyllable } from "@/lib/korean/jamo";
import { saveBase } from "@/lib/korean/progress";
import { preloadTexts, sayKorean, stopKorean } from "@/lib/korean/voice";
import { shuffle } from "@/lib/review";
import { playCorrect } from "@/lib/sound";
import { JamoRow, PictureChoices, SyllableChoices, SyllableMaker } from "./BaseParts";
import { Listen } from "./KoreanParts";

/** 이만큼 틀리면 답을 보여 준다 */
const SHOW_AFTER = 2;
/** 앞 차시에서 다시 들어 보는 글자 수 */
const WARM_UP = 3;

type Question = { kind: "listen" | "make"; item: BaseItem; warm?: boolean } | { kind: "read"; item: BaseRead; options: BaseRead[]; warm?: boolean };

const sayItem = (i: BaseItem, slow = false) => sayKorean([clueText(i)], slow);

function makeQuestions(lesson: BaseLesson): Question[] {
  const before = BASE_LESSONS.filter((l) => l.no < lesson.no).flatMap((l) => l.items);
  return [
    ...shuffle(before).slice(0, WARM_UP).map((item): Question => ({ kind: "listen", item, warm: true })),
    ...shuffle(lesson.items).map((item): Question => ({ kind: "listen", item })),
    ...shuffle(lesson.items).map((item): Question => ({ kind: "make", item })),
    ...shuffle(lesson.reads).map((item): Question => ({ kind: "read", item, options: shuffle(lesson.reads) })),
  ];
}

/** 한글 기초 한 차시: 글자 카드 → 듣고 고르기 → 글자 만들기 → 낱말 읽기. 다 하면 기록하고 onDone을 부른다. */
export function BaseLessonView({ lesson, onDone }: { lesson: BaseLesson; onDone: (score: number) => void }) {
  const [card, setCard] = useState(0);
  const [queue, setQueue] = useState<Question[] | null>(null);
  const [first, setFirst] = useState(0);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const item = lesson.items[card];

  useEffect(() => {
    preloadTexts([...lesson.items.map(clueText), ...lesson.reads.map((r) => r.word)]);
    return stopKorean;
  }, [lesson]);
  useEffect(() => {
    if (!queue) sayItem(item);
  }, [item, queue]);

  if (!queue) {
    const last = card + 1 >= lesson.items.length;
    return (
      <div className="flex flex-col gap-4">
        <StepBar title={`한글 기초 ${lesson.no} · ${lesson.title}`} now={card} total={lesson.items.length} />
        <div className={`flex flex-col items-center gap-4 ${CARD}`}>
          <JamoRow syllable={item.syllable} />
          <p className="text-[clamp(88px,26vw,128px)] font-bold leading-none text-[var(--ink)]">{item.syllable}</p>
          <p className="break-keep text-center text-xl text-[var(--ink-soft)]">
            <b className="text-[var(--ink)]">{item.syllable}</b>
            {item.clue.slice(1)} 할 때, {item.syllable}
          </p>
          <Listen say={(slow) => sayItem(item, slow)} />
          <p className="break-keep text-center text-sm text-[var(--ink-soft)]">듣고 따라 말해 봐요 🗣️ 위의 조각을 누르면 이름을 들려줘요</p>
          <button
            type="button"
            onClick={() => {
              if (!last) return setCard(card + 1);
              const qs = makeQuestions(lesson);
              stopKorean();
              setFirst(qs.length);
              setQueue(qs);
              window.scrollTo({ top: 0 });
            }}
            className={`w-full ${MAIN_BUTTON}`}
          >
            {last ? "문제 풀러 가기" : "다음 글자"}
          </button>
        </div>
      </div>
    );
  }

  const q = queue[index];
  return (
    <div className="flex flex-col gap-4">
      <StepBar title={index >= first ? "한 번 더" : q.warm ? "앞에서 배운 글자" : `한글 기초 ${lesson.no}`} now={index} total={queue.length} />
      <QuestionCard
        key={index}
        question={q}
        onFirst={(ok) => {
          if (index >= first) return;
          if (!ok) setQueue([...queue, q]);
          else if (!q.warm) setScore(score + 1);
        }}
        onNext={() => {
          window.scrollTo({ top: 0 });
          if (index + 1 < queue.length) return setIndex(index + 1);
          saveBase(lesson.no, score);
          onDone(score);
        }}
      />
    </div>
  );
}

const TITLES = { listen: "잘 듣고 글자를 골라요", make: "잘 듣고 글자를 만들어요", read: "소리 내어 읽고 그림을 골라요" };

function QuestionCard({ question: q, onFirst, onNext }: { question: Question; onFirst: (ok: boolean) => void; onNext: () => void }) {
  const [options] = useState(() => (q.kind === "read" ? [] : shuffle([q.item.syllable, ...q.item.others])));
  /** 자리마다 고를 조각: 보기 글자에 든 첫소리, 모음, 받침 */
  const [choices] = useState(() => {
    const parts = options.map(splitSyllable);
    return [0, 1, 2].map((i) => [...new Set(parts.map((p) => p[i]))].filter(Boolean)).filter((row) => row.length);
  });
  const blank = () => choices.map((row) => (row.length === 1 ? row[0] : ""));
  const [picked, setPicked] = useState(blank);
  const [wrong, setWrong] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const over = ok || wrong.length >= SHOW_AFTER;
  const answer = q.kind === "read" ? q.item.word : q.item.syllable;
  const say = (slow = false) => (q.kind === "read" ? sayKorean([q.item.word], slow) : sayItem(q.item, slow));

  useEffect(() => {
    // 낱말 읽기는 스스로 읽어 보고 답한 뒤에 들려준다.
    if (q.kind !== "read") sayItem(q.item);
    return stopKorean;
  }, [q]);

  const give = (given: string) => {
    const right = given === answer;
    if (wrong.length === 0) onFirst(right);
    if (right) {
      stopKorean();
      playCorrect();
      setOk(true);
      return;
    }
    setWrong([...wrong, given]);
    setPicked(blank());
    say(true);
  };

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">{TITLES[q.kind]}</p>
      {(q.kind !== "read" || wrong.length > 0 || over) && <Listen say={say} />}
      {(q.kind === "read" || over) && (
        <p className="break-keep text-center text-[clamp(52px,16vw,76px)] font-bold leading-tight text-[var(--ink)]">
          {answer}
          {q.kind === "read" && over && ` ${q.item.emoji}`}
        </p>
      )}
      {over && q.kind !== "read" && <JamoRow syllable={answer} />}
      {!over && q.kind === "listen" && <SyllableChoices options={options} wrong={wrong} onPick={give} />}
      {!over && q.kind === "read" && <PictureChoices options={q.options} wrong={wrong} onPick={give} />}
      {!over && q.kind === "make" && (
        <>
          <SyllableMaker choices={choices} picked={picked} onPick={(slot, jamo) => setPicked((old) => old.map((p, i) => (i === slot ? jamo : p)))} />
          <button type="button" disabled={!picked.every(Boolean)} onClick={() => give(joinSyllable([picked[0], picked[1], picked[2] ?? ""]))} className={MAIN_BUTTON}>
            이거예요!
          </button>
        </>
      )}
      <p role="status" className="min-h-7 break-keep text-center font-bold text-[var(--ink)]">
        {ok ? (wrong.length ? "맞았어요! 다시 해서 해냈어요 🎉" : "맞았어요! 🎉") : over ? "이렇게 읽어요. 같이 읽어 봐요!" : wrong.length ? "괜찮아요, 다시 듣고 해 봐요." : ""}
      </p>
      {over && (
        <button type="button" onClick={onNext} className={MAIN_BUTTON}>
          다음
        </button>
      )}
    </div>
  );
}
