"use client";

import { useMemo, useSyncExternalStore } from "react";
import { dayNumber } from "@/lib/day";
import { validItem } from "@/lib/learn/items";
import { childItems, putItems, subscribeLearn } from "@/lib/learn/local";
import { readScienceGuest, SCIENCE_KEY } from "./local";
import { ERASED, type Thought, type ThinkState } from "./think";

/** 초등과학 진도: 아이를 골랐으면 계정과 연동되는 곳(lib/learn)에, 아니면 이 기기에만 저장한다. */
const EVENT = "science-progress";

export type ScienceState = {
  /** 차시 → [마지막으로 한 날, 한 번에 맞힌 문제] */
  lessons: Record<string, [day: number, score: number]>;
  /** "<차시>/<날>" → 처음 생각과 나중 생각 */
  thinks: Record<string, ThinkState>;
  /** 1 부모가 마이크를 켬, 0 끔, null 아직 정하지 않음 */
  mic: 0 | 1 | null;
};

function read(): string {
  const mine = childItems("sci/");
  return JSON.stringify(mine ? Object.fromEntries(mine.map(([k, v]) => [k, v])) : readScienceGuest());
}

function parse(raw: string): ScienceState {
  const s: ScienceState = { lessons: {}, thinks: {}, mic: null };
  for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, unknown>)) {
    if (!validItem(`sci/${k}`, v)) continue;
    if (k === "mic") s.mic = v as 0 | 1;
    else if (k.startsWith("lesson/")) s.lessons[k.slice("lesson/".length)] = v as [number, number];
    else s.thinks[k.slice("think/".length)] = v as ThinkState;
  }
  return s;
}

function write(changes: Record<string, unknown>) {
  if (putItems(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`sci/${k}`, v])))) return;
  try {
    window.localStorage.setItem(SCIENCE_KEY, JSON.stringify({ ...readScienceGuest(), ...changes }));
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
export function useScience(): ScienceState {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  return useMemo(() => parse(raw), [raw]);
}

export const saveMic = (on: boolean) => write({ mic: on ? 1 : 0 });

/** 두 생각을 남긴다. 같은 날 다시 하면 나중 것이 남는다 */
export function saveThink(lesson: string, before: Thought, after: Thought) {
  write({ [`think/${lesson}/${dayNumber()}`]: [before.how, before.text, after.how, after.text] });
}

/** 생각을 지운다. 다른 기기의 옛 글이 되살아나지 않게 지웠다는 표시를 남긴다 */
export const eraseThink = (lesson: string, day: number) => write({ [`think/${lesson}/${day}`]: ERASED });

/** 차시를 마친 기록. 점수는 가장 잘한 것을 남긴다. */
export function saveLesson(lesson: string, score: number) {
  write({ [`lesson/${lesson}`]: [dayNumber(), Math.max(score, parse(read()).lessons[lesson]?.[1] ?? 0)] });
}
