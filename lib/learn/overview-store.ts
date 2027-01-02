import { recentRounds, roundRecord } from "@/lib/ox/store";
import type { Child } from "@/lib/tutor/children";
import { OBJECTIVES } from "@/lib/tutor/curriculum";
import { kstDay } from "@/lib/tutor/lesson-store";
import { loadWeekReport } from "@/lib/tutor/report-store";
import { templateSummary } from "@/lib/tutor/reports";
import type { ParentGate } from "@/lib/tutor/server";
import { summarizeLearning, type DayEntry, type ProgressRow } from "./summary";

type Gate = Extract<ParentGate, { ok: true }>;

/** 한 번에 읽는 줄 수 (Supabase가 한 번에 돌려주는 최대) */
const PAGE = 1000;
/** 날짜별 기록에 보여 줄 날 수 */
const DAYS = 14;

/** 연동된 기록 전부. 읽지 못하면 null (0으로 보여 주지 않게) */
async function loadProgress(gate: Gate, childId: string): Promise<ProgressRow[] | null> {
  const rows: ProgressRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await gate.supabase
      .from("learn_progress")
      .select("item, value, changed_at")
      .eq("parent_email", gate.email)
      .eq("child_id", childId)
      .order("item")
      .range(from, from + PAGE - 1);
    if (error) return null;
    rows.push(...((data ?? []) as ProgressRow[]));
    if ((data ?? []).length < PAGE) return rows;
  }
}

type LessonRow = { objective_id: string; status: string; started_at: string; state: { preview?: boolean } | null };

/** '내 점수' 화면: 아이 한 명의 모든 과목 기록 */
export async function loadOverview(gate: Gate, child: Child) {
  const [progress, rounds, week, lessons] = await Promise.all([
    loadProgress(gate, child.id),
    recentRounds(gate, child.id, 50),
    loadWeekReport(gate, child, kstDay()),
    gate.supabase
      .from("tutor_lessons")
      .select("objective_id, status, started_at, state")
      .eq("child_id", child.id)
      .neq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(100),
  ]);
  const learn = progress && summarizeLearning(progress, kstDay);

  const entries: DayEntry[] = [...(learn?.days ?? [])];
  const goal = new Map(OBJECTIVES.map((o) => [o.id, o.calc]));
  const tutorDays = new Map<string, string[]>();
  for (const l of ((lessons.data ?? []) as LessonRow[]).filter((l) => !l.state?.preview).reverse()) {
    const day = kstDay(new Date(l.started_at));
    const text = `${goal.get(l.objective_id) ?? l.objective_id}${l.status === "passed" ? " ✓" : ""}`;
    tutorDays.set(day, [...(tutorDays.get(day) ?? []), text]);
  }
  for (const [day, list] of tutorDays) entries.push({ day, subject: "AI 튜터", text: [...new Set(list)].join(", ") });
  const oxDays = new Map<string, string[]>();
  for (const r of [...rounds].reverse()) {
    const day = kstDay(new Date(r.started_at));
    oxDays.set(day, [...(oxDays.get(day) ?? []), r.mode === "retry" ? `다시 풀기 ${r.correct ?? 0}/${r.question_ids.length} 맞힘` : `${r.question_ids.length}문제 ${r.score ?? 0}점`]);
  }
  for (const [day, list] of oxDays) entries.push({ day, subject: "O,X퀴즈", text: list.join(", ") });

  const days = [...new Set(entries.map((e) => e.day))]
    .sort()
    .reverse()
    .slice(0, DAYS)
    .map((day) => ({ day, entries: entries.filter((e) => e.day === day) }));

  return {
    learn,
    ox: rounds.filter((r) => r.mode === "normal").slice(0, 5).map(roundRecord),
    tutor: { progress: week?.progress ?? null, summary: week && templateSummary(week) },
    days,
  };
}
