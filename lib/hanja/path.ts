"use client";

import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import type { Hanja } from "./data";
import { GRADE7B_UNITS, GRADE7_UNITS, GRADE8_UNITS, RULES, hanjaOf, type GradeChoice, type Unit } from "./grade8";
import { normalizeChars } from "./sets";
import type { Progress } from "./store";

/** 아빠 추천 묶음 (관리자 화면에서 만든다) */
export type Pick = { id: string; title: string; chars: Hanja[]; after: string; updatedAt: string };

/** 아빠 추천을 넣을 수 있는 자리 */
export const PLACES: { id: string; label: string }[] = [
  { id: "start", label: "8급 맨 앞 (필순 7원칙 바로 다음)" },
  ...GRADE8_UNITS.map((u) => ({ id: u.id, label: `'${u.title}' 묶음 다음` })),
  { id: "end", label: "8급 맨 뒤 (7급Ⅱ 바로 앞)" },
  ...GRADE7B_UNITS.map((u) => ({ id: u.id, label: `7급Ⅱ '${u.title}' 묶음 다음` })),
  ...GRADE7_UNITS.map((u) => ({ id: u.id, label: `7급 '${u.title}' 묶음 다음` })),
];

let picksCache: Promise<Pick[]> | null = null;

export function fetchPicks(): Promise<Pick[]> {
  if (!isSupabaseConfigured()) return Promise.resolve([]);
  picksCache ??= (async () => {
    const { data, error } = await createClient()
      .from("hanja_picks")
      .select("id, title, chars, after_unit, updated_at")
      .order("updated_at", { ascending: true });
    if (error || !data) return [];
    return data.flatMap((r) => {
      const chars = normalizeChars(r.chars);
      return chars ? [{ id: String(r.id), title: String(r.title), chars, after: String(r.after_unit), updatedAt: String(r.updated_at) }] : [];
    });
  })().catch(() => []);
  return picksCache;
}

export function clearPicksCache() {
  picksCache = null;
}

export type LearningPath = {
  /** 필순 7원칙 다음에 오는 묶음들 (8급 → 7급Ⅱ → 7급, 사이사이 아빠 추천), 배우는 순서대로 */
  units: Unit[];
  /** 글자의 학습 정보 (아빠 추천의 설명이 기본 설명보다 앞선다) */
  lookup: (char: string) => Hanja | null;
};

export function buildPath(picks: Pick[]): LearningPath {
  const dad = (p: Pick): Unit => ({ id: `pick:${p.id}`, title: p.title, emoji: "⭐", chars: p.chars.map((h) => h.char).join(""), kind: "dad" });
  const at = (place: string) => picks.filter((p) => p.after === place).map(dad);
  const known = new Set(["start", ...[...GRADE8_UNITS, ...GRADE7B_UNITS, ...GRADE7_UNITS].map((u) => u.id)]);
  const withPicks = (list: Unit[]) => list.flatMap((u) => [u, ...at(u.id)]);
  const units = [...at("start"), ...withPicks(GRADE8_UNITS), ...picks.filter((p) => !known.has(p.after)).map(dad), ...withPicks(GRADE7B_UNITS), ...withPicks(GRADE7_UNITS)];
  const custom = new Map(picks.flatMap((p) => p.chars.map((h) => [h.char, h] as const)));
  return {
    units,
    lookup: (c) => {
      const base = hanjaOf(c);
      const mine = custom.get(c);
      if (!mine) return base;
      if (!base) return mine;
      return { ...base, story: mine.story || base.story, words: mine.words.length ? mine.words : base.words };
    },
  };
}

/** 학습 지도. 아빠 추천을 읽기 전에는 급수 묶음만 담아 돌려준다. */
export function usePath(): { path: LearningPath; ready: boolean } {
  const [picks, setPicks] = useState<Pick[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetchPicks().then((p) => alive && setPicks(p));
    return () => {
      alive = false;
    };
  }, []);
  const path = useMemo(() => buildPath(picks ?? []), [picks]);
  return { path, ready: picks !== null };
}

/** 고른 급수의 묶음만 남긴다. 아빠 추천은 바로 앞 묶음의 급수를 따른다(맨 앞이면 8급). */
export function inGrade(path: LearningPath, grade: GradeChoice): LearningPath {
  if (grade === "all") return path;
  let section: GradeChoice = "grade8";
  const units = path.units.filter((u) => {
    if (u.kind !== "dad") section = u.kind;
    return section === grade;
  });
  return { ...path, units };
}

/** 배우는 순서대로 펼친 글자 (같은 글자는 처음 나온 자리만) */
export function pathChars(path: LearningPath): string[] {
  return [...new Set(path.units.flatMap((u) => [...u.chars]))];
}

export const rulesDone = (p: Progress) => RULES.every((_, i) => p.rules.includes(i));

/** 오늘 새로 배울 글자: 아직 다 따라 쓰지 않은 글자를 순서대로 n개 */
export function nextChars(path: LearningPath, p: Progress, n: number): string[] {
  return pathChars(path)
    .filter((c) => !p.learned.includes(c))
    .slice(0, n);
}

/** 다시 볼 글자: 따라 쓰기는 마쳤지만 퀴즈에서 틀린 글자 (아직 안 마친 글자는 오늘 배울 한자에 나온다) */
export function reviewChars(path: LearningPath, p: Progress): string[] {
  return pathChars(path).filter((c) => p.missed.includes(c) && p.learned.includes(c));
}

/** 그 글자가 들어 있는 묶음 */
export function unitOf(path: LearningPath, char: string): Unit | undefined {
  return path.units.find((u) => u.chars.includes(char));
}
