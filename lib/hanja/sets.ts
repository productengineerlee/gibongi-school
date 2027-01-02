"use client";

import { useState } from "react";
import type { Hanja } from "./data";
import { inGrade, nextChars, usePath, type LearningPath } from "./path";
import { useDaily, useGrade, useProgress, type Progress } from "./store";

/** DB에서 온 값을 화면에서 쓸 수 있는 모양으로 다듬는다. 이상하면 null. */
export function normalizeChars(raw: unknown): Hanja[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out: Hanja[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") return null;
    const r = x as Record<string, unknown>;
    if (typeof r.char !== "string" || typeof r.hun !== "string" || typeof r.eum !== "string") return null;
    if (typeof r.strokes !== "number" || r.strokes < 1) return null;
    const words = Array.isArray(r.words) ? r.words : [];
    out.push({
      char: r.char,
      hun: r.hun,
      eum: r.eum,
      strokes: r.strokes,
      story: typeof r.story === "string" ? r.story : "",
      words: words
        .filter((w): w is Record<string, unknown> => !!w && typeof w === "object")
        .map((w) => ({ word: String(w.word ?? ""), hanja: String(w.hanja ?? ""), meaning: String(w.meaning ?? "") }))
        .filter((w) => w.word),
    });
  }
  return out;
}

/** 링크에 붙이는 한자 묶음 쿼리 (?c=一二三) */
export const studyQuery = (chars: string) => `?c=${encodeURIComponent(chars)}`;

/** 퀴즈 섞기에 쓰는 씨앗 값 */
export function seedOf(chars: string) {
  let h = 7;
  for (const c of chars) h = (h * 31 + c.codePointAt(0)!) % 1_000_003;
  return h;
}

export type StudySet = { chars: string; set: Hanja[] };

/**
 * 배우기·퀴즈 화면의 한자 묶음.
 * ?c= 가 있으면 그 글자들, 없으면 학습 지도(고른 급수)에서 오늘 배울 글자.
 * 아빠 추천을 읽기 전에는 null.
 */
export function useStudySet(cParam: string | null): StudySet | null {
  const { path, ready } = usePath();
  const progress = useProgress();
  const [daily] = useDaily();
  const [grade] = useGrade();
  // 오늘 배울 글자는 화면을 연 순간의 진도로 정하고, 배우는 동안 바뀌지 않게 붙잡아 둔다.
  const [frozen, setFrozen] = useState<StudySet | null>(null);
  if (!ready) return null;
  if (frozen) return frozen;
  const value = studySet(inGrade(path, grade), progress, daily, cParam);
  setFrozen(value);
  return value;
}

export function studySet(path: LearningPath, progress: Progress, daily: number, cParam: string | null): StudySet {
  const wanted = cParam ? [...cParam] : nextChars(path, progress, daily);
  const set = wanted.map(path.lookup).filter((h): h is Hanja => !!h);
  return { chars: set.map((h) => h.char).join(""), set };
}
