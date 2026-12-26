"use client";

import { useSyncExternalStore } from "react";
import type { UnitMeta } from "@/content/math/curriculum";
import { childItems, putItems, subscribeLearn } from "@/lib/learn/local";

/**
 * 초등수학 진도: 아이를 골랐으면 계정과 연동되는 곳(lib/learn)에, 아니면 이 기기에만 저장한다.
 * 차시 id 또는 "단원 id/test" → 가장 좋은 별 수(1~3)
 */
const KEY = "math-progress-v1";
const EVENT = "math-progress";
const EMPTY = "{}";
export type Stars = Record<string, number>;

function parse(raw: string): Stars {
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number")) as Stars;
  } catch {
    return {};
  }
}
function read(): string {
  const mine = childItems("math/");
  if (mine) return JSON.stringify(Object.fromEntries(mine.map(([id, v]) => [id, v])));
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}
function subscribe(cb: () => void) {
  const off = subscribeLearn(cb);
  window.addEventListener(EVENT, cb);
  return () => {
    off();
    window.removeEventListener(EVENT, cb);
  };
}
export function useStars(): Stars {
  return parse(useSyncExternalStore(subscribe, read, () => EMPTY));
}
export function saveStars(id: string, stars: number) {
  if (putItems({ [`math/${id}`]: stars })) return;
  const now = parse(read());
  if ((now[id] ?? 0) >= stars) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...now, [id]: stars }));
  } catch {
    // 저장소를 못 쓰면 기록 없이 넘어간다.
  }
  window.dispatchEvent(new Event(EVENT));
}
/** 처음에 바로 맞힌 비율로 별 매기기 */
export const starsFor = (right: number, total: number) => (right / total >= 0.9 ? 3 : right / total >= 0.7 ? 2 : 1);
export const doneCount = (s: Stars, u: UnitMeta) => u.lessons.filter((l) => s[l.id]).length;
export const testId = (unitId: string) => `${unitId}/test`;
