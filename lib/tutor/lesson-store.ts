/**
 * 수업 진도 읽기·쓰기 (서버 전용). 규칙은 lib/tutor/progression.ts, 여기는 DB만.
 * 권한은 RLS(부모가 자기 아이만) + 부르기 전에 getChild로 한 번 더 확인한다.
 */

import type { Child } from "./children";
import { OBJECTIVES, STAGES, type StageId } from "./curriculum";
import type { DiagnosisResult } from "./assessment";
import type { Level, Evidence } from "./diagnosis";
import { listAssessments, type AssessmentRow } from "./diagnosis-store";
import { decisionKey, fullMap, mergeDiagnosis, planDecisions, planToday, type Decision, type Mastery, type MasteryMap, type TodayPlan } from "./progression";
import type { ParentGate } from "./server";
import type { LessonState, PlayKind } from "./lesson";
import { challengeDay, type ChallengeDay } from "./challenge";
import { ScriptSchema, type Script } from "./script";
import { BANKS } from "./items";
import { WARMUP_IN_PRACTICE, warmupSpecs, type ItemRow, type ItemSpec } from "./quiz";
import type { Verdict } from "./diagnosis";
import { activeDelta, type EndReason } from "./feelings";
import type { UnitTestPlan } from "./unit-test";
import { dueUnitTestFor } from "./unit-test-store";

type Gate = Extract<ParentGate, { ok: true }>;

// ───────────────────────── 날짜 ─────────────────────────

/** 서울 날짜 'YYYY-MM-DD' (하루 수업 시간은 서울 날짜로 센다) */
export function kstDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

// ───────────────────────── 학습목표 상태 ─────────────────────────

const MASTERY_COLUMNS =
  "objective_id, calc_level, calc_evidence, think_level, think_evidence, misconceptions, failed_lessons, last_practiced_at, review_due_at";

type MasteryRow = {
  objective_id: string;
  calc_level: Level;
  calc_evidence: Evidence;
  think_level: Level;
  think_evidence: Evidence;
  misconceptions: string[] | null;
  failed_lessons: number;
  last_practiced_at: string | null;
  review_due_at: string | null;
};

function fromRow(r: MasteryRow): Mastery {
  return {
    objectiveId: r.objective_id,
    calc: { level: r.calc_level, evidence: r.calc_evidence },
    think: { level: r.think_level, evidence: r.think_evidence },
    misconceptions: r.misconceptions ?? [],
    failedLessons: r.failed_lessons,
    lastPracticedAt: r.last_practiced_at,
    reviewDueAt: r.review_due_at,
  };
}

function toRow(childId: string, m: Mastery) {
  return {
    child_id: childId,
    objective_id: m.objectiveId,
    calc_level: m.calc.level,
    calc_evidence: m.calc.evidence,
    think_level: m.think.level,
    think_evidence: m.think.evidence,
    misconceptions: m.misconceptions,
    failed_lessons: m.failedLessons,
    last_practiced_at: m.lastPracticedAt,
    review_due_at: m.reviewDueAt,
    updated_at: new Date().toISOString(),
  };
}

/** 표가 없으면 tableMissing (6단계 SQL을 아직 실행하지 않음) */
export async function loadMastery(gate: Gate, childId: string): Promise<{ map: MasteryMap; stored: number; tableMissing: boolean }> {
  const { data, error } = await gate.supabase.from("tutor_mastery").select(MASTERY_COLUMNS).eq("child_id", childId);
  if (error) return { map: fullMap([]), stored: 0, tableMissing: true };
  const rows = ((data ?? []) as MasteryRow[]).map(fromRow);
  return { map: fullMap(rows), stored: rows.length, tableMissing: false };
}

/** 바뀐 목표만 저장한다 (미확인 그대로인 목표는 줄을 만들지 않는다) */
export async function saveMastery(gate: Gate, childId: string, before: MasteryMap, after: MasteryMap): Promise<boolean> {
  const changed = OBJECTIVES.map((o) => after.get(o.id)!).filter((m) => JSON.stringify(m) !== JSON.stringify(before.get(m.objectiveId)));
  if (changed.length === 0) return true;
  const { error } = await gate.supabase.from("tutor_mastery").upsert(
    changed.map((m) => toRow(childId, m)),
    { onConflict: "child_id,objective_id" },
  );
  return !error;
}

// ───────────────────────── 진도 결정 기록 ─────────────────────────

