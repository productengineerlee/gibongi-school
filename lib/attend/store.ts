"use client";

import { useMemo, useSyncExternalStore } from "react";
import { dayNumber } from "@/lib/day";
import { validItem } from "@/lib/learn/items";
import { childItems, putItems, subscribeLearn } from "@/lib/learn/local";
import { ATTEND_KEY, readAttendGuest } from "./local";
import { ATTEND_PREFIX, attendItem, READY, STAMPED, type AttendDays, type AttendMark } from "./rules";

/** 출석부: 아이를 골랐으면 계정과 연동되는 곳(lib/learn)에, 아니면 이 기기에만 저장한다. */
const EVENT = "attend-store";

function read(): string {
  const mine = childItems(ATTEND_PREFIX);
  return JSON.stringify(mine ? Object.fromEntries(mine.map(([k, v]) => [k, v])) : readAttendGuest());
}
function parse(raw: string): AttendDays {
  return Object.fromEntries(Object.entries(JSON.parse(raw) as Record<string, unknown>).filter(([k, v]) => validItem(ATTEND_PREFIX + k, v))) as AttendDays;
}

function write(day: number, mark: AttendMark) {
  if ((parse(read())[day] ?? 0) >= mark) return;
  if (putItems({ [attendItem(day)]: mark })) return;
  try {
    window.localStorage.setItem(ATTEND_KEY, JSON.stringify({ ...readAttendGuest(), [day]: mark }));
  } catch {
    // 저장소를 못 쓰면(사생활 보호 모드 등) 출석부 없이 넘어간다.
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

/** 날짜 번호 → 1 찍을 수 있음, 2 찍음. 서버 렌더와 첫 화면에서는 비어 있다. */
export function useAttend(): AttendDays {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  return useMemo(() => parse(raw), [raw]);
}

/** 오늘 날짜 번호. 서버 렌더에서는 null (만든 날짜가 화면에 굳지 않게) */
export const useToday = () => useSyncExternalStore(subscribeDay, dayNumber, () => null);
function subscribeDay(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

/** 공부를 하나 끝냈다: 오늘 도장을 찍을 수 있다. */
export const markAttend = () => write(dayNumber(), READY);

/** 도장 찍기. 공부한 날만 찍힌다. */
export function stampDay(day: number) {
  if (parse(read())[day] === READY) write(day, STAMPED);
}
