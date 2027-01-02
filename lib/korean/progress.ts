"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { KoreanWord } from "@/content/korean/words";
import { dayNumber } from "@/lib/day";
import { validItem } from "@/lib/learn/items";
import { childItems, putItems, subscribeLearn } from "@/lib/learn/local";
import { afterFirst, afterReview, type WordState } from "@/lib/review";
import { KOREAN_KEY, readKoreanGuest } from "./local";
import type { CheckResult } from "./check";
import { todayOf, type BaseState, type KoreanState, type ReadState, type StartState, type TodayState, type WriteState } from "./plan";

/** 초등국어 진도: 아이를 골랐으면 계정과 연동되는 곳(lib/learn)에, 아니면 이 기기에만 저장한다. */
const EVENT = "korean-progress";

function read(): string {
  const mine = childItems("kor/");
  return JSON.stringify(mine ? Object.fromEntries(mine.map(([k, v]) => [k, v])) : readKoreanGuest());
}

function parse(raw: string): KoreanState {
  const s: KoreanState = { words: {}, reads: {}, base: {}, writes: {}, start: null, today: null };
  for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, unknown>)) {
    if (!validItem(`kor/${k}`, v)) continue;
    if (k === "today") s.today = v as TodayState;
    else if (k === "start") s.start = v as StartState;
    else if (k.startsWith("base/")) s.base[k.slice("base/".length)] = v as BaseState;
    else if (k.startsWith("write/")) s.writes[k.slice("write/".length)] = v as WriteState;
    else if (k.startsWith("read/")) s.reads[k.slice("read/".length)] = v as ReadState;
    else s.words[k.slice("word/".length)] = v as WordState;
  }
  return s;
}

function write(changes: Record<string, unknown>) {
  if (putItems(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`kor/${k}`, v])))) return;
  try {
    window.localStorage.setItem(KOREAN_KEY, JSON.stringify({ ...readKoreanGuest(), ...changes }));
  } catch {
    // 저장소를 못 쓰면(사생활 보호 모드 등) 기록 없이 넘어간다.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const off = subscribeLearn(cb);
  window.addEventListener(EVENT, cb);
  return () => {
    off();
    window.removeEventListener(EVENT, cb);
  };
}

/** 지금 진도. 서버 렌더와 첫 화면에서는 빈 기록이다. */
export function useKorean(): KoreanState {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  return useMemo(() => parse(raw), [raw]);
}

/** 지금 저장된 진도 (버튼을 누를 때 읽는다) */
export const readKorean = () => parse(read());

/** 복습 문제의 첫 답을 기록한다. */
export function saveReview(word: KoreanWord, ok: boolean) {
  const old = readKorean().words[word.id];
  if (old) write({ [`word/${word.id}`]: afterReview(old, ok, dayNumber()) });
}

/** 새로 배운 낱말의 첫 답을 기록한다. */
export function saveFirst(word: KoreanWord, ok: boolean) {
  const s = readKorean();
  if (s.words[word.id]) return;
  const day = dayNumber();
  const [, taught, done] = todayOf(s, day);
  write({ [`word/${word.id}`]: afterFirst(false, ok, day), today: [day, taught + 1, done] });
}

/** 글을 다 읽고 문제를 푼 기록. 점수는 가장 잘한 것을 남긴다. */
export function saveReading(id: number, score: number) {
  write({ [`read/${id}`]: [dayNumber(), Math.max(score, readKorean().reads[id]?.[1] ?? 0)] });
}

/** 한글 기초 한 차시를 마친 기록. 점수는 가장 잘한 것을 남긴다. */
export function saveBase(no: number, score: number) {
  const old = readKorean().base[no];
  write({ [`base/${no}`]: [dayNumber(), Math.max(score, old?.[1] ?? 0), Math.min((old?.[2] ?? 0) + 1, 99)] });
}

/** 시작 단계를 찾은 기록. 배운 낱말과 읽은 글은 그대로 둔다. */
export function saveStart({ base, step }: CheckResult) {
  write({ start: [dayNumber(), base, step] });
}

/** 한 줄 쓰기. text가 null이면 공책에 쓴 날로 남긴다 */
export function saveLine(day: number, prompt: number, text: string | null) {
  write({ [`write/${day}`]: [prompt, text === null ? 2 : 1, text ?? ""] });
}

/** 쓴 글을 지운다. 다른 기기의 옛 글이 되살아나지 않게 지웠다는 표시를 남긴다 */
export function eraseLine(day: number, prompt: number) {
  write({ [`write/${day}`]: [prompt, 0, ""] });
}

export function saveDone() {
  const day = dayNumber();
  write({ today: [day, todayOf(readKorean(), day)[1], 1] });
}