type DecisionRow = { objective_id: string | null; decision: string; reason: string; detail: Record<string, unknown> | null; created_at: string };

async function recentDecisions(gate: Gate, childId: string): Promise<DecisionRow[]> {
  const { data } = await gate.supabase
    .from("tutor_decisions")
    .select("objective_id, decision, reason, detail, created_at")
    .eq("child_id", childId)
    .order("created_at", { ascending: false })
    .limit(200);
  return (data ?? []) as DecisionRow[];
}

const batchKey = (ds: { decision: string; objectiveId: string | null; reason: string }[]) =>
  ds
    .map((d) => `${decisionKey({ decision: d.decision as Decision["decision"], objectiveId: d.objectiveId, reason: d.reason })}|${d.reason}`)
    .sort()
    .join("\n");

/**
 * 오늘의 계획을 결정 기록으로 남긴다. 계획 하나는 한 번에 넣은 묶음이다 (한 insert의 줄은 created_at이 같다).
 * 홈을 열 때마다 같은 계획이 다시 나오므로, 가장 최근 묶음과 똑같으면 기록하지 않는다. ('start'는 따로 넣으므로 비교에서 뺀다.)
 */
export async function recordDecisions(gate: Gate, childId: string, decisions: Decision[]): Promise<void> {
  if (decisions.length === 0) return;
  const recent = (await recentDecisions(gate, childId)).filter((r) => r.decision !== "start");
  const lastBatch = recent.filter((r) => r.created_at === recent[0]?.created_at).map((r) => ({ decision: r.decision, objectiveId: r.objective_id, reason: r.reason }));
  if (batchKey(lastBatch) === batchKey(decisions)) return;
  await gate.supabase.from("tutor_decisions").insert(
    decisions.map((d) => ({ child_id: childId, objective_id: d.objectiveId, decision: d.decision, reason: d.reason })),
  );
}

// ───────────────────────── 진단 → 상태 ─────────────────────────

export async function latestDiagnosis(gate: Gate, childId: string): Promise<AssessmentRow | null> {
  const list = await listAssessments(gate, childId);
  return list.find((a) => a.status === "finished" && a.result) ?? null;
}

function startReason(result: DiagnosisResult): string {
  const sp = result.startPoint;
  if (sp.needsSecondSession) return `진단에서 ${STAGES[sp.boundaryStage]?.title ?? `${sp.boundaryStage}단계`} 묶음까지 모두 통과했어요. 그다음 단계 처음부터 이어 가요.`;
  const verify = sp.toVerify.length ? ` 그보다 앞선 목표 ${sp.toVerify.length}개는 수업 시작의 빠른 확인으로 검증해요.` : "";
  return `진단에서 찾은 경계 단계는 ${sp.boundaryStage}단계, 출발 목표는 ${sp.startObjective ?? "없음"}이에요.${verify}`;
}

/**
 * 끝난 진단 중 아직 상태에 넣지 않은 것이 있으면 합친다 (처음 한 번, 그리고 진단을 다시 했을 때).
 * 어느 진단까지 넣었는지는 'start' 결정의 detail.assessmentId로 안다.
 */
async function syncDiagnosis(gate: Gate, childId: string, diag: AssessmentRow, map: MasteryMap): Promise<MasteryMap> {
  const recent = await recentDecisions(gate, childId);
  const lastStart = recent.find((r) => r.decision === "start");
  if (lastStart?.detail?.assessmentId === diag.id) return map;
  const merged = mergeDiagnosis(map, diag.result!);
  const ok = await saveMastery(gate, childId, map, merged);
  if (!ok) return map;
  await gate.supabase.from("tutor_decisions").insert({
    child_id: childId,
    objective_id: diag.result!.startPoint.startObjective,
    decision: "start",
    reason: startReason(diag.result!),
    detail: { assessmentId: diag.id },
  });
  return merged;
}

// ───────────────────────── 대본·시간 ─────────────────────────

export type ApprovedScript = { id: string; version: number; title: string };

/** 관리자 미리보기용: 그 차시의 특정 버전 (초안도). 초안은 관리자만 읽힌다 (RLS) */
export async function scriptVersion(gate: Gate, objectiveId: string, version: number): Promise<ApprovedScript | null> {
  const { data } = await gate.supabase
    .from("tutor_scripts")
    .select("id, version, title:script->>title")
    .eq("objective_id", objectiveId)
    .eq("version", version)
    .maybeSingle();
  return (data as ApprovedScript | null) ?? null;
}

