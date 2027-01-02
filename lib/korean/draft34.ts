"use client";

import { activeChild } from "@/lib/learn/local";

/** 쓰던 문단을 이 탭에만 잠깐 둔다. 새로 고치거나 다른 화면에 다녀와도 이어 쓸 수 있고, 탭을 닫으면 사라진다. */
const KEY = "korean-draft34-v1";
type Draft = { who: string; no: number; parts: [string, string, string] };
const me = () => activeChild()?.id ?? "";

export function readDraft34(): Draft | null {
  try {
    const d = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
    return d && d.who === me() && typeof d.no === "number" && Array.isArray(d.parts) && d.parts.length === 3 && d.parts.every((p: unknown) => typeof p === "string") ? d : null;
  } catch {
    return null;
  }
}

/** parts가 null이면 지운다 */
export function keepDraft34(no: number, parts: Draft["parts"] | null) {
  try {
    if (parts?.some((p) => p.trim())) window.sessionStorage.setItem(KEY, JSON.stringify({ who: me(), no, parts }));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // 저장소를 못 쓰면 쓰던 글을 남기지 못할 뿐, 쓰기는 할 수 있다.
  }
}
