"use client";

/** 아이를 고르지 않았을 때(로그인 전 등) 배운 속담 id를 두는 곳 */
export const SOKDAM_KEY = "sokdam-learned-v2";
/** 예전(묶음 단위) 기록. 처음 읽을 때 속담 id로 옮기고 지운다. */
const OLD_KEY = "sokdam-progress-v1";
const OLD_SETS: Record<string, string[]> = {
  "mal-josim/1": ["mj01", "mj02", "mj03", "mj04", "mj05", "mj06", "mj07", "mj08", "mj09", "mj10"],
  "mal-josim/2": ["mj11", "mj12", "mj13", "mj14", "mj15", "mj16", "mj17", "mj18", "mj19", "mj20"],
};
const EMPTY = "[]";

export function parseIds(raw: string | null): string[] {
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
  const ids = new Set(parseIds(window.localStorage.getItem(SOKDAM_KEY)));
  for (const s of parseIds(old)) for (const id of OLD_SETS[s] ?? []) ids.add(id);
  window.localStorage.setItem(SOKDAM_KEY, JSON.stringify([...ids]));
  window.localStorage.removeItem(OLD_KEY);
}

export function readSokdamRaw(): string {
  try {
    migrate();
    return window.localStorage.getItem(SOKDAM_KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}
