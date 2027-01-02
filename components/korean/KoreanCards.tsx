"use client";

import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, StepBar } from "@/components/english/EnglishParts";
import { TilePicker } from "@/components/english/TilePicker";
import { plainSentence, type KoreanWord } from "@/content/korean/words";
import { dictationTiles, makeQuestion, type QuizKind } from "@/lib/korean/plan";
import { saySentence, sayWordAndSentence, stopKorean } from "@/lib/korean/voice";
import { playCorrect } from "@/lib/sound";
import { Listen, Sentence } from "./KoreanParts";

/** 이만큼 틀리면 답을 보여 준다 */
const SHOW_AFTER = 2;

/** 새 낱말 카드를 한 장씩: 글자 → 뜻 → 문장 → 소리 */
export function WordCards({ title, words, onDone }: { title: string; words: KoreanWord[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const word = words[index];
  useEffect(() => {
    sayWordAndSentence(word);
    return stopKorean;
  }, [word]);

  return (
    <div className="flex flex-col gap-4">
      <StepBar title={title} now={index} total={words.length} />
      <div className={`flex flex-col items-center gap-4 ${CARD}`}>
        <p className="break-keep text-center text-[clamp(40px,12vw,60px)] font-bold leading-tight text-[var(--ink)]">{word.word}</p>
        {word.sound !== word.word && <p className="-mt-3 text-[var(--ink-soft)]">소리는 [{word.sound}]</p>}
        <p className="break-keep text-center text-lg text-[var(--ink-soft)]">{word.meaning}</p>
        <Sentence word={word} />
        <Listen say={(slow) => sayWordAndSentence(word, slow)} />
        {word.tip && <p className="break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-center leading-relaxed text-[var(--ink)]">💡 {word.tip}</p>}
        <button type="button" onClick={() => (index + 1 >= words.length ? onDone() : setIndex(index + 1))} className={`w-full ${MAIN_BUTTON}`}>
          {index + 1 >= words.length ? "글자 맞추러 가기" : "다음 낱말"}
        </button>
      </div>
    </div>
  );
}

export type QuizItem = { word: KoreanWord; kind: QuizKind };

/** 낱말 문제. 틀린 문제는 끝에 한 번 더 나온다. onFirst는 낱말마다 첫 답에만 부른다. */
export function WordQuiz({ title, items, onFirst, onDone }: { title: string; items: QuizItem[]; onFirst: (word: KoreanWord, ok: boolean) => void; onDone: () => void }) {
  const [queue, setQueue] = useState(items);
  const [index, setIndex] = useState(0);
  const { word, kind } = queue[index];
  return (
    <div className="flex flex-col gap-4">
      <StepBar title={index < items.length ? title : `${title} · 한 번 더`} now={index} total={queue.length} />
      <QuestionCard
        key={index}
        word={word}
        kind={kind}
        onFirst={(ok) => {
          if (index >= items.length) return;
          onFirst(word, ok);
          if (!ok) setQueue([...queue, queue[index]]);
        }}
        onNext={() => (index + 1 >= queue.length ? onDone() : setIndex(index + 1))}
      />
    </div>
  );
}

function QuestionCard({ word, kind, onFirst, onNext }: { word: KoreanWord; kind: QuizKind; onFirst: (ok: boolean) => void; onNext: () => void }) {
  const [q] = useState(() => makeQuestion(word, kind));
  const [wrong, setWrong] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const over = ok || wrong.length >= SHOW_AFTER;

  useEffect(() => {
    // 빈칸 문제는 답이 소리로 나오므로 맞힌 뒤에 들려준다.
    if (kind === "spell") sayWordAndSentence(word);
    return stopKorean;
  }, [word, kind]);

  const answer = (given: string) => {
    const right = given === q.answer;
    if (wrong.length === 0) onFirst(right);
    if (right) {
      stopKorean();
      playCorrect();
      setOk(true);
      return;
    }
    setWrong([...wrong, given]);
    if (kind === "spell" || wrong.length + 1 >= SHOW_AFTER) sayWordAndSentence(word, true);
  };

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">{kind === "spell" ? "잘 듣고 글자를 차례로 놓아요" : "빈칸에 들어갈 말을 골라요"}</p>
      <p className="break-keep text-center text-[var(--ink-soft)]">{word.meaning}</p>
      <Sentence word={word} blank={!over} />
      {(kind === "spell" || over) && <Listen say={(slow) => sayWordAndSentence(word, slow)} />}
      {over ? (
        <p className="break-keep text-center text-[clamp(34px,10vw,48px)] font-bold text-[var(--ink)]">{word.word}</p>
      ) : kind === "spell" ? (
        <TilePicker key={wrong.length} lang="ko" tiles={q.options} slots={word.word.length} disabled={false} onSubmit={(p) => answer(p.join(""))} />
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {q.options.map((o) => (
            <button
              key={o}
              type="button"
              disabled={wrong.includes(o)}
              onClick={() => answer(o)}
              className="min-h-14 break-keep rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-xl font-bold text-[var(--ink)] hover:border-[var(--prime)] disabled:opacity-30"
            >
              {o}
            </button>
          ))}
        </div>
      )}
      <div role="status" className="flex min-h-7 flex-col gap-2 break-keep text-center text-[var(--ink)]">
        {(ok || wrong.length > 0) && <p className="font-bold">{ok ? (wrong.length ? "맞았어요! 다시 해서 해냈어요 🎉" : "맞았어요! 🎉") : over ? "이렇게 써요. 같이 읽어 봐요!" : "괜찮아요, 한 번 더 해 봐요."}</p>}
        {wrong.length > 0 && word.tip && <p className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3 leading-relaxed">💡 {word.tip}</p>}
      </div>
      {over && (
        <button type="button" onClick={onNext} className={MAIN_BUTTON}>
          다음
        </button>
      )}
    </div>
  );
}

/** 받아쓰기: 문장을 듣고 낱말 조각을 차례로 놓는다. 연습이라 복습 날짜는 바뀌지 않는다. */
export function Dictation({ words, onDone }: { words: KoreanWord[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <StepBar title="받아쓰기" now={index} total={words.length} />
      <DictationCard key={words[index].id} word={words[index]} onNext={() => (index + 1 >= words.length ? onDone() : setIndex(index + 1))} />
    </div>
  );
}

function DictationCard({ word, onNext }: { word: KoreanWord; onNext: () => void }) {
  const [{ answer, tiles }] = useState(() => dictationTiles(word));
  const [misses, setMisses] = useState(0);
  const [ok, setOk] = useState(false);
  const over = ok || misses >= SHOW_AFTER;
  useEffect(() => {
    saySentence(word);
    return stopKorean;
  }, [word]);

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">문장을 듣고 차례로 놓아요</p>
      <p className="break-keep text-center text-sm text-[var(--ink-soft)]">공책에 먼저 써 보면 더 좋아요 ✏️</p>
      <Listen say={(slow) => saySentence(word, slow)} />
      {over ? (
        <Sentence word={word} />
      ) : (
        <TilePicker
          key={misses}
          lang="ko"
          tiles={tiles}
          slots={answer.length}
          disabled={false}
          onSubmit={(picked) => {
            if (picked.join(" ") === plainSentence(word)) {
              stopKorean();
              playCorrect();
              setOk(true);
            } else {
              setMisses(misses + 1);
              saySentence(word, true);
            }
          }}
        />
      )}
      <div role="status" className="flex min-h-7 flex-col gap-2 break-keep text-center text-[var(--ink)]">
        {(ok || misses > 0) && <p className="font-bold">{ok ? "문장을 바르게 썼어요! 🎉" : over ? "이렇게 써요. 같이 읽어 봐요!" : "다시 들어 보고 한 번 더 해 봐요."}</p>}
        {misses > 0 && word.tip && <p className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3 leading-relaxed">💡 {word.tip}</p>}
      </div>
      {over && (
        <button type="button" onClick={onNext} className={MAIN_BUTTON}>
          다음
        </button>
      )}
    </div>
  );
}
