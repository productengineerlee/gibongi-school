"use client";

/** 아이를 고르지 않았을 때(로그인 전 등) 국어 진도를 두는 곳: { "word/3-2": [상자, 날, 틀림], today: [...] } */
export const KOREAN_KEY = "korean-progress-v1";

export function readKoreanGuest(): Record<string, unknown> {
  try {
    const v = JSON.parse(window.localStorage.getItem(KOREAN_KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
