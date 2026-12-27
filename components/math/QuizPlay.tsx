"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { ChoicePad } from "@/components/tutor/AnswerPad";
import { Scene } from "@/components/tutor/Scene";
import { Jaryong } from "@/components/hanja/Jaryong";
import { markAttend } from "@/lib/attend/store";
import { isRight, nearlyRight } from "@/lib/math/check";
import { seededRand, show } from "@/lib/math/kit";
import { questionSpeech } from "@/lib/math/say";
import { starsFor } from "@/lib/math/progress";
import type { Gen, Q } from "@/lib/math/types";
import { AnswerBox } from "./AnswerBox";
import { MathFig } from "./MathFig";
import { TutorSays, useMathVoice, VoiceButtons } from "./MathTutor";
import { Rich } from "./Rich";

type Item = { gen: Gen; q: Q; again: boolean };

/** 문제 만들기: 틀을 차례로 돌리고, 같은 문제가 나오면 다시 뽑는다 */
function build(gens: Gen[], count: number, seed: number): Item[] {
  const r = seededRand(seed);
  const seen = new Set<string>();
  return Array.from({ length: count }, (_, i) => {
    const gen = gens[i % gens.length];
    let q = gen(r);
    for (let k = 0; k < 20 && seen.has(key(q)); k++) q = gen(r);
    seen.add(key(q));
    return { gen, q, again: false };
  });
}
const key = (q: Q) => `${q.q}|${JSON.stringify(q.fig ?? q.scene ?? "")}|${[...(q.choices ?? [])].sort().join()}`;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/** 자룡이의 칭찬. 문제마다 차례로 바꾸어 같은 말이 이어지지 않게 한다. */
const PRAISE = ["잘했어!", "맞았어, 멋지다!", "와, 대단해!", "바로 그거야!", "생각을 참 잘했어!"];
const PRAISE_AGAIN = ["포기 안 하고 해냈네!", "다시 생각해서 맞혔구나, 멋져!", "끝까지 해 보니까 되지?"];
const CHEER_END = ["끝까지 해냈어! 카드를 다시 보고 또 해 보자.", "잘했어! 조금만 더 하면 별 세 개야.", "별 세 개! 정말 최고야!"];

const box = "flex flex-col gap-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-7";

/**
 * 문제 풀기. 처음 틀리면 힌트를 보여 주고 한 번 더, 두 번 틀리면 풀이를 보여 준다.
 * 바로 못 맞힌 문제는 끝에 숫자를 바꾸어 한 번 더 낸다. 별은 처음에 바로 맞힌 수로 매긴다.
 * spoken: 1~2학년은 자룡이가 문제와 힌트를 읽어 주고, 맞히면 딩동댕과 칭찬을 들려준다.
 */
