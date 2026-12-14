/**
 * 주간 보고서에 필요한 한 주 기록 읽기. 부모 로그인(RLS)으로 읽으므로 자기 아이 기록만 나온다.
 * 집계는 reports.ts의 순수 함수가 한다.
 */

import type { Child } from "./children";
import { loadMastery } from "./lesson-store";
import { isScriptKind } from "./lesson";
import { buildWeekReport, weekOf, type DecisionIn, type FlagIn, type ItemIn, type LessonIn, type SessionIn, type TraceIn, type WeekReport } from "./reports";
import type { ParentGate } from "./server";

type Gate = Extract<ParentGate, { ok: true }>;

const LESSON_COLUMNS = "id, objective_id, kind, status, result, state, started_at, finished_at";
const ITEM_COLUMNS = "lesson_id, idx, purpose, objective_id, target, given, seconds, counted_one_by_one, hint_level, verdict, misconception_id";
const TRACE_COLUMNS = "lesson_id, objective_id, kind, action, chosen, sound, ladder_level, created_at";

/** day가 든 주의 보고서. day가 잘못됐으면 null */
export async function loadWeekReport(gate: Gate, child: Pick<Child, "id" | "max_stage">, day: string): Promise<WeekReport | null> {
  const week = weekOf(day);
  if (!week) return null;
  const db = gate.supabase;
  const [sessions, lessons, traces, decisions, flags, mastery] = await Promise.all([
    db.from("tutor_sessions").select("day, active_seconds, end_reason").eq("child_id", child.id).gte("day", week.start).lte("day", week.end),
    db.from("tutor_lessons").select(LESSON_COLUMNS).eq("child_id", child.id).gte("started_at", week.fromIso).lt("started_at", week.toIso).limit(200),
    db.from("tutor_traces").select(TRACE_COLUMNS).eq("child_id", child.id).gte("created_at", week.fromIso).lt("created_at", week.toIso).limit(2000),
    db.from("tutor_decisions").select("objective_id, decision, reason, created_at").eq("child_id", child.id).gte("created_at", week.fromIso).lt("created_at", week.toIso).limit(500),
    db.from("tutor_flags").select("id, excerpt, seen_at, created_at").eq("child_id", child.id).gte("created_at", week.fromIso).lt("created_at", week.toIso).limit(50),
    loadMastery(gate, child.id),
  ]);
  const lessonRows = (lessons.data ?? []) as LessonIn[];
  const ids = lessonRows.map((l) => l.id);
  const items = ids.length ? await db.from("tutor_lesson_items").select(ITEM_COLUMNS).in("lesson_id", ids).limit(3000) : { data: [] };

  // 이번 주에 다룬 목표의 승인된 대본에서 '집에서 해 볼 놀이'
  const objectiveIds = [...new Set(lessonRows.filter((l) => isScriptKind(l.kind)).map((l) => l.objective_id))];
  const homePlays = new Map<string, string>();
  if (objectiveIds.length) {
    const { data } = await db.from("tutor_scripts").select("objective_id, home:script->parent->>homePlay").in("objective_id", objectiveIds).eq("status", "approved");
    for (const r of (data ?? []) as {
      objective_id: string;
      home: string | null;
    }[])
      if (r.home) homePlays.set(r.objective_id, r.home);
  }

  return buildWeekReport({
    week,
    sessions: (sessions.data ?? []) as SessionIn[],
    lessons: lessonRows,
    items: (items.data ?? []) as ItemIn[],
    traces: (traces.data ?? []) as TraceIn[],
    decisions: (decisions.data ?? []) as DecisionIn[],
    flags: (flags.data ?? []) as FlagIn[],
    mastery: mastery.map,
    maxStage: child.max_stage,
    homePlays,
  });
}
