"use client";

import { useSyncExternalStore } from "react";
import { SOKDAM_TOPICS, type SokdamTopic } from "@/content/sokdam";

/**
 * 속담 메뉴 진도: 이 기기(브라우저)에만 저장한다. 점수는 저장하지 않는다.
 * 끝까지 본 묶음을 "주제id/묶음id"로 기억한다.
 */
const KEY = "sokdam-progress-v1";
const EVENT = "sokdam-progress";
const EMPTY = "[]";

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function parse(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** 끝낸 묶음 목록. 서버 렌더와 첫 화면에서는 빈 목록이다. */
export function useDoneSets(): string[] {
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  return parse(raw);
}

export function markSetDone(topicId: string, setId: string) {
  const done = new Set(parse(read()));
  done.add(`${topicId}/${setId}`);
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...done]));
  } catch {
    // 저장소를 못 쓰면(사생활 보호 모드 등) 기록 없이 넘어간다.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function resetProgress() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function isSetDone(done: string[], topicId: string, setId: string) {
  return done.includes(`${topicId}/${setId}`);
}

export function isTopicLearned(done: string[], topic: SokdamTopic) {
  return topic.sets.every((s) => isSetDone(done, topic.id, s.id));
}

export function learnedTopics(done: string[]) {
  return SOKDAM_TOPICS.filter((t) => isTopicLearned(done, t));
}

/** 종합퀴즈는 주제를 이만큼 배우면 열린다. */
export const MIX_UNLOCK = 2;
