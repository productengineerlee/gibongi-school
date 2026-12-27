"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { EnglishWord } from "@/content/english/words";
import { validItem } from "@/lib/learn/items";
import { childItems, putItems, subscribeLearn } from "@/lib/learn/local";
import { ENGLISH_KEY, readEnglishGuest } from "./local";
import { afterFirst, afterReview, dayNumber, isRead, stateOf, todayOf, type EnglishState, type TodayState, type WordState } from "./plan";

/**
 * 어린이 영어 진도: 아이를 골랐으면 계정과 연동되는 곳(lib/learn)에, 아니면 이 기기에만 저장한다.
 * 항목 이름과 값의 모양은 lib/learn/items.ts에 적혀 있다.
 */
const EVENT = "english-progress";

function read(): string {
  const mine = childItems("eng/");
  return JSON.stringify(mine ? Object.fromEntries(mine.map(([k, v]) => [k, v])) : readEnglishGuest());
}

function parse(raw: string): EnglishState {
  const s: EnglishState = { words: {}, reads: {}, today: null, mic: null, talk: null };
  for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, unknown>)) {
    if (!validItem(`eng/${k}`, v)) continue;
    if (k === "today") s.today = v as TodayState;
    else if (k === "mic" || k === "talk") s[k] = v as 0 | 1;
    else if (k.startsWith("read/")) s.reads[k.slice("read/".length)] = v as WordState;
    else s.words[k.slice("word/".length)] = v as WordState;
  }
  return s;
}

function write(changes: Record<string, unknown>) {
  if (putItems(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`eng/${k}`, v])))) return;
  try {
    window.localStorage.setItem(ENGLISH_KEY, JSON.stringify({ ...readEnglishGuest(), ...changes }));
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
export function useEnglish(): EnglishState {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  return useMemo(() => parse(raw), [raw]);
}

/** 지금 저장된 진도 (버튼을 누를 때 읽는다) */
export const readEnglish = () => parse(read());

/** 1단계 단어와 2단계 읽는 단어는 철자가 같아도 따로 기록한다. */
const itemOf = (word: EnglishWord) => `${isRead(word) ? "read" : "word"}/${word.id}`;

/** 복습 문제의 첫 답을 기록한다. */
export function saveReview(word: EnglishWord, ok: boolean) {
  const old = stateOf(readEnglish(), word);
  if (old) write({ [itemOf(word)]: afterReview(old, ok, dayNumber()) });
}

/** 처음 만난 단어의 첫 확인 답을 기록한다. known: 배우기 전에 이미 알고 있었음 */
export function saveFirst(word: EnglishWord, known: boolean, ok: boolean) {
  const s = readEnglish();
  if (stateOf(s, word)) return;
  const day = dayNumber();
  const [, taught, met, done] = todayOf(s, day);
  write({
    [itemOf(word)]: afterFirst(known, ok, day),
    today: [day, taught + (known ? 0 : 1), met + 1, done],
  });
}

export function saveDone() {
  const day = dayNumber();
  const [, taught, met] = todayOf(readEnglish(), day);
  write({ today: [day, taught, met, 1] });
}

export const saveMic = (on: boolean) => write({ mic: on ? 1 : 0 });
/** AI 영어 친구를 써도 되는지 부모가 정한 것 */
export const saveTalk = (on: boolean) => write({ talk: on ? 1 : 0 });
