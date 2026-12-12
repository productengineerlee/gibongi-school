"use client";

import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { hanjaForDay, todayIndex, type Hanja } from "./data";
import { dateKey } from "./store";

/**
 * 공부할 한자 묶음이 어디서 왔는지.
 * - day: 코드에 들어 있는 기본 묶음 (?day=N)
 * - date: 관리자가 날짜별로 고른 묶음 (?date=YYYY-MM-DD)
 */
export type SetRef = { kind: "day"; day: number } | { kind: "date"; date: string };

export type HanjaSet = {
  ref: SetRef;
  set: Hanja[];
  /** 오늘 묶음이면 true (링크에 날짜를 붙이지 않는다) */
  isToday: boolean;
};

export type DailyRow = { date: string; chars: Hanja[] };

/** 링크 뒤에 붙일 쿼리. 오늘 묶음이면 빈 문자열. */
export function setQuery(s: Pick<HanjaSet, "ref" | "isToday">) {
  if (s.isToday) return "";
  return s.ref.kind === "day" ? `?day=${s.ref.day}` : `?date=${s.ref.date}`;
}

/** 퀴즈 섞기에 쓰는 씨앗 값 */
export function setSeed(ref: SetRef) {
  if (ref.kind === "day") return ref.day * 7919;
  return Number(ref.date.replaceAll("-", "")) % 1_000_003;
}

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

const dailyCache = new Map<string, Promise<Hanja[] | null>>();

/** 그 날짜에 관리자가 고른 묶음. 없거나 못 읽으면 null. */
export function fetchDaily(date: string): Promise<Hanja[] | null> {
  if (!isSupabaseConfigured()) return Promise.resolve(null);
  const hit = dailyCache.get(date);
  if (hit) return hit;
  const p = (async () => {
    const { data, error } = await createClient().from("hanja_daily").select("chars").eq("date", date).maybeSingle();
    if (error || !data) return null;
    return normalizeChars(data.chars);
  })().catch(() => null);
  dailyCache.set(date, p);
  return p;
}

/**
 * 관리자가 고른 묶음들.
 * 기본은 오늘(포함) 이전, 최근 것부터. upcoming이면 내일부터, 가까운 날짜부터.
 */
export async function fetchRecentDaily(limit = 10, opts: { upcoming?: boolean } = {}): Promise<DailyRow[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const base = createClient().from("hanja_daily").select("date, chars");
    const query = opts.upcoming
      ? base.gt("date", dateKey()).order("date", { ascending: true })
      : base.lte("date", dateKey()).order("date", { ascending: false });
    const { data, error } = await query.limit(limit);
    if (error || !data) return [];
    return data.flatMap((row) => {
      const chars = normalizeChars(row.chars);
      return chars ? [{ date: String(row.date), chars }] : [];
    });
  } catch {
    return [];
  }
}

/** 관리자가 고친 뒤 화면이 새 값을 읽도록 캐시를 비운다. */
export function clearDailyCache() {
  dailyCache.clear();
}

function builtIn(day: number, isToday: boolean): HanjaSet {
  return { ref: { kind: "day", day }, set: hanjaForDay(day), isToday };
}

/**
 * 공부할 묶음을 고른다.
 * ?day= 가 있으면 기본 묶음, 아니면 그 날짜(없으면 오늘)에 관리자가 고른 묶음,
 * 그것도 없으면 오늘의 기본 묶음. 브라우저에서만 부른다.
 */
export function useHanjaSet(dayParam: number | null, dateParam: string | null): HanjaSet | null {
  const [loaded, setLoaded] = useState<{ key: string; value: HanjaSet } | null>(null);
  const today = dateKey();
  const date = dateParam ?? today;
  const key = `${dayParam}|${date}`;

  useEffect(() => {
    if (dayParam !== null) return;
    let alive = true;
    fetchDaily(date).then((chars) => {
      if (!alive) return;
      const value: HanjaSet = chars ? { ref: { kind: "date", date }, set: chars, isToday: date === today } : builtIn(todayIndex(), true);
      setLoaded({ key, value });
    });
    return () => {
      alive = false;
    };
  }, [dayParam, date, today, key]);

  const fixed = useMemo(() => (dayParam === null ? null : builtIn(dayParam, false)), [dayParam]);
  if (fixed) return fixed;
  return loaded?.key === key ? loaded.value : null;
}
