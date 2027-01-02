"use client";

import { validItem, type Change } from "./items";
import { ATTEND_KEY, readAttendGuest } from "@/lib/attend/local";
import { DAILY_KEY, GRADE_KEY, NAME_KEY, PROGRESS_KEY, RECORDS_KEY, REPS_KEY } from "@/lib/hanja/keys";
import { ENGLISH_KEY, readEnglishGuest } from "@/lib/english/local";
import { KOREAN_KEY, readKoreanGuest } from "@/lib/korean/local";
import { readScienceGuest, SCIENCE_KEY } from "@/lib/science/local";
import { readSokdamRaw, SOKDAM_KEY } from "@/lib/sokdam/local";

/** 아이를 고르기 전에 이 기기에만 쌓인 기록 (메뉴마다 쓰던 예전 키) */
const MATH_KEY = "math-progress-v1";
const KEYS = [MATH_KEY, SOKDAM_KEY, PROGRESS_KEY, RECORDS_KEY, NAME_KEY, DAILY_KEY, REPS_KEY, ENGLISH_KEY, KOREAN_KEY, SCIENCE_KEY, ATTEND_KEY];

/** 언제 했는지 모르는 옛 기록의 시각. 계정에 이미 있는 기록보다 늘 앞선 것으로 본다. */
const LONG_AGO = 1;

function json(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function guestChanges(): Change[] {
  const out: Change[] = [];
  const add = (item: string, v: unknown, t = LONG_AGO) => {
    if (validItem(item, v)) out.push({ item, v, t });
  };
  try {
    const ls = window.localStorage;
    for (const [id, stars] of Object.entries((json(ls.getItem(MATH_KEY)) as object | null) ?? {})) add(`math/${id}`, stars);
    for (const id of list(json(readSokdamRaw()))) add(`sokdam/${id}`, 1);
    const p = json(ls.getItem(PROGRESS_KEY)) as { learned?: unknown; known?: unknown; missed?: unknown; rules?: unknown } | null;
    for (const c of list(p?.learned)) add(`hanja/learned/${c}`, 1);
    for (const c of list(p?.known)) add(`hanja/known/${c}`, 1);
    for (const c of list(p?.missed)) add(`hanja/known/${c}`, 0);
    for (const n of list(p?.rules)) add(`hanja/rule/${n}`, 1);
    add("hanja/name", ls.getItem(NAME_KEY)?.trim());
    add("hanja/daily", Number(ls.getItem(DAILY_KEY)));
    add("hanja/grade", ls.getItem(GRADE_KEY));
    add("hanja/reps", Number(ls.getItem(REPS_KEY)));
    for (const [k, v] of Object.entries(readEnglishGuest())) add(`eng/${k}`, v);
    for (const [k, v] of Object.entries(readKoreanGuest())) add(`kor/${k}`, v);
    for (const [k, v] of Object.entries(readScienceGuest())) add(`sci/${k}`, v);
    for (const [k, v] of Object.entries(readAttendGuest())) add(`attend/${k}`, v);
    // 앞에 있는 기록이 최근 것이다. 날짜 안에서 그 순서가 남게 시각을 붙인다.
    list(json(ls.getItem(RECORDS_KEY))).forEach((r, i) => {
      const day = Date.parse(String((r as { date?: unknown })?.date));
      const id = `g${Math.random().toString(36).slice(2, 12)}${i.toString(36)}`;
      add(`hanja/record/${id}`, r, Number.isFinite(day) ? Math.max(LONG_AGO, day - i) : LONG_AGO);
    });
  } catch {
    // 저장소를 못 쓰면 옮길 기록도 없다.
  }
  return out;
}

/** 배운 기록이 있는지 (이름·하루 글자 수 같은 설정만 있으면 false) */
export const hasGuestProgress = () => guestChanges().some((c) => !/^(hanja\/(name|daily|grade|reps)|eng\/(today|mic|talk)|kor\/(today|today34|band)|sci\/mic)$/.test(c.item));

export function clearGuest() {
  try {
    for (const k of KEYS) window.localStorage.removeItem(k);
  } catch {
    // 지우지 못해도 다시 합치면 같은 결과가 된다.
  }
}
