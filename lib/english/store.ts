import type { ParentGate } from "@/lib/tutor/server";
import type { EnglishDay } from "./rewards";

/** 초등영어 출석·하루 기록 서버 저장소. 표는 supabase/tutor/15_english_days.sql. */
type Gate = Extract<ParentGate, { ok: true }>;

const DAY_MS = 86_400_000;
export const isoDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** from일부터의 하루 기록 (앞선 날부터). missing: 표가 아직 없음, null: 잠깐의 오류 */
export async function loadDays(gate: Gate, childId: string, from: number): Promise<EnglishDay[] | "missing" | null> {
  const { data, error } = await gate.supabase
    .from("english_days")
    .select("day, active_seconds, says, learned, reviewed")
    .eq("parent_email", gate.email)
    .eq("child_id", childId)
    .gte("day", isoDay(from))
    .order("day");
  if (error) return ["PGRST205", "42P01"].includes(error.code) ? "missing" : null;
  return (data as { day: string; active_seconds: number; says: string[]; learned: boolean; reviewed: boolean }[]).map((r) => ({
    day: Date.parse(r.day) / DAY_MS,
    seconds: r.active_seconds,
    says: r.says.length,
    learned: r.learned,
    reviewed: r.reviewed,
  }));
}

export type TalkDay = { day: string; seconds: number };

/** from일부터의 AI 영어 친구 대화 (supabase/tutor/16_english_talks.sql). missing: 표가 아직 없음, null: 잠깐의 오류 */
export async function loadTalks(gate: Gate, childId: string, from: number): Promise<TalkDay[] | "missing" | null> {
  const { data, error } = await gate.supabase.from("english_talks").select("day, seconds").eq("parent_email", gate.email).eq("child_id", childId).gte("day", isoDay(from));
  if (error) return ["PGRST205", "42P01"].includes(error.code) ? "missing" : null;
  return data as TalkDay[];
}
