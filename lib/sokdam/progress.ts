"use client";

import { useSyncExternalStore } from "react";
import { SOKDAM_TOPICS, type SokdamTopic } from "@/content/sokdam";

/**
 * 속담 메뉴 진도: 이 기기(브라우저)에만 저장한다. 점수는 저장하지 않는다.
 * 카드를 보고 넘긴 속담 id를 기억한다.
 */
const KEY = "sokdam-learned-v2";
/** 예전(묶음 단위) 기록. 처음 읽을 때 속담 id로 옮기고 지운다. */
const OLD_KEY = "sokdam-progress-v1";
const OLD_SETS: Record<string, string[]> = {
  "mal-josim/1": ["mj01", "mj02", "mj03", "mj04", "mj05", "mj06", "mj07", "mj08", "mj09", "mj10"],
  "mal-josim/2": ["mj11", "mj12", "mj13", "mj14", "mj15", "mj16", "mj17", "mj18", "mj19", "mj20"],
};
const EVENT = "sokdam-progress";
const EMPTY = "[]";

function parse(raw: string | null): string[] {
  try {
    const v = JSON.parse(raw ?? EMPTY);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function migrate() {
  const old = window.localStorage.getItem(OLD_KEY);
  if (old === null) return;
  const ids = new Set(parse(window.localStorage.getItem(KEY)));
  for (const s of parse(old)) for (const id of OLD_SETS[s] ?? []) ids.add(id);
  window.localStorage.setItem(KEY, JSON.stringify([...ids]));
  window.localStorage.removeItem(OLD_KEY);
}

function read(): string {
  try {
    migrate();
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(ids: Set<string>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    // 저장소를 못 쓰면(사생활 보호 모드 등) 기록 없이 넘어간다.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

/** 배운 속담 id 목록. 서버 렌더와 첫 화면에서는 빈 목록이다. */
export function useLearned(): string[] {
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  return parse(raw);
}

/** 지금 저장된 배운 속담 (버튼을 누를 때 읽는다) */
export function readLearned(): string[] {
  return parse(read());
}

export function markLearned(id: string) {
  const ids = new Set(readLearned());
  if (ids.has(id)) return;
  ids.add(id);
  write(ids);
}

/** 주제 하나의 진도를 지운다. */
export function resetTopic(topic: SokdamTopic) {
  const mine = new Set(topic.items.map((i) => i.id));
  write(new Set(readLearned().filter((id) => !mine.has(id))));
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
