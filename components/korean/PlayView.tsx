"use client";

import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, StepBar } from "@/components/english/EnglishParts";
import { MARK_NAMES, PLAY_KINDS, type PlayItem } from "@/content/korean/play";
import { preloadTexts, sayKorean, stopKorean } from "@/lib/korean/voice";
import { shuffle } from "@/lib/review";
import { playCorrect } from "@/lib/sound";
import { Listen } from "./KoreanParts";

/** 이만큼 틀리면 답을 보여 준다 */
const SHOW_AFTER = 2;

/** 말놀이 문제를 차례로 낸다. 기록은 남기지 않고, 다 하면 한 번에 맞힌 수로 onDone을 부른다. */
export function PlayView({ items: given, onDone }: { items: PlayItem[]; onDone: (score: number) => void }) {
  // 자정을 넘겨도 하던 문제가 바뀌지 않게 처음 받은 것을 쓴다.
  const [items] = useState(given);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);

  useEffect(() => {
    preloadTexts(items.map((i) => i.voice));
    return stopKorean;
  }, [items]);

  return (
    <div className="flex flex-col gap-4">
      <StepBar title="말놀이" now={index} total={items.length} />
      <PlayCard
        key={index}
        item={items[index]}
        last={index + 1 >= items.length}
        onNext={(ok) => {
          const now = score + (ok ? 1 : 0);
          setScore(now);
          window.scrollTo({ top: 0 });
          if (index + 1 < items.length) setIndex(index + 1);
          else onDone(now);
        }}
      />
    </div>
  );
}

function PlayCard({ item, last, onNext }: { item: PlayItem; last: boolean; onNext: (firstTry: boolean) => void }) {
  const [options] = useState(() => shuffle([item.answer, ...item.wrong]));
  const [wrong, setWrong] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const over = ok || wrong.length >= SHOW_AFTER;
  const kind = PLAY_KINDS.find((k) => k.kind === item.kind)!;
  const isName = item.kind === "name";
  const isMark = item.kind === "mark";
  const say = (slow = false) => sayKorean([item.voice], slow);

  useEffect(() => {
    // 자음 이름은 듣고 푼다. 나머지는 답이 들리므로 풀고 나서 들려준다.
    if (isName) sayKorean([item.voice]);
    return stopKorean;
  }, [item, isName]);

  const give = (given: string) => {
    if (given === item.answer) {
      playCorrect();
      setOk(true);
      say();
      return;
    }
    setWrong([...wrong, given]);
    if (isName || wrong.length + 1 >= SHOW_AFTER) say();
  };

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <div className="flex flex-col gap-1 text-center">
        <span className="text-4xl" aria-hidden="true">{kind.emoji}</span>
        <p className="break-keep text-lg font-bold text-[var(--ink)]">{kind.ask}</p>
        {item.cue && <p className="break-keep text-[17px] text-[var(--ink-soft)]">{item.cue}</p>}
      </div>
      <p className="break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-5 text-center text-[clamp(22px,6vw,28px)] font-bold leading-relaxed text-[var(--ink)]">
        {item.before}
        {isName ? over && ` → ${item.answer}` : (
          <span className={`mx-1 inline-block min-w-10 rounded-lg border-2 px-2 text-center leading-snug ${over ? "border-[#2E9E5B]" : "border-dashed border-[var(--prime)]"}`}>
            {over ? item.answer : <span className="text-[var(--ink-soft)]" aria-label="빈칸">&nbsp;</span>}
          </span>
        )}
        {item.after}
      </p>
      {(isName || over) && <Listen say={say} />}
      <div className={`grid gap-2.5 ${isMark ? "grid-cols-3" : isName ? "grid-cols-2" : ""}`}>
        {options.map((o) => {
          const right = over && o === item.answer;
          return (
            <button
              key={o}
              type="button"
              aria-label={isMark ? MARK_NAMES[o] : undefined}
              disabled={over || wrong.includes(o)}
              onClick={() => give(o)}
              className={`min-h-16 break-keep rounded-2xl border-2 px-3 py-2 font-bold text-[var(--ink)] ${right ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]" : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)] disabled:opacity-40"}`}
            >
              <span className={isMark || isName ? "text-4xl" : "text-xl"}>{o}</span>
              {isMark && <span className="block text-sm font-semibold text-[var(--ink-soft)]">{MARK_NAMES[o]}</span>}
            </button>
          );
        })}
      </div>
      <div role="status" className="flex min-h-14 flex-col gap-1 break-keep text-center text-[var(--ink)]">
        {(ok || wrong.length > 0) && <p className="font-bold">{ok ? (wrong.length ? "맞았어요! 다시 해서 해냈어요 🎉" : "맞았어요! 🎉") : over ? "답은 이거예요. 같이 읽어 봐요!" : "괜찮아요, 다시 해 봐요."}</p>}
        {(ok || wrong.length > 0) && <p>{over ? item.why : item.hint}</p>}
      </div>
      {over && (
        <button type="button" onClick={() => onNext(ok && wrong.length === 0)} className={MAIN_BUTTON}>
          {last ? "다 했어요!" : "다음 문제"}
        </button>
      )}
    </div>
  );
}
