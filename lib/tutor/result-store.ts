/**
 * 결과보고서 읽기 (서버 전용). 비교는 compare.ts의 순수 함수가 한다.
 * - 단원 결과: 끝난 단원 평가가 있는 단원. '처음'은 첫 단원 평가 전에 끝난 가장 최근 진단.
 * - 학기 결과: 끝난 사후 진단마다. '처음'은 그 사후 진단을 시작하기 전에 끝난 가장 최근 진단.
 */

import type { Child } from "./children";
import { compareDiagnoses, compareUnit, type TermComparison, type UnitComparison } from "./compare";
import { getAssessment, getRows, listAssessments, postState, type AssessmentRow } from "./diagnosis-store";
import { learnedObjectives, loadMastery } from "./lesson-store";
import type { ParentGate } from "./server";
import { getChild } from "./server";
import { unitTitle, type UnitKey } from "./unit-test";
import { listUnitTests } from "./unit-test-store";

type Gate = Extract<ParentGate, { ok: true }>;

/** before 이전에 끝난 가장 최근 진단 (없으면 가장 오래된 끝난 진단) */
async function diagnosisBefore(gate: Gate, childId: string, before: string): Promise<AssessmentRow | null> {
  const finished = (await listAssessments(gate, childId)).filter((a) => a.status === "finished" && a.result);
  return finished.find((a) => (a.finished_at ?? a.started_at) <= before) ?? finished[finished.length - 1] ?? null;
}

export type ResultList = {
  units: { unit: UnitKey; title: string; finishedAt: string; passedNow: boolean }[];
  terms: { id: string; finishedAt: string }[];
};

/** 부모 화면용 결과보고서 목록 (표가 없으면 빈 목록) */
export async function listResults(gate: Gate, childId: string): Promise<ResultList> {
  const [tests, post] = await Promise.all([listUnitTests(gate, childId), postState(gate, childId)]);
  const byUnit = new Map<UnitKey, { finishedAt: string; passedNow: boolean }>();
  for (const t of (tests ?? []).filter((x) => x.status === "finished" && x.finished_at).sort((a, b) => a.finished_at!.localeCompare(b.finished_at!))) {
    byUnit.set(t.unit, { finishedAt: t.finished_at!, passedNow: (t.missed ?? []).length === 0 });
  }
  return {
    units: [...byUnit].map(([unit, v]) => ({ unit, title: unitTitle(unit), ...v })),
    terms: post.phase === "ready" ? post.finished.map((p) => ({ id: p.id, finishedAt: p.finished_at ?? p.started_at })) : [],
  };
}

export async function loadUnitResult(gate: Gate, child: Pick<Child, "id">, unit: UnitKey): Promise<UnitComparison | null> {
  const tests = (await listUnitTests(gate, child.id)) ?? [];
  const done = tests.filter((t) => t.unit === unit && t.status === "finished" && t.result && t.finished_at);
  if (done.length === 0) return null;
  const firstAt = done.map((t) => t.started_at).sort()[0];
  const [diag, mastery, taught] = await Promise.all([diagnosisBefore(gate, child.id, firstAt), loadMastery(gate, child.id), learnedObjectives(gate, child.id)]);
  return compareUnit(
    unit,
    diag?.result ?? null,
    done.map((t) => ({ finishedAt: t.finished_at!, retest: t.retest, result: t.result! })),
    mastery.map,
    taught,
  );
}

export type TermResult = { child: Child; comparison: TermComparison; first: AssessmentRow; post: AssessmentRow };

/** 사후 진단 하나의 학기 결과 (부모 확인 포함). 없거나 아직이면 null */
export async function loadTermResult(gate: Gate, postId: string): Promise<TermResult | null> {
  const post = await getAssessment(gate, postId);
  if (!post || post.kind !== "post" || post.status !== "finished" || !post.result) return null;
  const child = await getChild(gate, post.child_id);
  if (!child) return null;
  const first = await diagnosisBefore(gate, child.id, post.started_at);
  if (!first?.result) return null;
  const [firstRows, postRows] = await Promise.all([getRows(gate, first.id), getRows(gate, post.id)]);
  return { child, first, post, comparison: compareDiagnoses({ result: first.result, rows: firstRows }, { result: post.result, rows: postRows }) };
}
