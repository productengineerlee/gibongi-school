"use client";

/** 아이를 고르지 않았을 때(로그인 전 등) 과학 진도를 두는 곳: { "lesson/4-10-4": [날, 맞힌 수], mic: 1 } */
export const SCIENCE_KEY = "science-progress-v1";

export function readScienceGuest(): Record<string, unknown> {
  try {
    const v = JSON.parse(window.localStorage.getItem(SCIENCE_KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
