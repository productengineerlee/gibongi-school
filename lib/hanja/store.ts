"use client";

import { useMemo, useSyncExternalStore } from "react";
import { activeChild, childItems, putItems, subscribeLearn } from "@/lib/learn/local";
import { GRADES, type GradeChoice } from "./grade8";
import { DAILY_KEY, GRADE_KEY, NAME_KEY, PROGRESS_KEY, RECORDS_KEY, REPS_KEY } from "./keys";

/**
 * 한자 메뉴의 이름·설정·진도·퀴즈 기록.
 * 아이를 골랐으면 계정과 연동되는 곳(lib/learn)에, 아니면 이 기기에만 저장한다.
 */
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
  const off = subscribeLearn(cb);
  window.addEventListener(EVENT, cb);
  return () => {
    off();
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

/** 고른 아이의 설정 값. 아이를 고르지 않았으면 undefined, 아직 정하지 않았으면 null */
function childValue(item: string): string | null | undefined {
  const mine = childItems(item)?.find(([rest]) => rest === "");
  if (mine) return String(mine[1]);
  return activeChild() ? null : undefined;
}

/** 이름을 따로 정하지 않았으면 아이 프로필의 별명 */
function readName(): string | null {
  const mine = childValue("hanja/name");
  return mine === undefined ? read(NAME_KEY) : (mine ?? activeChild()?.nickname ?? null);
}
function readSetting(item: string, key: string): string | null {
  const mine = childValue(item);
  return mine === undefined ? read(key) : mine;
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
  const name = useSyncExternalStore(subscribe, readName, () => null);
  return [
    name,
    (n: string) => {
      const v = n.trim();
      if (!putItems({ "hanja/name": v })) write(NAME_KEY, v);
    },
  ];
}

/** 따라 쓰기 반복 횟수 (학습지처럼 한 글자를 여러 번) */
export const REP_OPTIONS = [3, 5, 10] as const;
export const DEFAULT_REPS = 10;

export function useReps(): [number, (n: number) => void] {
  const raw = useSyncExternalStore(subscribe, () => readSetting("hanja/reps", REPS_KEY), () => null);
  const n = Number(raw);
  const reps = (REP_OPTIONS as readonly number[]).includes(n) ? n : DEFAULT_REPS;
  return [reps, (v: number) => void (putItems({ "hanja/reps": v }) || write(REPS_KEY, String(v)))];
}

/** 하루 학습량 (새로 배울 글자 수) */
export const DAILY_OPTIONS = [3, 5, 10] as const;
export const DEFAULT_DAILY = 5;

export function useDaily(): [number, (n: number) => void] {
  const raw = useSyncExternalStore(subscribe, () => readSetting("hanja/daily", DAILY_KEY), () => null);
  const n = Number(raw);
  const daily = (DAILY_OPTIONS as readonly number[]).includes(n) ? n : DEFAULT_DAILY;
  return [daily, (v: number) => void (putItems({ "hanja/daily": v }) || write(DAILY_KEY, String(v)))];
}

/** 공부할 급수. 정하지 않았거나 모르는 값이면 차례로(all) */
export function useGrade(): [GradeChoice, (g: GradeChoice) => void] {
  const raw = useSyncExternalStore(subscribe, () => readSetting("hanja/grade", GRADE_KEY), () => null);
  const grade = (GRADES.find((g) => g.kind === raw)?.kind ?? "all") as GradeChoice;
  return [grade, (g: GradeChoice) => void (putItems({ "hanja/grade": g }) || write(GRADE_KEY, g))];
}

/**
 * 학습 진도.
 * - learned: 따라 쓰기를 정한 횟수만큼 마친 글자
 * - known: 퀴즈에서 한 번에 맞힌 글자 (8급 "급수 가능" 판단에 쓴다)
 * - missed: 마지막으로 본 퀴즈에서 틀린 글자. 다시 풀어 한 번에 맞히면 빠진다.
 * - rules: 마친 필순 원칙 번호
 */
export type Progress = { learned: string[]; known: string[]; missed: string[]; rules: number[] };

function parseProgress(raw: string | null): Progress {
  try {
    const v = raw ? JSON.parse(raw) : null;
    const arr = <T,>(x: unknown, ok: (y: unknown) => y is T): T[] => (Array.isArray(x) ? x.filter(ok) : []);
    const isStr = (y: unknown): y is string => typeof y === "string";
    const isNum = (y: unknown): y is number => typeof y === "number";
    return { learned: arr(v?.learned, isStr), known: arr(v?.known, isStr), missed: arr(v?.missed, isStr), rules: arr(v?.rules, isNum) };
  } catch {
    return { learned: [], known: [], missed: [], rules: [] };
  }
}

function readProgress(): string | null {
  const mine = childItems("hanja/");
  if (!mine) return read(PROGRESS_KEY);
  const on = (prefix: string, value = 1) => mine.filter(([k, v]) => k.startsWith(prefix) && v === value).map(([k]) => k.slice(prefix.length));
  return JSON.stringify({ learned: on("learned/"), known: on("known/"), missed: on("known/", 0), rules: on("rule/").map(Number) });
}

function updateProgress(fn: (p: Progress) => Progress) {
  write(PROGRESS_KEY, JSON.stringify(fn(parseProgress(read(PROGRESS_KEY)))));
}

const add = <T,>(list: T[], items: T[]) => [...list, ...items.filter((x) => !list.includes(x))];

export function markLearned(char: string) {
  if (putItems({ [`hanja/learned/${char}`]: 1 })) return;
  updateProgress((p) => ({ ...p, learned: add(p.learned, [char]) }));
}

/** 퀴즈 결과: 한 번에 맞힌 글자는 known에, 틀린 글자는 missed에 둔다 (한 글자는 한쪽에만). */
export function markQuiz(hit: string[], missed: string[]) {
  const mine = [...missed.map((c) => [`hanja/known/${c}`, 0]), ...hit.map((c) => [`hanja/known/${c}`, 1])];
  if (putItems(Object.fromEntries(mine))) return;
  updateProgress((p) => ({
    ...p,
    known: add(p.known.filter((c) => !missed.includes(c)), hit),
    missed: add(p.missed.filter((c) => !hit.includes(c)), missed),
  }));
}

export function markRule(i: number) {
  if (putItems({ [`hanja/rule/${i}`]: 1 })) return;
  updateProgress((p) => ({ ...p, rules: add(p.rules, [i]) }));
}

export function useProgress(): Progress {
  const raw = useSyncExternalStore(subscribe, readProgress, () => null);
  // 같은 문자열이면 같은 객체를 돌려줘야 화면이 쓸데없이 다시 그려지지 않는다.
  return useMemo(() => parseProgress(raw), [raw]);
}

/** 최근 것이 앞에 온다 */
function readRecords(): string | null {
  const mine = childItems("hanja/record/");
  if (!mine) return read(RECORDS_KEY);
  return JSON.stringify(mine.sort((a, b) => b[2] - a[2]).slice(0, 50).map(([, v]) => v));
}

export function useRecordsRaw() {
  return useSyncExternalStore(subscribe, readRecords, () => null);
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
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  if (putItems({ [`hanja/record/${id}`]: rec })) return;
  const list = parseRecords(read(RECORDS_KEY));
  list.unshift(rec);
  write(RECORDS_KEY, JSON.stringify(list.slice(0, 50)));
}

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
