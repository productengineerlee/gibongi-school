"use client";

import { useSyncExternalStore } from "react";

const NAME_KEY = "hanja.childName";
const REPS_KEY = "hanja.reps";
const RECORDS_KEY = "hanja.records";
const EVENT = "hanja-store";

export type QuizRecord = {
  date: string;
  day: number;
  /** 푼 한자들 (예: "一二三"). 예전 기록에는 없다. */
  chars?: string;
  strokeScore: number;
  quizScore: number;
  total: number;
};

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function read(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* 사생활 보호 모드 등에서는 저장하지 않는다 */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** 서버 렌더 중에는 false, 브라우저에서는 true */
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function useChildName(): [string | null, (name: string) => void] {
  const name = useSyncExternalStore(subscribe, () => read(NAME_KEY), () => null);
  return [name, (n: string) => write(NAME_KEY, n.trim())];
}

/** 따라 쓰기 반복 횟수 (학습지처럼 한 글자를 여러 번) */
export const REP_OPTIONS = [3, 5, 10] as const;
export const DEFAULT_REPS = 10;

export function useReps(): [number, (n: number) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(REPS_KEY), () => null);
  const n = Number(raw);
  const reps = (REP_OPTIONS as readonly number[]).includes(n) ? n : DEFAULT_REPS;
  return [reps, (v: number) => write(REPS_KEY, String(v))];
}

export function useRecordsRaw() {
  return useSyncExternalStore(subscribe, () => read(RECORDS_KEY), () => null);
}

export function parseRecords(raw: string | null): QuizRecord[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveRecord(rec: QuizRecord) {
  const list = parseRecords(read(RECORDS_KEY));
  list.unshift(rec);
  write(RECORDS_KEY, JSON.stringify(list.slice(0, 50)));
}

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
