"use client";

/** 아이를 고르지 않았을 때(로그인 전 등) 영어 진도를 두는 곳: { "word/cat": [상자, 날, 틀림], "read/cat": [...], today: [...], mic: 0|1 } */
export const ENGLISH_KEY = "english-progress-v1";

export function readEnglishGuest(): Record<string, unknown> {
  try {
    const v = JSON.parse(window.localStorage.getItem(ENGLISH_KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
