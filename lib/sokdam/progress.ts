"use client";

import { useSyncExternalStore } from "react";
import { SOKDAM_TOPICS, type SokdamTopic } from "@/content/sokdam";
import { childItems, putItems, subscribeLearn } from "@/lib/learn/local";
import { SOKDAM_KEY, parseIds, readSokdamRaw } from "./local";

/**
 * 속담 메뉴 진도: 아이를 골랐으면 계정과 연동되는 곳(lib/learn)에, 아니면 이 기기에만 저장한다. 점수는 저장하지 않는다.
 * 카드를 보고 넘긴 속담 id를 기억한다.
 */
const EVENT = "sokdam-progress";
const EMPTY = "[]";

function read(): string {
  const mine = childItems("sokdam/");
  if (mine) return JSON.stringify(mine.filter(([, v]) => v === 1).map(([id]) => id));
  return readSokdamRaw();
}

/** 배움(1) 또는 지움(0) */
function write(ids: string[], v: 0 | 1) {
  if (putItems(Object.fromEntries(ids.map((id) => [`sokdam/${id}`, v])))) return;
  const next = new Set(readLearned());
  for (const id of ids) if (v) next.add(id); else next.delete(id);
  try {
    window.localStorage.setItem(SOKDAM_KEY, JSON.stringify([...next]));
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

/** 배운 속담 id 목록. 서버 렌더와 첫 화면에서는 빈 목록이다. */
export function useLearned(): string[] {
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  return parseIds(raw);
}

/** 지금 저장된 배운 속담 (버튼을 누를 때 읽는다) */
export function readLearned(): string[] {
  return parseIds(read());
}

export function markLearned(id: string) {
  if (!readLearned().includes(id)) write([id], 1);
}

/** 주제 하나의 진도를 지운다. */
export function resetTopic(topic: SokdamTopic) {
  const learned = readLearned();
  write(topic.items.map((i) => i.id).filter((id) => learned.includes(id)), 0);
}

export function learnedCount(learned: string[], topic: SokdamTopic) {
  return topic.items.filter((i) => learned.includes(i.id)).length;
}

export function isTopicLearned(learned: string[], topic: SokdamTopic) {
  return learnedCount(learned, topic) === topic.items.length;
}

export function learnedTopics(learned: string[]) {
  return SOKDAM_TOPICS.filter((t) => isTopicLearned(learned, t));
}

/** 오늘 볼 속담: 안 배운 것부터 순서대로 n개. 다 배웠으면 복습으로 무작위 n개. */
export function pickToday(topic: SokdamTopic, n: number): { ids: string[]; review: boolean } {
  const learned = readLearned();
  const fresh = topic.items.filter((i) => !learned.includes(i.id));
  if (fresh.length) return { ids: fresh.slice(0, n).map((i) => i.id), review: false };
  const all = [...topic.items];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return { ids: all.slice(0, n).map((i) => i.id), review: true };
}

/** 종합퀴즈는 주제를 이만큼 배우면 열린다. */
export const MIX_UNLOCK = 2;
