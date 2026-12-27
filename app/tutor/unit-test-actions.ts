"use server";

import { markAttendFor } from "@/lib/attend/server";
import { publicQuizItem, type PublicQuizItem } from "@/lib/tutor/items";
import { loadMastery, secondsUsedToday, tickSession, updateMastery } from "@/lib/tutor/lesson-store";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";
import { applyUnitTest, unitAttempt, unitItem, unitTestEndLine, unitTestResult, unitTestSpecs, unitTitle, type UnitItemRow } from "@/lib/tutor/unit-test";
import { createUnitTest, dueUnitTestFor, finishUnitTestRow, getUnitTest, saveUnitAnswer, unitTestItems, type UnitTestRow } from "@/lib/tutor/unit-test-store";

/** 화면에 보낼 문제 (정답·함정·힌트·풀이 없음) */
export type UnitClientItem = { idx: number; item: PublicQuizItem; answered: number; total: number };

export type UnitTestStep =
  | {
      ok: true;
      testId: string;
      title: string;
      /** 자룡이가 먼저 할 말 (다시 보기 힌트, 다음 문제 넘어가는 말, 끝 말) */
      line: string | null;
      /** 지금 풀 문제. 다시 보기 힌트면 같은 문제가 다시 온다 */
      next: UnitClientItem | null;
      /** 힌트를 받고 같은 문제를 다시 푸는 중 */
      retry: boolean;
      done: boolean;
      passed?: boolean;
    }
  | { ok: false; error: string };

const fail = (error: string): UnitTestStep => ({ ok: false, error });

type Gate = Extract<Awaited<ReturnType<typeof getParent>>, { ok: true }>;

function clientItem(rows: UnitItemRow[], row: UnitItemRow): UnitClientItem {
  return { idx: row.idx, item: publicQuizItem(unitItem(row)), answered: rows.filter((r) => r.verdict !== null).length, total: rows.length };
}

const current = (rows: UnitItemRow[]) => rows.find((r) => r.verdict === null) ?? null;

/** 모든 문제에 답했으면 채점해 진도에 반영하고 닫는다 */
async function finish(gate: Gate, test: UnitTestRow, rows: UnitItemRow[]): Promise<UnitTestStep> {
  const result = unitTestResult(rows);
  const title = unitTitle(test.unit);
  if (test.status === "in_progress") {
    const now = new Date();
    if (!(await finishUnitTestRow(gate, test.id, result))) return fail("기록을 저장하지 못했어요.");
    await updateMastery(gate, test.child_id, (map) => applyUnitTest(map, result, now));
    await markAttendFor(gate, test.child_id);
    // revalidatePath는 하지 않는다 (끝 화면이 다시 그려져 사라지지 않게). 홈은 이동할 때 새로 읽는다.
  }
  return { ok: true, testId: test.id, title, line: unitTestEndLine(result, title), next: null, retry: false, done: true, passed: result.passed };
}

/** 단원 평가 시작 또는 이어 하기 */
export async function startUnitTest(childId: string): Promise<UnitTestStep> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(childId)) return fail("아이를 찾지 못했어요.");
  const child = await getChild(gate, childId);
  if (!child) return fail("아이를 찾지 못했어요.");

  const mastery = await loadMastery(gate, child.id);
  if (mastery.tableMissing) return fail("수업 표가 아직 없어요.");
  const due = await dueUnitTestFor(gate, child.id, mastery.map);
  if (!due) return fail("지금은 볼 단원 놀이가 없어요. 자룡이 홈으로 가 볼까?");

  let test = due.open;
  if (!test) {
    const used = await secondsUsedToday(gate, child.id);
    if (used >= child.daily_minutes * 60) return fail("오늘 수업 시간을 다 썼어. 내일 또 만나!");
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    // 다시 보는 평가의 생각 문제는 지난번 생각을 놓친 목표부터
    const specs = unitTestSpecs(due.plan, seed, due.thinkFirst);
    const id = await createUnitTest(gate, child.id, due.plan, seed, specs);
    if (!id) return fail("단원 놀이를 준비하지 못했어요.");
    test = await getUnitTest(gate, id);
    if (!test) return fail("단원 놀이를 준비하지 못했어요.");
  }
  await tickSession(gate, child.id, new Date(), false);

  const rows = await unitTestItems(gate, test.id);
  const row = current(rows);
  if (!row) return finish(gate, test, rows);
  return { ok: true, testId: test.id, title: unitTitle(test.unit), line: null, next: clientItem(rows, row), retry: row.hintLevel > 0, done: false };
}

export type UnitAnswerInput = { given: string | null; seconds: number; countedOneByOne: boolean };

/** 한 문제 답하기. 처음 못 맞히면 다시 보기 힌트와 같은 문제, 아니면 다음 문제 */
export async function unitTestAnswer(testId: string, idx: number, input: UnitAnswerInput): Promise<UnitTestStep> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(testId)) return fail("단원 놀이를 찾지 못했어요.");
  const test = await getUnitTest(gate, testId);
  if (!test || !(await getChild(gate, test.child_id))) return fail("단원 놀이를 찾지 못했어요.");
  if (test.status !== "in_progress") return fail("이미 끝난 단원 놀이예요.");

  const rows = await unitTestItems(gate, test.id);
  const row = current(rows);
  if (!row) return finish(gate, test, rows);
  // 두 번 누름 등: 지금 문제가 아니면 지금 문제를 다시 보여 준다
  if (row.idx !== idx) return { ok: true, testId: test.id, title: unitTitle(test.unit), line: null, next: clientItem(rows, row), retry: row.hintLevel > 0, done: false };

  const given = input.given === null ? null : String(input.given).slice(0, 40);
  const seconds = Number.isFinite(input.seconds) ? Math.min(Math.max(input.seconds, 0), 600) : 0;
  const counted = Boolean(input.countedOneByOne);
  const a = unitAttempt(unitItem(row), row.idx, row.hintLevel, { given, seconds, countedOneByOne: counted });
  const saved = await saveUnitAnswer(gate, test.id, row.idx, {
    given,
    seconds,
    countedOneByOne: counted,
    hintLevel: a.hint,
    verdict: a.done ? a.verdict : null,
    misconceptionId: a.misconceptionId,
    done: a.done,
  });
  if (!saved) return fail("답을 저장하지 못했어요.");
  await tickSession(gate, test.child_id);

  const after = rows.map((r) => (r.idx === row.idx ? { ...r, given, seconds, countedOneByOne: counted, hintLevel: a.hint, verdict: a.done ? a.verdict : null, misconceptionId: a.misconceptionId ?? r.misconceptionId } : r));
  const next = current(after);
  if (!next) return finish(gate, test, after);
  return { ok: true, testId: test.id, title: unitTitle(test.unit), line: a.line, next: clientItem(after, next), retry: !a.done, done: false };
}

/** 그만하기: 진도에 반영하지 않고 닫는다 (다음에 처음부터 새 문제로) */
export async function stopUnitTest(testId: string): Promise<{ ok: boolean }> {
  const gate = await getParent();
  if (!gate.ok || !isUuid(testId)) return { ok: false };
  const test = await getUnitTest(gate, testId);
  if (!test || !(await getChild(gate, test.child_id))) return { ok: false };
  if (test.status === "in_progress") {
    await gate.supabase.from("tutor_unit_tests").update({ status: "stopped", finished_at: new Date().toISOString() }).eq("id", test.id).eq("status", "in_progress");
  }
  return { ok: true };
}
