"use client";

/** 아이를 고르지 않았을 때(로그인 전 등) 출석을 두는 곳: { 날짜 번호: 1 | 2 } */
export const ATTEND_KEY = "attend-v1";

export function readAttendGuest(): Record<string, unknown> {
  try {
    const v = JSON.parse(window.localStorage.getItem(ATTEND_KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
