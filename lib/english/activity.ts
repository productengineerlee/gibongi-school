"use client";

import { useSyncExternalStore } from "react";
import { markAttend } from "@/lib/attend/store";
import { activeChild } from "@/lib/learn/local";
import { dayNumber } from "./plan";
import { ATTEND_SECONDS, type DayLog, type EnglishDay, type RewardReply } from "./rewards";

/**
 * 어린이 영어 공부 시간과 활동. 고른 아이마다 이 기기에 하루치씩 두었다가 계정에 올린다.
 * 늘 그날의 전체 값을 보내고 서버가 합치므로, 다시 보내도 두 번 쌓이지 않는다.
 * 아이를 고르지 않았으면(로그인 전 등) 기록하지 않는다.
 */
const KEEP_DAYS = 7;
const TICK_MS = 5000;
/** 이만큼 아무 활동이 없으면 시간을 멈춘다 */
const IDLE_MS = 60_000;
const FLUSH_MS = 60_000;

/** dirty: 아직 계정에 올리지 않음 */
type Stored = DayLog & { dirty?: boolean };

const logKey = (child: string) => `english-days-v1@${child}`;
const DEVICE_KEY = "english-device-v1";

function read(child: string): Stored[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(logKey(child)) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function write(child: string, days: Stored[]) {
  try {
    window.localStorage.setItem(logKey(child), JSON.stringify(days.filter((d) => d.day >= dayNumber() - KEEP_DAYS)));
  } catch {
    // 저장소를 못 쓰면 출석과 점수 없이 공부만 한다.
  }
  emit();
}
function device(): string {
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join("");
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

function change(edit: (d: Stored) => Partial<DayLog> | null) {
  const child = activeChild();
  if (!child) return;
  const day = dayNumber();
  const days = read(child.id);
  const old = days.find((d) => d.day === day) ?? { day, seconds: 0, says: [], learned: false, reviewed: false };
  const patch = edit(old);
  if (patch) write(child.id, [...days.filter((d) => d.day !== day), { ...old, ...patch, dirty: true }]);
}

/** 카드 하나를 따라 말했다 (맞고 틀림과 관계없이) */
export const logSay = (id: string) => change((d) => (d.says.includes(id) ? null : { says: [...d.says, id] }));

export function logReviewed() {
  change((d) => (d.reviewed ? null : { reviewed: true }));
  void flush();
}

/** 오늘의 학습을 마쳤다. 복습은 늘 앞에 있으므로 복습도 마친 것이다. */
export function logLearned() {
  change((d) => (d.learned ? null : { learned: true, reviewed: true }));
  void flush();
}

// ── 계정에 올리고 점수 받기 ──
export type Rewards = { child: string | null; phase: "loading" | "error" | RewardReply["state"]; days: EnglishDay[]; balance: number };
const EMPTY: Rewards = { child: null, phase: "loading", days: [], balance: 0 };
let server = EMPTY;
/** 화면이 읽는 값: 서버의 기록에 이 기기의 오늘 기록을 더한 것 */
let view = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  const child = activeChild();
  if (!child) view = EMPTY;
  else {
    const base = server.child === child.id ? server : { ...EMPTY, child: child.id };
    const day = dayNumber();
    const mine = read(child.id).find((d) => d.day === day);
    const saved = base.days.find((d) => d.day === day);
    const today = mine && {
      day,
      seconds: Math.max(mine.seconds, saved?.seconds ?? 0),
      says: Math.max(mine.says.length, saved?.says ?? 0),
      learned: mine.learned || Boolean(saved?.learned),
      reviewed: mine.reviewed || Boolean(saved?.reviewed),
    };
    view = { ...base, days: today ? [...base.days.filter((d) => d.day !== day), today] : base.days };
  }
  listeners.forEach((l) => l());
}

export function useRewards(): Rewards {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => view,
    () => EMPTY,
  );
}

let running = false;
let again = false;
let lastFlush = 0;

const post = (child: string, days: Stored[], keepalive = false) =>
  fetch("/api/english", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ child, device: device(), days: days.map(({ day, seconds, says, learned, reviewed }) => ({ day, seconds, says, learned, reviewed })) }),
    keepalive,
  });

/** 아직 올리지 않은 날을 올리고 점수를 새로 받는다. */
export async function flush() {
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    do {
      again = false;
      const child = activeChild()?.id;
      if (!child) break;
      lastFlush = Date.now();
      const sent = read(child).filter((d) => d.dirty);
      let next: Rewards;
      try {
        const res = await post(child, sent);
        if (!res.ok) throw new Error(String(res.status));
        const r = (await res.json()) as RewardReply;
        next = r.state === "ready" ? { child, phase: "ready", days: r.days, balance: r.balance } : { ...EMPTY, child, phase: r.state };
        if (r.state === "ready" && sent.length) {
          // 보내는 사이에 바뀐 날은 다음에 다시 보낸다.
          const was = new Map(sent.map((d) => [d.day, JSON.stringify(d)]));
          write(child, read(child).map((d) => (was.get(d.day) === JSON.stringify(d) ? { ...d, dirty: false } : d)));
        }
      } catch {
        next = { ...(server.child === child ? server : EMPTY), child, phase: "error" };
      }
      server = next;
      emit();
    } while (again);
  } finally {
    running = false;
  }
}

/** 영어 화면이 떠 있는 동안 공부 시간을 잰다. 돌려주는 함수로 멈춘다. */
export function startTracking() {
  emit();
  void flush();
  let lastActive = Date.now();
  let lastTick = Date.now();
  const touch = () => {
    lastActive = Date.now();
  };
  const tick = setInterval(() => {
    const now = Date.now();
    // 컴퓨터가 잠들었다 깨어도 그 시간은 세지 않는다.
    const passed = Math.min(now - lastTick, TICK_MS * 2);
    lastTick = now;
    if (document.visibilityState !== "visible" || now - lastActive > IDLE_MS) return;
    let reached = false;
    change((d) => {
      const seconds = d.seconds + Math.round(passed / 1000);
      reached = d.seconds < ATTEND_SECONDS && seconds >= ATTEND_SECONDS;
      return { seconds };
    });
    if (reached) markAttend();
    if (reached || now - lastFlush > FLUSH_MS) void flush();
  }, TICK_MS);
  const onVisible = () => {
    if (document.visibilityState === "visible") {
      touch();
      lastTick = Date.now();
      void flush();
      return;
    }
    // 화면을 닫을 때: 답을 기다리지 않고 올린다. 올렸다는 표시는 다음에 올릴 때 지운다.
    const child = activeChild()?.id;
    const days = child ? read(child).filter((d) => d.dirty) : [];
    if (child && days.length) post(child, days, true).catch(() => {});
  };
  const events = ["pointerdown", "keydown", "scroll"] as const;
  events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    clearInterval(tick);
    events.forEach((e) => window.removeEventListener(e, touch));
    document.removeEventListener("visibilitychange", onVisible);
    void flush();
  };
}