export async function approvedScript(gate: Gate, objectiveId: string): Promise<ApprovedScript | null> {
  const { data } = await gate.supabase
    .from("tutor_scripts")
    .select("id, version, title:script->>title")
    .eq("objective_id", objectiveId)
    .eq("status", "approved")
    .maybeSingle();
  return (data as ApprovedScript | null) ?? null;
}

/** 오늘(서울 날짜) 이미 쓴 활동 시간(초) */
export async function secondsUsedToday(gate: Gate, childId: string, now = new Date()): Promise<number> {
  const { data } = await gate.supabase.from("tutor_sessions").select("active_seconds").eq("child_id", childId).eq("day", kstDay(now)).maybeSingle();
  return (data as { active_seconds: number } | null)?.active_seconds ?? 0;
}

// ───────────────────────── 오늘의 계획 ─────────────────────────

export type TodayView =
  | { ok: false; reason: "table_missing" }
  | {
      ok: true;
      plan: TodayPlan;
      /** 오늘 목표의 승인된 대본 (없으면 null: '준비 중' 처리) */
      script: ApprovedScript | null;
      minutesLeft: number;
      /** 복습 놀이로 낼 수 있는 문제 수 (복습 날짜가 된 목표·빠른 확인 목표). 0이면 놀이할 것 없음 */
      practiceItems: number;
      /** 지금 볼 단원 평가 (있으면 수업보다 먼저). 08 SQL 전이면 늘 null */
      unitTest?: UnitTestPlan | null;
      /** 오늘이 도전 놀이 날이면 (선행 상한·다 배움, 복습할 것 없음, 오늘 아직 안 함) */
      challenge?: ChallengeDay | null;
    };

/** 빠른 확인 문제를 낼 수 있는 목표 (수업 퀴즈 문제 틀이 있는 목표) */
export const VERIFIABLE = new Set(Object.keys(BANKS));

/** 자룡이 홈과 부모 화면이 함께 쓴다. 진단을 상태에 합치고, 오늘 계획과 그 이유를 기록한다. */
export async function todayView(gate: Gate, child: Child, now = new Date()): Promise<TodayView> {
  const loaded = await loadMastery(gate, child.id);
  if (loaded.tableMissing) return { ok: false, reason: "table_missing" };

  const diag = await latestDiagnosis(gate, child.id);
  const map = diag ? await syncDiagnosis(gate, child.id, diag, loaded.map) : loaded.map;
  const planned = planToday({ diagnosis: diag?.result ?? null, mastery: map, maxStage: child.max_stage, now, verifiable: VERIFIABLE });
  // 수업을 마쳐서 끝난 목표는 '건너뛴 목표'가 아니다
  const learned = planned.kind === "lesson" && planned.skipped.length ? await learnedObjectives(gate, child.id) : new Set<string>();
  const plan: TodayPlan = planned.kind === "lesson" ? { ...planned, skipped: planned.skipped.filter((d) => !d.objectiveId || !learned.has(d.objectiveId)) } : planned;

  const script = plan.kind === "lesson" ? await approvedScript(gate, plan.objectiveId) : null;
  const decisions = planDecisions(plan);
  if (plan.kind === "lesson" && !script) {
    decisions.push({ decision: "no_script", objectiveId: plan.objectiveId, reason: "이 차시의 승인된 대본이 아직 없어, 대본이 승인될 때까지 복습 놀이를 해요." });
  }
  const due = plan.kind === "needs_diagnosis" ? null : await dueUnitTestFor(gate, child.id, map);
  if (due) decisions.unshift({ decision: "unit_test", objectiveId: null, reason: due.plan.reason });
  const practiceItems = plan.kind === "needs_diagnosis" ? 0 : warmupSpecs(plan.verify, plan.reviews, map, 1, WARMUP_IN_PRACTICE).length;
  // 도전 놀이: 수업할 목표도 복습할 것도 없는 날, 하루 한 번
  const challenge =
    !due && practiceItems === 0 && (plan.kind === "limit" || plan.kind === "all_done") && !(await challengeDoneToday(gate, child.id, now))
      ? challengeDay(plan, map, child.max_stage as StageId, await solvedChallenges(gate, child.id))
      : null;
  if (challenge) decisions.push({ decision: "challenge", objectiveId: null, reason: challenge.reason });
  await recordDecisions(gate, child.id, decisions);

  const used = await secondsUsedToday(gate, child.id, now);
  const minutesLeft = Math.max(0, Math.ceil((child.daily_minutes * 60 - used) / 60));
  return { ok: true, plan, script, minutesLeft, practiceItems, unitTest: due?.plan ?? null, challenge };
}