export function QuizPlay({ gens, count, spoken = false, onFinish, footer }: { gens: Gen[]; count: number; spoken?: boolean; onFinish: (stars: number) => void; footer: (retry: () => void) => ReactNode }) {
  const [items, setItems] = useState<Item[]>(() => build(gens, count, newSeed()));
  const [at, setAt] = useState(0);
  const [tries, setTries] = useState<string[]>([]);
  const [state, setState] = useState<"ask" | "right" | "shown">("ask");
  const [first, setFirst] = useState(0);
  const [done, setDone] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (state !== "ask") nextRef.current?.focus();
  }, [state]);

  const item = items[at];
  const q = item.q;
  const lastTry = tries.at(-1);
  const voice = useMathVoice(spoken, spoken ? questionSpeech(q) : "", item);
  const secondTry = tries.length > 0 || item.again;
  const praise = secondTry ? PRAISE_AGAIN[at % PRAISE_AGAIN.length] : PRAISE[at % PRAISE.length];

  function answer(v: string) {
    if (state !== "ask") return;
    if (isRight(q, v)) {
      setState("right");
      voice.cheer(praise);
      if (!tries.length && !item.again) setFirst((n) => n + 1);
      return;
    }
    // 약분만 빠뜨린 답은 틀린 횟수로 세지 않는다
    if (nearlyRight(q, v)) {
      if (lastTry !== v) setTries((t) => [...t, v]);
      return;
    }
    const wrong = [...tries, v];
    setTries(wrong);
    if (wrong.length >= 2 || q.choices?.length === 2) {
      setState("shown");
      voice.say(`괜찮아, 같이 풀어 보자. ${q.solve}`, "oops");
    } else voice.say(`괜찮아, 다시 볼까? ${q.hint}`, "oops");
  }

  function next() {
    let list = items;
    if (tries.length && !item.again) {
      let again = item.gen(seededRand(newSeed()));
      for (let k = 0; k < 10 && key(again) === key(q); k++) again = item.gen(seededRand(newSeed()));
      list = [...items, { gen: item.gen, q: again, again: true }];
      setItems(list);
    }
    if (at + 1 >= list.length) {
      const stars = starsFor(first, count);
      setDone(true);
      onFinish(stars);
      markAttend();
      if (stars === 3) voice.cheer(CHEER_END[2]);
      else voice.say(CHEER_END[stars - 1], "happy");
      return;
    }
    setAt(at + 1);
    setTries([]);
    setState("ask");
  }

  function retry() {
    setItems(build(gens, count, newSeed()));
    setAt(0);
    setTries([]);
    setState("ask");
    setFirst(0);
    setDone(false);
  }

  if (done) {
    const stars = starsFor(first, count);
    return (
      <div className={`${box} items-center text-center`}>
        {spoken && <Jaryong mood={voice.mood} size={130} />}
        <div className="hj-pop text-5xl" aria-label={`별 ${stars}개`}>
          {"⭐".repeat(stars)}
          <span className="opacity-25 grayscale">{"⭐".repeat(3 - stars)}</span>
        </div>
        <p className="font-display text-2xl font-bold text-[var(--ink)]">
          {count}문제 중 {first}문제를 한 번에 맞혔어요
        </p>
        <p className="text-[15px] text-[var(--ink-soft)]">{stars === 3 ? "아주 잘했어요!" : stars === 2 ? "잘했어요. 한 번 더 하면 별 3개도 문제없어요." : "끝까지 해냈어요. 개념 카드를 다시 보고 도전해 봐요."}</p>
        <AttendNudge />
        {footer(retry)}
      </div>
    );
  }

  const near = lastTry !== undefined && nearlyRight(q, lastTry);
  return (
    <div className={box}>
      <div className="flex items-center gap-3">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-soft)]">
          <div className="h-full rounded-full bg-[var(--prime)] transition-all" style={{ width: `${(at / items.length) * 100}%` }} />
        </div>
        <span className="font-mono-num text-sm font-bold text-[var(--ink-soft)]">
          {at + 1} / {items.length}
        </span>
      </div>
      {item.again && <span className="w-fit rounded-full bg-[var(--composite-tint)] px-3 py-1 text-xs font-bold text-[var(--composite)]">다시 한번 풀어 봐요</span>}
      {spoken ? (
        <div className="flex flex-col gap-3">
          <TutorSays voice={voice}>{q.q}</TutorSays>
          <VoiceButtons voice={voice} />
        </div>
      ) : (
        <p className="break-keep text-[19px] font-bold leading-[1.75] text-[var(--ink)]">
          <Rich>{q.q}</Rich>
        </p>
      )}
      {q.fig && (
        <div className="flex justify-center">
          <MathFig fig={q.fig} />
        </div>
      )}
      {q.scene && (
        <div className="-my-2 flex max-w-full justify-center overflow-x-auto overflow-y-hidden py-2">
          <Scene key={at} scene={q.scene} />
        </div>
      )}

      {q.choices && q.scene !== undefined ? (
        <ChoicePad choices={q.choices} scene={q.scene} disabled={state !== "ask"} onPick={answer} />
      ) : q.choices ? (
        <div className={`grid gap-3 ${q.choices.length === 3 ? "grid-cols-3" : "grid-cols-2"} ${q.choices.some((c) => c.length > 14) ? "!grid-cols-1" : ""}`}>
          {q.choices.map((c) => {
            const isAnswer = state !== "ask" && c === q.answer;
            const wrong = tries.includes(c);
            return (
              <button
                key={c}
                type="button"
                disabled={state !== "ask" || wrong}
                onClick={() => answer(c)}
                className={`min-h-[60px] break-keep rounded-2xl border-2 px-3 py-3 text-[18px] font-bold leading-snug transition active:scale-[0.98] ${
                  isAnswer ? "border-[var(--prime)] bg-[var(--prime-tint)] text-[var(--prime)]" : wrong ? "border-[var(--redpen)] text-[var(--redpen)] opacity-60" : "border-[var(--border)] text-[var(--ink)] enabled:hover:border-[var(--prime)]"
                }`}
              >
                <Rich>{c}</Rich>
              </button>
            );
          })}
        </div>
      ) : (
        <AnswerBox key={`${at}-${items.length}-${q.q}`} q={q} disabled={state !== "ask"} onSubmit={answer} />
      )}

      <div aria-live="polite">
        {state === "ask" && lastTry !== undefined && (
          <div key={tries.length} className="hj-shake break-keep rounded-2xl bg-[var(--composite-tint)] p-4 text-[16px] leading-[1.8] text-[var(--ink)]">
            {near ? (
              <>값은 맞았어요! 문제에서 말한 모양(기약분수, 대분수, 가분수)으로 바꾸어 써 볼까요?</>
            ) : (
              <>
                <strong>💡 힌트</strong> <Rich>{q.hint}</Rich>
              </>
            )}
          </div>
        )}
        {state !== "ask" && (
          <div className={`flex flex-col gap-3 rounded-2xl p-4 ${state === "right" ? "bg-[var(--prime-tint)]" : "bg-[var(--surface-soft)]"}`}>
            <p className="text-lg font-bold text-[var(--ink)]">
              {state === "right" ? (
                `⭕ ${spoken ? praise : "맞았어요!"}`
              ) : q.scene !== undefined ? (
                "이렇게 풀어요"
              ) : (
                <>
                  정답은{" "}
                  <Rich>
                    {q.answer
                      .split("|")
                      .map((a, i) => `${q.fields?.[i] ? `${q.fields[i]} ` : ""}${q.choices ? a : show(a)}`)
                      .join(", ")}
                  </Rich>
                  {q.unit && ` ${q.unit}`}
                </>
              )}
            </p>
            <p className="break-keep text-[16px] leading-[1.9] text-[var(--ink)]">
              <Rich>{q.solve}</Rich>
            </p>
            <button ref={nextRef} type="button" onClick={next} className="w-full rounded-xl bg-[var(--prime)] px-6 py-3 text-lg font-bold text-[var(--surface)] sm:w-fit sm:self-end">
              {at + 1 >= items.length && !(tries.length && !item.again) ? "끝내기" : "다음 문제"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
