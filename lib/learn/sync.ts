"use client";

import { useSyncExternalStore } from "react";
import { clearGuest, guestChanges, hasGuestProgress } from "./guest";
import { MAX_CHANGES, type LearnChild, type SyncReply } from "./items";
import { activeChild, addToChild, applyServer, pendingChanges, setActiveChild, subscribeLearn } from "./local";

/**
 * 이 기기의 기록을 계정과 맞춘다: 화면을 열 때, 다시 돌아올 때, 기록이 바뀌고 잠시 뒤.
 * 인터넷이 끊기거나 로그인이 풀려도 기록은 기기에 남고, 다음에 맞출 때 올라간다.
 */
export type SyncStatus = {
  /** loading 처음 확인하는 중, choose 누구의 기록인지 골라야 함, no_child 아이 프로필이 없음 */
  phase: "loading" | "signed_out" | "not_ready" | "no_child" | "choose" | "linked" | "error";
  children: LearnChild[];
};

const LOADING: SyncStatus = { phase: "loading", children: [] };
let status = LOADING;
const listeners = new Set<() => void>();
function setStatus(phase: SyncStatus["phase"], children = status.children) {
  status = { phase, children };
  listeners.forEach((l) => l());
}

let running = false;
let again = false;
let lastRun = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

const post = (child: LearnChild | null, changes: unknown[], keepalive = false) =>
  fetch("/api/learn", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ child: child?.id, changes }),
    keepalive,
  });

export async function syncNow() {
  if (running) {
    again = true;
    return;
  }
  running = true;
  lastRun = Date.now();
  try {
    do {
      again = false;
      again = (await round()) || again;
    } while (again);
  } catch {
    setStatus("error");
  } finally {
    running = false;
  }
}

/** 한 번 주고받는다. 이어서 한 번 더 해야 하면 true */
async function round(): Promise<boolean> {
  const child = activeChild();
  const sent = child ? pendingChanges(child.id).slice(0, MAX_CHANGES) : [];
  const res = await post(child, sent);
  if (!res.ok) throw new Error(String(res.status));
  const reply = (await res.json()) as SyncReply;
  if (reply.state !== "ready") {
    setStatus(reply.state, []);
    return false;
  }
  // 기다리는 사이에 아이를 바꿨으면 바뀐 아이로 다시 한다.
  if (activeChild()?.id !== child?.id) return true;

  if (child && reply.items) {
    applyServer(child.id, reply.items, sent);
    const now = reply.children.find((c) => c.id === child.id);
    if (now && now.nickname !== child.nickname) setActiveChild(now);
    setStatus("linked", reply.children);
    return pendingChanges(child.id).length > 0;
  }
  // 다른 계정으로 로그인했거나 지운 아이다.
  if (child) setActiveChild(null);
  if (reply.children.length === 0) {
    setStatus("no_child", []);
    return false;
  }
  // 아이가 한 명이고 이 기기에 옮길 기록이 없으면 물을 것이 없다.
  if (reply.children.length === 1 && !hasGuestProgress()) {
    if (addToChild(reply.children[0].id, guestChanges())) clearGuest();
    setActiveChild(reply.children[0]);
    if (activeChild()) return true;
  }
  setStatus("choose", reply.children);
  return false;
}

/** 아이를 고른다. merge면 이 기기에 있던 기록을 그 아이의 기록에 합친다. */
export function chooseChild(child: LearnChild, merge: boolean) {
  if (merge && addToChild(child.id, guestChanges())) clearGuest();
  setActiveChild(child);
  setStatus(activeChild() ? "linked" : "error");
  void syncNow();
}

/** 화면이 떠 있는 동안 기록을 맞춘다. 돌려주는 함수로 멈춘다. */
export function startSync() {
  void syncNow();
  const offStore = subscribeLearn(() => {
    const child = activeChild();
    if (!child || pendingChanges(child.id).length === 0) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, 1500);
  });
  const onVisible = () => {
    if (document.visibilityState === "visible") {
      if (Date.now() - lastRun > 5000) void syncNow();
      return;
    }
    // 화면을 닫을 때: 답을 기다리지 않고 올린다. 올렸다는 표시는 다음에 맞출 때 지운다.
    const child = activeChild();
    const changes = child ? pendingChanges(child.id).slice(0, MAX_CHANGES) : [];
    if (changes.length) post(child, changes, true).catch(() => {});
  };
  const onOnline = () => void syncNow();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("online", onOnline);
  return () => {
    offStore();
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("online", onOnline);
  };
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => status,
    () => LOADING,
  );
}

export function useActiveChild(): LearnChild | null {
  return useSyncExternalStore(subscribeLearn, activeChild, () => null);
}
