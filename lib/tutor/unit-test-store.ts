/**
 * 단원 평가 읽기·쓰기 (서버 전용). 규칙은 unit-test.ts의 순수 함수가 한다.
 * 표: supabase/tutor/08_stage8-2_unit_tests.sql. 표가 아직 없으면 평가를 내지 않는다 (오늘의 수업은 그대로).
 */

import type { Verdict } from "./diagnosis";
import { learnedObjectives, RESUME_HOURS } from "./lesson-store";
import type { MasteryMap } from "./progression";
import type { ParentGate } from "./server";
import { dueUnitTest, type UnitItemRow, type UnitItemSpec, type UnitKey, type UnitTestDone, type UnitTestPlan, type UnitTestResult } from "./unit-test";

type Gate = Extract<ParentGate, { ok: true }>;

export type UnitTestRow = {
  id: string;
  child_id: string;
  unit: UnitKey;
  retest: boolean;
  objectives: string[];
  seed: number;
  status: "in_progress" | "finished" | "stopped";
  result: UnitTestResult | null;
  missed: string[];
  started_at: string;
  finished_at: string | null;
};

export const UNIT_TEST_COLUMNS = "id, child_id, unit, retest, objectives, seed, status, result, missed, started_at, finished_at";

const fixRow = (r: UnitTestRow): UnitTestRow => ({ ...r, seed: Number(r.seed) });

/** 표가 있는지 (08 SQL을 실행했는지) */
export async function unitTestsReady(gate: Gate): Promise<boolean> {
  const { error } = await gate.supabase.from("tutor_unit_tests").select("id").limit(1);
  return !error;
}

/** 아이의 단원 평가 (최근 것 먼저). 표가 없으면 null */
export async function listUnitTests(gate: Gate, childId: string): Promise<UnitTestRow[] | null> {
  const { data, error } = await gate.supabase.from("tutor_unit_tests").select(UNIT_TEST_COLUMNS).eq("child_id", childId).order("started_at", { ascending: false }).limit(100);
  if (error) return null;
  return ((data ?? []) as UnitTestRow[]).map(fixRow);
}

export async function getUnitTest(gate: Gate, id: string): Promise<UnitTestRow | null> {
  const { data } = await gate.supabase.from("tutor_unit_tests").select(UNIT_TEST_COLUMNS).eq("id", id).maybeSingle();
  return data ? fixRow(data as UnitTestRow) : null;
}

export const doneOf = (rows: UnitTestRow[]): UnitTestDone[] =>
  rows.filter((r) => r.status === "finished" && r.finished_at).map((r) => ({ unit: r.unit, finishedAt: r.finished_at!, missed: r.missed ?? [] }));

/** 지금 볼 단원 평가 (표가 없으면 null). 이어 할 평가가 있으면 그 단원 */
export async function dueUnitTestFor(
  gate: Gate,
  childId: string,
  mastery: MasteryMap,
): Promise<{ plan: UnitTestPlan; open: UnitTestRow | null; /** 지난 평가에서 생각을 놓친 목표 (다시 보는 평가의 생각 문제를 여기부터) */ thinkFirst: string[] } | null> {
  const rows = await listUnitTests(gate, childId);
  if (!rows) return null;
  const taught = await learnedObjectives(gate, childId);
  const plan = dueUnitTest({ mastery, taught, done: doneOf(rows) });
  if (!plan) return null;
  const since = Date.now() - RESUME_HOURS * 3600 * 1000;
  const open = rows.find((r) => r.status === "in_progress" && r.unit === plan.unit && r.retest === plan.retest && new Date(r.started_at).getTime() >= since) ?? null;
  const last = rows.find((r) => r.status === "finished" && r.unit === plan.unit);
  const thinkFirst = plan.retest ? (last?.result?.objectives ?? []).filter((o) => o.think === "miss").map((o) => o.objectiveId) : [];
  return { plan, open, thinkFirst };
}

/** 이 아이의 다른 하던 평가를 멈춤으로 닫는다 (새로 시작할 때) */
export async function stopOpenUnitTests(gate: Gate, childId: string, except?: string): Promise<void> {
  let q = gate.supabase.from("tutor_unit_tests").update({ status: "stopped", finished_at: new Date().toISOString() }).eq("child_id", childId).eq("status", "in_progress");
  if (except) q = q.neq("id", except);
  await q;
}

export async function createUnitTest(gate: Gate, childId: string, plan: UnitTestPlan, seed: number, specs: UnitItemSpec[]): Promise<string | null> {
  await stopOpenUnitTests(gate, childId);
  const { data, error } = await gate.supabase
    .from("tutor_unit_tests")
    .insert({ child_id: childId, unit: plan.unit, retest: plan.retest, objectives: plan.objectives, seed })
    .select("id")
    .single();
  if (error || !data) return null;
  const id = (data as { id: string }).id;
  const { error: itemError } = await gate.supabase.from("tutor_unit_test_items").insert(
    specs.map((s) => ({
      test_id: id,
      idx: s.idx,
      objective_id: s.objectiveId,
      template_id: s.templateId,
      item_seed: s.seed,
      level: s.level,
      target: s.templateId.includes("/think") ? "think" : "calc",
    })),
  );
  if (itemError) {
    await gate.supabase.from("tutor_unit_tests").delete().eq("id", id);
    return null;
  }
  return id;
}

type ItemDb = {
  idx: number;
  objective_id: string;
  template_id: string;
  item_seed: number | string;
  level: 1 | 2 | 3;
  given: string | null;
  seconds: number | null;
  counted_one_by_one: boolean;
  hint_level: number;
  verdict: Verdict | null;
  misconception_id: string | null;
};

export async function unitTestItems(gate: Gate, testId: string): Promise<UnitItemRow[]> {
  const { data } = await gate.supabase
    .from("tutor_unit_test_items")
    .select("idx, objective_id, template_id, item_seed, level, given, seconds, counted_one_by_one, hint_level, verdict, misconception_id")
    .eq("test_id", testId)
    .order("idx");
  return ((data ?? []) as ItemDb[]).map((r) => ({
    idx: r.idx,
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

export async function saveUnitAnswer(
  gate: Gate,
  testId: string,
  idx: number,
  a: { given: string | null; seconds: number; countedOneByOne: boolean; hintLevel: number; verdict: Verdict | null; misconceptionId: string | null; done: boolean },
): Promise<boolean> {
  const { error } = await gate.supabase
    .from("tutor_unit_test_items")
    .update({
      given: a.given,
      seconds: a.seconds,
      counted_one_by_one: a.countedOneByOne,
      hint_level: a.hintLevel,
      verdict: a.verdict,
      ...(a.misconceptionId ? { misconception_id: a.misconceptionId } : {}),
      ...(a.done ? { answered_at: new Date().toISOString() } : {}),
    })
    .eq("test_id", testId)
    .eq("idx", idx);
  return !error;
}

export async function finishUnitTestRow(gate: Gate, testId: string, result: UnitTestResult): Promise<boolean> {
  const { error } = await gate.supabase
    .from("tutor_unit_tests")
    .update({ status: "finished", result, missed: result.missed, finished_at: new Date().toISOString() })
    .eq("id", testId)
    .eq("status", "in_progress");
  return !error;
}
