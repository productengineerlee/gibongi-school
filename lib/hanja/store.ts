"use client";

import { useMemo, useSyncExternalStore } from "react";

const NAME_KEY = "hanja.childName";
const REPS_KEY = "hanja.reps";
const RECORDS_KEY = "hanja.records";
const DAILY_KEY = "hanja.daily";
const PROGRESS_KEY = "hanja.progress";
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

/** 하루 학습량 (새로 배울 글자 수) */
export const DAILY_OPTIONS = [3, 5, 10] as const;
export const DEFAULT_DAILY = 5;

export function useDaily(): [number, (n: number) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(DAILY_KEY), () => null);
  const n = Number(raw);
  const daily = (DAILY_OPTIONS as readonly number[]).includes(n) ? n : DEFAULT_DAILY;
  return [daily, (v: number) => write(DAILY_KEY, String(v))];
}

/**
 * 학습 진도 (이 기기에만 저장).
 * - learned: 따라 쓰기를 정한 횟수만큼 마친 글자
 * - known: 퀴즈에서 한 번에 맞힌 글자 (8급 "급수 가능" 판단에 쓴다)
 * - rules: 마친 필순 원칙 번호
 */
export type Progress = { learned: string[]; known: string[]; rules: number[] };

function parseProgress(raw: string | null): Progress {
  try {
    const v = raw ? JSON.parse(raw) : null;
    const arr = <T,>(x: unknown, ok: (y: unknown) => y is T): T[] => (Array.isArray(x) ? x.filter(ok) : []);
    const isStr = (y: unknown): y is string => typeof y === "string";
    const isNum = (y: unknown): y is number => typeof y === "number";
    return { learned: arr(v?.learned, isStr), known: arr(v?.known, isStr), rules: arr(v?.rules, isNum) };
  } catch {
    return { learned: [], known: [], rules: [] };
  }
}

function updateProgress(fn: (p: Progress) => Progress) {
  write(PROGRESS_KEY, JSON.stringify(fn(parseProgress(read(PROGRESS_KEY)))));
}

const add = <T,>(list: T[], items: T[]) => [...list, ...items.filter((x) => !list.includes(x))];

export function markLearned(char: string) {
  updateProgress((p) => ({ ...p, learned: add(p.learned, [char]) }));
}

/** 퀴즈 결과: 한 번에 맞힌 글자는 known에 넣고, 틀린 글자는 뺀다. */
export function markQuiz(hit: string[], missed: string[]) {
  updateProgress((p) => ({ ...p, known: add(p.known.filter((c) => !missed.includes(c)), hit) }));
}

export function markRule(i: number) {
  updateProgress((p) => ({ ...p, rules: add(p.rules, [i]) }));
}

export function useProgress(): Progress {
  const raw = useSyncExternalStore(subscribe, () => read(PROGRESS_KEY), () => null);
  // 같은 문자열이면 같은 객체를 돌려줘야 화면이 쓸데없이 다시 그려지지 않는다.
  return useMemo(() => parseProgress(raw), [raw]);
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
