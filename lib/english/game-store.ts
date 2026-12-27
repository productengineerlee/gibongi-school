"use client";

import { useMemo, useSyncExternalStore } from "react";
import { activeChild, subscribeLearn } from "@/lib/learn/local";
import { validPlay, type GameId, type GamePlay } from "./games";
import { dayNumber } from "./plan";

/** 게임 기록(별과 판 수). 아이마다 따로, 이 기기에만 둔다. 계정에는 올리지 않는다. */
const EVENT = "english-games";
const keyOf = () => `english-games-v1@${activeChild()?.id ?? "guest"}`;

function read(): string {
  try {
    return window.localStorage.getItem(keyOf()) ?? "[]";
  } catch {
    return "[]";
  }
}
function parse(raw: string): GamePlay[] {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter(validPlay) : [];
  } catch {
    return [];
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

export function useGamePlays(): GamePlay[] {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  return useMemo(() => parse(raw), [raw]);
}

export const readGamePlays = () => parse(read());

export function saveGamePlay(game: GameId, stars: number, mid: boolean) {
  const play: GamePlay = [dayNumber(), game, stars, mid ? 1 : 0];
  try {
    window.localStorage.setItem(keyOf(), JSON.stringify([...readGamePlays(), play]));
  } catch {
    // 저장소를 못 쓰면 별 없이 게임만 한다.
  }
  window.dispatchEvent(new Event(EVENT));
}
