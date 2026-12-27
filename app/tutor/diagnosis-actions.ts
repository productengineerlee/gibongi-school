"use server";

import { revalidatePath } from "next/cache";
import { markAttendFor } from "@/lib/attend/server";
import { clientItem, computeResult, cleanAnswer, itemOf, itemSeed, judgeRow, planNext, type AnswerInput, type ClientItem, type ItemRow } from "@/lib/tutor/assessment";
import { diagnosisState, getAssessment, getRows, isStale, postStartStage, postState } from "@/lib/tutor/diagnosis-store";
import type { ModuleId } from "@/lib/tutor/diagnosis";
import { latestDiagnosis, tickSession } from "@/lib/tutor/lesson-store";
import { postFirstModule } from "@/lib/tutor/post";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";

export type DiagnosisStep = { ok: true; assessmentId?: string; next: ClientItem | null; done: boolean } | { ok: false; error: string };

const fail = (error: string): DiagnosisStep => ({ ok: false, error });

type Gate = Extract<Awaited<ReturnType<typeof getParent>>, { ok: true }>;

/** 다음 문항 줄을 만들어 저장하고 화면용으로 돌려준다. 끝이면 진단을 닫는다. */
async function advance(gate: Gate, assessmentId: string, seed: number, rows: ItemRow[], first?: ModuleId): Promise<DiagnosisStep> {
  const step = planNext(rows, first);
  if (step.kind === "done") {
    const result = computeResult(rows, step.stopReason);
    const { error } = await gate.supabase
      .from("tutor_assessments")
      .update({ status: "finished", stop_reason: step.stopReason, result, finished_at: new Date().toISOString() })
      .eq("id", assessmentId);
    if (error) return fail("기록을 저장하지 못했어요.");
    // revalidatePath는 하지 않는다: 지금 페이지가 다시 그려지면 아이의 끝 화면이 '할 놀이가 없어요'로 바뀐다.
    // 홈·부모 화면은 동적 페이지라 이동할 때 새로 읽는다.
    return { ok: true, next: null, done: true };
  }

  const idx = rows.length;
  const row: ItemRow = {
    idx,
    module_id: step.module_id,
    slot_id: step.slot_id,
    item_seed: itemSeed(seed, idx),
    given: null,
    seconds: null,
    counted_one_by_one: false,
    refused: false,
    answered_at: null,
  };
  const item = itemOf(row);
  const { error } = await gate.supabase.from("tutor_assessment_items").insert({
    assessment_id: assessmentId,
    idx,
    module_id: row.module_id,
    slot_id: row.slot_id,
    item_seed: row.item_seed,
    objective_id: item.objectiveId,
    target: item.target,
  });
  // 같은 문항을 두 번 만들려 한 경우(두 번 누름 등)는 이미 있는 줄을 그대로 쓴다
  if (error && error.code !== "23505") return fail("문제를 준비하지 못했어요.");
  return { ok: true, next: clientItem([...rows, row], row), done: false };
}

/** 진단 시작 또는 이어 하기: 지금 풀 문항을 돌려준다 */
export async function startDiagnosis(childId: string): Promise<DiagnosisStep> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(childId) || !(await getChild(gate, childId))) return fail("아이를 찾지 못했어요.");

  const state = await diagnosisState(gate, childId);
  if (state.phase === "table_missing") return fail("진단 표가 아직 없어요. supabase/tutor/ 폴더의 SQL을 번호 순서대로 실행해 주세요.");
  if (state.phase === "finished") return { ok: true, next: null, done: true };
  // 진단 놀이 시간도 하루 수업 시간에 넣는다 (들어온 때는 더하지 않는다)
  await tickSession(gate, childId, new Date(), false);

  if (state.phase === "in_progress") {
    const a = state.assessment;
    const rows = await getRows(gate, a.id);
    const open = rows.find((r) => !r.answered_at);
    if (open) return { ok: true, assessmentId: a.id, next: clientItem(rows, open), done: false };
    return { ...(await advance(gate, a.id, a.seed, rows)), assessmentId: a.id } as DiagnosisStep;
  }

  // 24시간 넘게 멈춘 진단은 버리고 새로 시작한다
  await gate.supabase.from("tutor_assessments").update({ status: "abandoned" }).eq("child_id", childId).eq("kind", "diagnosis").eq("status", "in_progress");
  const seed = Math.floor(Math.random() * 2_000_000) + 1;
  const { data, error } = await gate.supabase.from("tutor_assessments").insert({ child_id: childId, seed }).select("id").single();
  if (error || !data) return fail("놀이를 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.");
  return { ...(await advance(gate, data.id, seed, [])), assessmentId: data.id } as DiagnosisStep;
}

