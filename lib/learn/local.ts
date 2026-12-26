"use client";

import { keepsMax, type Change, type LearnChild, type ServerItems } from "./items";

/**
 * 고른 아이의 기록을 이 기기에 두는 곳. 화면은 늘 여기서 읽고 쓰고, 계정과는 sync.ts가 뒤에서 맞춘다.
 * 아이를 고르지 않았으면(로그인 전 등) 메뉴마다 예전처럼 자기 키에 저장한다.
 */
const CHILD_KEY = "learn-child-v1";
const itemsKey = (id: string) => `learn-items-v1@${id}`;
const EVENT = "learn-store";

/** v 값, t 바뀐 시각, d 아직 계정에 올리지 않음 */
type Entry = { v: unknown; t: number; d?: 1 };
type Items = Record<string, Entry>;

function get(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function set(key: string, value: string | null): boolean {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    // 저장소를 못 쓰면(사생활 보호 모드 등) 기록 없이 넘어간다.
    return false;
  }
}
const notify = () => window.dispatchEvent(new Event(EVENT));

export function subscribeLearn(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

let childCache: { raw: string | null; child: LearnChild | null } = { raw: null, child: null };
export function activeChild(): LearnChild | null {
  const raw = get(CHILD_KEY);
  if (raw !== childCache.raw) {
    let child: LearnChild | null = null;
    try {
      const v = JSON.parse(raw ?? "null");
      if (typeof v?.id === "string" && typeof v?.nickname === "string") child = { id: v.id, nickname: v.nickname };
    } catch {
      // 읽을 수 없으면 고르지 않은 것으로 본다.
    }
    childCache = { raw, child };
  }
  return childCache.child;
}
export function setActiveChild(child: LearnChild | null) {
  set(CHILD_KEY, child && JSON.stringify({ id: child.id, nickname: child.nickname }));
  notify();
}

let itemsCache: { key: string; raw: string | null; items: Items } = { key: "", raw: null, items: {} };
function readItems(childId: string): Items {
  const key = itemsKey(childId);
  const raw = get(key);
  if (itemsCache.key !== key || itemsCache.raw !== raw) {
    let items: Items = {};
    try {
      const v = JSON.parse(raw ?? "{}");
      if (v && typeof v === "object" && !Array.isArray(v)) items = v;
    } catch {
      // 읽을 수 없으면 계정의 기록으로 다시 채운다.
    }
    itemsCache = { key, raw, items };
  }
  return itemsCache.items;
}

/** 고른 아이의 기록에서 prefix로 시작하는 것: [나머지 이름, 값, 바뀐 시각]. 아이를 고르지 않았으면 null */
export function childItems(prefix: string): [string, unknown, number][] | null {
  const child = activeChild();
  if (!child) return null;
  return Object.entries(readItems(child.id))
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, e]) => [k.slice(prefix.length), e.v, e.t]);
}

/** 고른 아이의 기록을 바꾼다. 아이를 고르지 않았으면 false (메뉴가 예전 자리에 저장한다). */
export function putItems(changes: Record<string, unknown>): boolean {
  const child = activeChild();
  if (!child) return false;
  const items = { ...readItems(child.id) };
  let changed = false;
  for (const [item, v] of Object.entries(changes)) {
    const old = items[item];
    if (old && (keepsMax(item) ? Number(old.v) >= Number(v) : old.v === v)) continue;
    items[item] = { v, t: Date.now(), d: 1 };
    changed = true;
  }
  if (changed) {
    set(itemsKey(child.id), JSON.stringify(items));
    notify();
  }
  return true;
}

/**
 * 아이를 고르기 전에 이 기기에 쌓인 기록을 아이의 기록에 더한다.
 * 이미 있는 항목은 그대로 두고, 별은 큰 값을 남긴다. 저장했으면 true.
 */
export function addToChild(childId: string, guest: Change[]): boolean {
  const items = { ...readItems(childId) };
  for (const { item, v, t } of guest) {
    const old = items[item];
    if (!old || (keepsMax(item) && Number(v) > Number(old.v))) items[item] = { v, t, d: 1 };
  }
  return set(itemsKey(childId), JSON.stringify(items));
}

/** 아직 계정에 올리지 않은 변경 */
export function pendingChanges(childId: string): Change[] {
  return Object.entries(readItems(childId))
    .filter(([, e]) => e.d)
    .map(([item, e]) => ({ item, v: e.v, t: e.t }));
}

/** 계정에서 받은 기록으로 바꾼다. 보내는 사이에 새로 바뀐 것은 남겨 두고 다음에 보낸다. */
export function applyServer(childId: string, server: ServerItems, sent: Change[]) {
  const sentAt = new Map(sent.map((c) => [c.item, c]));
  const next: Items = {};
  for (const [item, [v, t]] of Object.entries(server)) next[item] = { v, t };
  for (const [item, e] of Object.entries(readItems(childId))) {
    const s = sentAt.get(item);
    if (e.d && !(s && s.t === e.t && JSON.stringify(s.v) === JSON.stringify(e.v))) next[item] = e;
  }
  const raw = JSON.stringify(next);
  if (raw === get(itemsKey(childId))) return;
  set(itemsKey(childId), raw);
  notify();
}