// ───────────────────────── 도전 문제 ─────────────────────────

/** 이 아이가 전에 맞힌 도전 틀 (다른 틀이 남아 있으면 다시 내지 않으려고). 12 SQL 전이면 빈 집합 */
export async function solvedChallenges(gate: Gate, childId: string): Promise<Set<string>> {
  const { data } = await gate.supabase
    .from("tutor_lesson_items")
    .select("template_id, tutor_lessons!inner(child_id)")
    .eq("tutor_lessons.child_id", childId)
    .eq("purpose", "challenge")
    .in("verdict", ["strong", "weak"])
    .limit(2000);
  return new Set(((data ?? []) as { template_id: string }[]).map((r) => r.template_id));
}

/** 오늘(서울 날짜) 도전 놀이를 이미 마쳤는지 */
async function challengeDoneToday(gate: Gate, childId: string, now: Date): Promise<boolean> {
  const from = new Date(`${kstDay(now)}T00:00:00+09:00`).toISOString();
  const { data } = await gate.supabase.from("tutor_lessons").select("id").eq("child_id", childId).eq("kind", "challenge").neq("status", "in_progress").gte("started_at", from).limit(1);
  return Boolean(data?.length);
}

// ───────────────────────── 수업 한 번 ─────────────────────────

export type LessonRow = {
  id: string;
  child_id: string;
  objective_id: string;
  script_id: string | null;
  script_version: number | null;
  kind: PlayKind;
  status: "in_progress" | "passed" | "not_passed" | "stopped";
  seed: number;
  result: { passed?: boolean } | null;
  phase: string;
  state: LessonState;
  started_at: string;
};

export const LESSON_COLUMNS = "id, child_id, objective_id, script_id, script_version, kind, status, phase, state, seed, result, started_at";

