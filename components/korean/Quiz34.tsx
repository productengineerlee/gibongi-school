"use client";

import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, StepBar } from "@/components/english/EnglishParts";
import { plain34, type Word34 } from "@/content/korean/words34";
import { makeQuestion34, mateOf, type Kind34 } from "@/lib/korean/plan34";
import { sayKorean, stopKorean } from "@/lib/korean/voice";
import { playCorrect } from "@/lib/sound";
import { Listen } from "./KoreanParts";

/** 이만큼 틀리면 답을 보여 준다 */
const SHOW_AFTER = 2;

export type Item34 = { word: Word34; kind: Kind34 };

/**
 * 3·4학년 낱말 문제. onFirst는 낱말마다 첫 답에만 부른다.
 * retry면 틀린 문제가 끝에 한 번 더 나온다 (처음 뜻을 짐작할 때는 틀려도 괜찮으므로 다시 내지 않는다).
 */
export function Quiz34({ title, items, retry = true, onFirst, onDone }: { title: string; items: Item34[]; retry?: boolean; onFirst?: (word: Word34, ok: boolean) => void; onDone: () => void }) {
  const [queue, setQueue] = useState(items);
  const [index, setIndex] = useState(0);
  const last = index + 1 >= queue.length;
  return (
    <div className="flex flex-col gap-4">
      <StepBar title={index < items.length ? title : `${title} · 한 번 더`} now={index} total={queue.length} />
      <QuestionCard
        key={index}
        item={queue[index]}
        onFirst={(ok) => {
          if (index >= items.length) return;
          onFirst?.(queue[index].word, ok);
          if (!ok && retry) setQueue([...queue, queue[index]]);
        }}
        onNext={() => {
          if (last) return onDone();
          setIndex(index + 1);
          window.scrollTo({ top: 0 });
        }}
      />
    </div>
  );
}

function QuestionCard({ item: { word, kind }, onFirst, onNext }: { item: Item34; onFirst: (ok: boolean) => void; onNext: () => void }) {
  const [q] = useState(() => makeQuestion34(word, kind));
  const [wrong, setWrong] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const over = ok || wrong.length >= SHOW_AFTER;
  const mate = mateOf(word);
  const sentence = plain34(word[kind]);

  useEffect(() => {
    // 빈칸 문제는 답이 소리로 나오므로 답을 안 뒤에 들려준다.
    if (!q.blank) sayKorean([sentence]);
    return stopKorean;
  }, [q, sentence]);

  const give = (given: string) => {
    const right = given === q.answer;
    if (wrong.length === 0) onFirst(right);
    if (right) {
      playCorrect();
      setOk(true);
    } else setWrong([...wrong, given]);
    if (right || wrong.length + 1 >= SHOW_AFTER) sayKorean([word.word, sentence]);
  };

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">{q.ask}</p>
      <p className="break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-5 text-center text-[clamp(20px,5.4vw,26px)] font-semibold leading-relaxed text-[var(--ink)]">
        {q.before}
        {q.blank && !over ? (
          <span role="img" aria-label="빈칸" className="mx-1 inline-block h-[1.1em] w-20 translate-y-1 rounded-lg border-2 border-dashed border-[var(--ink-faint)]" />
        ) : (
          <mark className="rounded-md bg-[var(--prime-tint)] px-1 text-[var(--ink)]">{q.target}</mark>
        )}
        {q.after}
      </p>
      {(!q.blank || over) && <Listen say={(slow) => sayKorean(over ? [word.word, sentence] : [sentence], slow)} />}
      <div className="grid gap-2.5">
        {q.options.map((o) => {
          const right = over && o === q.answer;
          return (
            <button
              key={o}
              type="button"
              disabled={over || wrong.includes(o)}
              onClick={() => give(o)}
              className={`min-h-14 break-keep rounded-2xl border-2 px-4 py-3 text-lg font-bold text-[var(--ink)] ${right ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]" : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)] disabled:opacity-40"}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      <div role="status" className="flex min-h-14 flex-col gap-2 break-keep text-center text-[var(--ink)]">
        {(ok || wrong.length > 0) && <p className="font-bold">{ok ? (wrong.length ? "맞았어요! 다시 해서 해냈어요 🎉" : "맞았어요! 🎉") : over ? "답은 이거예요. 같이 읽어 봐요!" : "괜찮아요, 다시 생각해 봐요."}</p>}
        {(ok || wrong.length > 0) && <p className="leading-relaxed">{over ? q.why : q.hint}</p>}
        {over && (
          <div className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3">
            <p className="text-2xl font-bold">{word.word}</p>
            <p className="text-[17px]">{word.meaning}</p>
            {mate && <p className="mt-1 text-[var(--ink-soft)]">{mate.name}: {mate.text}</p>}
          </div>
        )}
      </div>
      {over && (
        <button type="button" onClick={onNext} className={MAIN_BUTTON}>
          다음
        </button>
      )}
    </div>
  );
}