/** 답 내기. 채점은 여기서 하고, 화면에는 다음 문항만 보낸다 (맞았는지 알려 주지 않는다) */
export async function answerDiagnosis(assessmentId: string, idx: number, input: AnswerInput): Promise<DiagnosisStep> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(assessmentId) || !Number.isInteger(idx)) return fail("놀이를 찾지 못했어요.");

  const a = await getAssessment(gate, assessmentId);
  if (!a) return fail("놀이를 찾지 못했어요.");
  if (a.status !== "in_progress") return { ok: true, next: null, done: true };
  if (isStale(a)) return fail("시간이 오래 지나서 처음부터 다시 해야 해요.");

  const rows = await getRows(gate, a.id);
  const row = rows.find((r) => r.idx === idx);
  if (!row) return fail("문제를 찾지 못했어요.");
  await tickSession(gate, a.child_id);

  if (!row.answered_at) {
    const ans = cleanAnswer(input);
    const answered: ItemRow = {
      ...row,
      given: ans.given,
      seconds: ans.seconds,
      counted_one_by_one: ans.countedOneByOne,
      refused: ans.refused,
      answered_at: new Date().toISOString(),
    };
    const j = judgeRow(answered);
    const { error } = await gate.supabase
      .from("tutor_assessment_items")
      .update({
        given: answered.given,
        seconds: answered.seconds,
        counted_one_by_one: answered.counted_one_by_one,
        refused: answered.refused,
        verdict: j.verdict,
        misconception_id: j.misconceptionId,
        answered_at: answered.answered_at,
      })
      .eq("assessment_id", a.id)
      .eq("idx", idx)
      .is("answered_at", null);
    if (error) return fail("답을 저장하지 못했어요.");
    Object.assign(row, answered);
  }

  const open = rows.find((r) => !r.answered_at);
  if (open) return { ok: true, next: clientItem(rows, open), done: false };
  const step = await advance(gate, a.id, a.seed, rows, a.kind === "post" ? postFirstModule(await postStartStage(gate, a.id)) : undefined);
  if (step.ok && step.done) await markAttendFor(gate, a.child_id);
  return step;
}

/**
 * 사후 진단 시작 또는 이어 하기 (8-3). 부모가 요청했을 때만 새로 시작한다.
 * 처음 진단과 같은 엔진·다른 씨앗, 처음 진단의 경계 단계에서 시작. 진도(학습목표 상태)는 바꾸지 않는다.
 */
export async function startPostDiagnosis(childId: string): Promise<DiagnosisStep> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(childId) || !(await getChild(gate, childId))) return fail("아이를 찾지 못했어요.");

  const state = await postState(gate, childId);
  if (state.phase === "unavailable") return fail("다시 재 보기 표가 아직 없어요. supabase/tutor/09_stage8-3_post_diagnosis.sql을 실행해 주세요.");
  const first = await latestDiagnosis(gate, childId);
  if (!first?.result) return fail("처음 숫자 놀이(진단)를 먼저 해야 해요.");
  await tickSession(gate, childId, new Date(), false);

  if (state.open) {
    const a = state.open;
    const rows = await getRows(gate, a.id);
    const open = rows.find((r) => !r.answered_at);
    if (open) return { ok: true, assessmentId: a.id, next: clientItem(rows, open), done: false };
    return { ...(await advance(gate, a.id, a.seed, rows, postFirstModule(a.start_stage))), assessmentId: a.id } as DiagnosisStep;
  }
  if (!state.requested) return fail("지금은 할 놀이가 없어요. 자룡이 홈으로 가 볼까?");

  await gate.supabase.from("tutor_assessments").update({ status: "abandoned" }).eq("child_id", childId).eq("kind", "post").eq("status", "in_progress");
  const seed = Math.floor(Math.random() * 2_000_000) + 1;
  const startStage = first.result.startPoint.boundaryStage;
  const { data, error } = await gate.supabase.from("tutor_assessments").insert({ child_id: childId, seed, kind: "post", start_stage: startStage }).select("id").single();
  if (error || !data) return fail("놀이를 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.");
  revalidatePath("/tutor", "layout");
  return { ...(await advance(gate, data.id, seed, [], postFirstModule(startStage))), assessmentId: data.id } as DiagnosisStep;
}

/** 부모 화면: 사후 진단 요청 (아이 홈에 '다시 재 보기' 놀이가 뜬다) */
export async function requestPostDiagnosis(_prev: { error: string | null }, form: FormData): Promise<{ error: string | null }> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };
  const childId = String(form.get("id") ?? "");
  if (!isUuid(childId) || !(await getChild(gate, childId))) return { error: "아이를 찾지 못했어요." };
  const { error } = await gate.supabase.from("tutor_children").update({ post_requested_at: new Date().toISOString() }).eq("id", childId).eq("parent_email", gate.email);
  if (error) return { error: "저장하지 못했어요. supabase/tutor/09_stage8-3_post_diagnosis.sql을 실행했는지 확인해 주세요." };
  revalidatePath("/tutor", "layout");
  return { error: null };
}

/** 부모 화면: 진단 다시 하기 (이전 보고서는 남는다) */
export async function requestRediagnosis(_prev: { error: string | null }, form: FormData): Promise<{ error: string | null }> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };
  const childId = String(form.get("id") ?? "");
  if (!isUuid(childId) || !(await getChild(gate, childId))) return { error: "아이를 찾지 못했어요." };
  const { error } = await gate.supabase
    .from("tutor_children")
    .update({ diagnosis_requested_at: new Date().toISOString() })
    .eq("id", childId)
    .eq("parent_email", gate.email);
  if (error) return { error: "저장하지 못했어요. supabase/tutor/ 폴더의 SQL을 실행했는지 확인해 주세요." };
  revalidatePath("/tutor", "layout");
  return { error: null };
}