/** 하루 수업 줄 (서울 날짜). 없으면 만든다 */
export async function ensureSession(gate: Gate, childId: string, now = new Date()): Promise<string | null> {
  const day = kstDay(now);
  await gate.supabase.from("tutor_sessions").upsert({ child_id: childId, day }, { onConflict: "child_id,day", ignoreDuplicates: true });
  const { data } = await gate.supabase.from("tutor_sessions").select("id").eq("child_id", childId).eq("day", day).maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

type SessionRow = { id: string; active_seconds: number; last_seen_at: string };

/**
 * 하루 활동 시간을 쌓는다: 지난 요청부터 지금까지 (최대 IDLE_CAP_SECONDS). 오늘 쓴 초를 돌려준다.
 * add=false면 시간을 더하지 않고 '지금 보고 있음'만 남긴다 (새로 들어온 때).
 */
export async function tickSession(gate: Gate, childId: string, now = new Date(), add = true): Promise<number> {
  const day = kstDay(now);
  await gate.supabase.from("tutor_sessions").upsert({ child_id: childId, day, last_seen_at: now.toISOString() }, { onConflict: "child_id,day", ignoreDuplicates: true });
  const { data } = await gate.supabase.from("tutor_sessions").select("id, active_seconds, last_seen_at").eq("child_id", childId).eq("day", day).maybeSingle();
  const row = data as SessionRow | null;
  if (!row) return 0;
  const active = row.active_seconds + (add ? activeDelta(row.last_seen_at, now) : 0);
  await gate.supabase.from("tutor_sessions").update({ active_seconds: active, last_seen_at: now.toISOString() }).eq("id", row.id);
  return active;
}

/** 오늘 수업을 어떻게 마쳤는지 (시간이 됨·지쳐서·다 함). 마지막 것으로 덮는다 */
export async function endSession(gate: Gate, childId: string, reason: EndReason, now = new Date()): Promise<void> {
  await gate.supabase.from("tutor_sessions").update({ end_reason: reason }).eq("child_id", childId).eq("day", kstDay(now));
}

export async function getLesson(gate: Gate, lessonId: string): Promise<LessonRow | null> {
  const { data } = await gate.supabase.from("tutor_lessons").select(LESSON_COLUMNS).eq("id", lessonId).maybeSingle();
  return (data as LessonRow | null) ?? null;
}

/** 멈춘 수업을 이어서 할 수 있는 시간 (시간이 돼서 멈춘 수업을 다음 날 이어 하도록 넉넉히) */
export const RESUME_HOURS = 72;

/** 대본으로 하는 수업 종류 (복습 놀이·도전 놀이 제외) */
const SCRIPT_KINDS = ["normal", "quick_check", "relearn"];

/**
 * 이어 할 수업: 같은 종류(수업은 같은 목표·같은 대본, 복습 놀이·도전 놀이는 오늘 시작한 것)로 RESUME_HOURS 안에 시작했고 아직 안 끝난 것 (미리보기 제외)
 */
export async function openLesson(gate: Gate, childId: string, match: { objectiveId: string; scriptId: string } | "practice" | "challenge"): Promise<LessonRow | null> {
  const since = new Date(Date.now() - RESUME_HOURS * 3600 * 1000).toISOString();
  let q = gate.supabase.from("tutor_lessons").select(LESSON_COLUMNS).eq("child_id", childId).eq("status", "in_progress").gte("started_at", since);
  q = typeof match === "string" ? q.eq("kind", match) : q.eq("objective_id", match.objectiveId).eq("script_id", match.scriptId).in("kind", SCRIPT_KINDS);
  const { data } = await q.order("started_at", { ascending: false }).limit(5);
  const rows = ((data ?? []) as LessonRow[]).filter((l) => !l.state?.preview);
  if (typeof match === "string") return rows.find((l) => kstDay(new Date(l.started_at)) === kstDay()) ?? null;
  return rows[0] ?? null;
}

/**
 * 끝나지 않은 수업을 닫는다. 퀴즈까지 마친 수업(결과가 있음)은 통과·미통과로, 아니면 멈춤으로.
 * onlyPreview: 관리자 미리보기만 (미리보기는 이어 하지 않는다)
 */
async function closeOpen(gate: Gate, childId: string, onlyPreview: boolean): Promise<void> {
  const { data } = await gate.supabase.from("tutor_lessons").select("id, state, result").eq("child_id", childId).eq("status", "in_progress");
  const now = new Date().toISOString();
  for (const l of (data ?? []) as { id: string; state: LessonState | null; result: { passed?: boolean } | null }[]) {
    if (Boolean(l.state?.preview) !== onlyPreview) continue;
    const passed = l.result?.passed;
    const status = passed === true ? "passed" : passed === false ? "not_passed" : "stopped";
    await gate.supabase.from("tutor_lessons").update({ status, finished_at: now }).eq("id", l.id).eq("status", "in_progress");
  }
}

/** 이 아이의 끝나지 않은 수업(미리보기 제외)을 닫는다 */
export async function stopOpenLessons(gate: Gate, childId: string): Promise<void> {
  await closeOpen(gate, childId, false);
}

/** 관리자 미리보기로 열어 둔 수업을 닫는다 */
export async function stopPreviewLessons(gate: Gate, childId: string): Promise<void> {
  await closeOpen(gate, childId, true);
}

// ───────────────────────── 수업 속 문제 ─────────────────────────

type LessonItemDb = {
  idx: number;
  purpose: ItemSpec["purpose"];
  objective_id: string;
  template_id: string;
  item_seed: number;
  level: 1 | 2 | 3;
  given: string | null;
  seconds: number | null;
  counted_one_by_one: boolean;
  hint_level: number;
  verdict: Verdict | null;
  misconception_id: string | null;
};

export async function lessonItems(gate: Gate, lessonId: string): Promise<ItemRow[]> {
  const { data } = await gate.supabase
    .from("tutor_lesson_items")
    .select("idx, purpose, objective_id, template_id, item_seed, level, given, seconds, counted_one_by_one, hint_level, verdict, misconception_id")
    .eq("lesson_id", lessonId)
    .order("idx");
  return ((data ?? []) as LessonItemDb[]).map((r) => ({
    idx: r.idx,
    purpose: r.purpose,
    objectiveId: r.objective_id,
    templateId: r.template_id,
    seed: Number(r.item_seed),
    level: r.level,
    given: r.given,
    seconds: r.seconds,
    countedOneByOne: r.counted_one_by_one,
    hintLevel: r.hint_level,
    verdict: r.verdict,
    misconceptionId: r.misconception_id,
  }));
}

/** 문제 줄 넣기. 같은 번호가 이미 있으면 그대로 둔다 (다시 시도해도 안전) */
export async function insertItems(gate: Gate, lessonId: string, specs: ItemSpec[]): Promise<boolean> {
  if (specs.length === 0) return true;
  const { error } = await gate.supabase.from("tutor_lesson_items").upsert(
    specs.map((s) => ({
      lesson_id: lessonId,
      idx: s.idx,
      purpose: s.purpose,
      objective_id: s.objectiveId,
      template_id: s.templateId,
      item_seed: s.seed,
      level: s.level,
      story: s.templateId.endsWith("/story"),
      target: s.templateId.includes("/think") ? "think" : "calc",
    })),
    { onConflict: "lesson_id,idx", ignoreDuplicates: true },
  );
  return !error;
}

export async function saveItemAnswer(
  gate: Gate,
  lessonId: string,
  idx: number,
  a: { given: string | null; seconds: number; countedOneByOne: boolean; hintLevel: number; verdict: Verdict | null; misconceptionId: string | null; done: boolean },
): Promise<void> {
  await gate.supabase
    .from("tutor_lesson_items")
    .update({
      given: a.given,
      seconds: a.seconds,
      counted_one_by_one: a.countedOneByOne,
      refused: false,
      hint_level: a.hintLevel,
      verdict: a.verdict,
      ...(a.misconceptionId ? { misconception_id: a.misconceptionId } : {}),
      ...(a.done ? { answered_at: new Date().toISOString() } : {}),
    })
    .eq("lesson_id", lessonId)
    .eq("idx", idx);
}

/** 학습목표 상태를 읽어 고치고 바뀐 것만 저장 */
export async function updateMastery(gate: Gate, childId: string, change: (map: MasteryMap) => MasteryMap): Promise<boolean> {
  const loaded = await loadMastery(gate, childId);
  if (loaded.tableMissing) return false;
  return saveMastery(gate, childId, loaded.map, change(loaded.map));
}

/** 대본 본문. RLS상 부모는 승인된 버전만 읽는다 (수업 중 새 버전이 승인되면 null → 새로 시작) */
export async function lessonScript(gate: Gate, scriptId: string): Promise<Script | null> {
  const { data } = await gate.supabase.from("tutor_scripts").select("script").eq("id", scriptId).maybeSingle();
  const parsed = ScriptSchema.safeParse((data as { script: unknown } | null)?.script);
  return parsed.success ? parsed.data : null;
}

export type FlagRow = { id: number; excerpt: string | null; seen_at: string | null; created_at: string };

/** 수업 중 아이가 쓴 걱정 이야기 (개인정보를 가린 한 줄). 아직 확인하지 않은 것은 모두, 확인한 것은 최근 30일 것만. 20개까지 */
export async function recentFlags(gate: Gate, childId: string, now = new Date()): Promise<FlagRow[]> {
  const since = new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString();
  const { data } = await gate.supabase
    .from("tutor_flags")
    .select("id, excerpt, seen_at, created_at")
    .eq("child_id", childId)
    .or(`seen_at.is.null,created_at.gte.${since}`)
    .order("created_at", { ascending: false })
    .limit(20);
  return (data ?? []) as FlagRow[];
}

/** 아이별 아직 확인하지 않은 걱정 이야기 수 (RLS로 자기 아이 것만) */
export async function unseenFlagCounts(gate: Gate): Promise<Map<string, number>> {
  const { data } = await gate.supabase.from("tutor_flags").select("child_id").is("seen_at", null).limit(500);
  const counts = new Map<string, number>();
  for (const r of (data ?? []) as { child_id: string }[]) counts.set(r.child_id, (counts.get(r.child_id) ?? 0) + 1);
  return counts;
}

/** 수업(복습 놀이·도전 놀이·미리보기 제외)을 통과한 목표 */
export async function learnedObjectives(gate: Gate, childId: string): Promise<Set<string>> {
  const { data } = await gate.supabase.from("tutor_lessons").select("objective_id, state").eq("child_id", childId).eq("status", "passed").in("kind", SCRIPT_KINDS);
  const rows = (data ?? []) as { objective_id: string; state: LessonState | null }[];
  return new Set(rows.filter((r) => !r.state?.preview).map((r) => r.objective_id));
}
