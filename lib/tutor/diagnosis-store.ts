import type { ParentGate } from "./server";
import type { DiagnosisResult, ItemRow } from "./assessment";

/** 진단 기록 읽기 (서버 전용). 권한은 RLS + 호출 전 getChild로 확인한다. */

type Gate = Extract<ParentGate, { ok: true }>;

export const ROW_COLUMNS = "idx, module_id, slot_id, item_seed, given, seconds, counted_one_by_one, refused, answered_at";

/** 하던 진단을 이 시간 안에 다시 열면 이어서 한다 */
export const RESUME_HOURS = 24;

export type AssessmentRow = {
  id: string;
  child_id: string;
  kind: "diagnosis" | "post";
  status: "in_progress" | "finished" | "abandoned";
  seed: number;
  stop_reason: string | null;
  result: DiagnosisResult | null;
  started_at: string;
  finished_at: string | null;
};

const ASSESSMENT_COLUMNS = "id, child_id, kind, status, seed, stop_reason, result, started_at, finished_at";

export function isStale(a: Pick<AssessmentRow, "started_at">, now = Date.now()) {
  return now - new Date(a.started_at).getTime() > RESUME_HOURS * 3600 * 1000;
}

export async function listAssessments(gate: Gate, childId: string): Promise<AssessmentRow[]> {
  const { data } = await gate.supabase
    .from("tutor_assessments")
    .select(ASSESSMENT_COLUMNS)
    .eq("child_id", childId)
    .eq("kind", "diagnosis")
    .order("started_at", { ascending: false });
  return (data ?? []) as AssessmentRow[];
}

export async function getAssessment(gate: Gate, id: string): Promise<AssessmentRow | null> {
  const { data } = await gate.supabase.from("tutor_assessments").select(ASSESSMENT_COLUMNS).eq("id", id).maybeSingle();
  return (data as AssessmentRow | null) ?? null;
}

export async function getRows(gate: Gate, assessmentId: string): Promise<ItemRow[]> {
  const { data } = await gate.supabase.from("tutor_assessment_items").select(ROW_COLUMNS).eq("assessment_id", assessmentId).order("idx");
  return ((data ?? []) as ItemRow[]).map((r) => ({ ...r, item_seed: Number(r.item_seed) }));
}

export async function getRequestedAt(gate: Gate, childId: string): Promise<string | null> {
  const { data } = await gate.supabase.from("tutor_children").select("diagnosis_requested_at").eq("id", childId).maybeSingle();
  return (data as { diagnosis_requested_at: string | null } | null)?.diagnosis_requested_at ?? null;
}

export type DiagnosisState =
  | { phase: "table_missing" }
  | { phase: "ready" }
  | { phase: "in_progress"; assessment: AssessmentRow }
  | { phase: "finished"; assessment: AssessmentRow };

/**
 * 아이의 진단 상태.
 * - 하던 진단(24시간 안) → 이어 하기
 * - 끝난 진단이 있고, 그 뒤에 부모가 "다시 하기"를 누르지 않았다 → 끝
 * - 그 밖 → 새로 시작할 수 있음
 */
export async function diagnosisState(gate: Gate, childId: string): Promise<DiagnosisState> {
  const { error } = await gate.supabase.from("tutor_assessments").select("id").limit(1);
  if (error) return { phase: "table_missing" };

  const list = await listAssessments(gate, childId);
  const open = list.find((a) => a.status === "in_progress" && !isStale(a));
  if (open) return { phase: "in_progress", assessment: open };

  const finished = list.find((a) => a.status === "finished");
  if (finished) {
    const requested = await getRequestedAt(gate, childId);
    if (!requested || new Date(requested) <= new Date(finished.finished_at ?? finished.started_at)) return { phase: "finished", assessment: finished };
  }
  return { phase: "ready" };
}

// ───────────────────────── 사후 진단 (8-3, supabase/tutor/09_stage8-3_post_diagnosis.sql) ─────────────────────────

export type PostRow = AssessmentRow & { start_stage: number | null };

export type PostState =
  /** 09 SQL을 아직 실행하지 않음 */
  | { phase: "unavailable" }
  | {
      phase: "ready";
      /** 끝난 사후 진단 (최근 것 먼저) */
      finished: PostRow[];
      /** 하던 사후 진단 (24시간 안) */
      open: PostRow | null;
      /** 부모가 요청했고 아직 시작하지 않음 → 아이 홈에 놀이 버튼 */
      requested: boolean;
      requestedAt: string | null;
    };

/** 아이의 사후 진단 상태. 표에 열이 없으면(09 전) unavailable */
export async function postState(gate: Gate, childId: string): Promise<PostState> {
  const [{ data, error }, child] = await Promise.all([
    gate.supabase.from("tutor_assessments").select(`${ASSESSMENT_COLUMNS}, start_stage`).eq("child_id", childId).eq("kind", "post").order("started_at", { ascending: false }).limit(50),
    gate.supabase.from("tutor_children").select("post_requested_at").eq("id", childId).maybeSingle(),
  ]);
  if (error || child.error) return { phase: "unavailable" };
  const rows = (data ?? []) as PostRow[];
  const requestedAt = (child.data as { post_requested_at: string | null } | null)?.post_requested_at ?? null;
  const open = rows.find((r) => r.status === "in_progress" && !isStale(r)) ?? null;
  const lastStarted = rows[0]?.started_at ?? null;
  return {
    phase: "ready",
    finished: rows.filter((r) => r.status === "finished"),
    open,
    requested: Boolean(requestedAt) && (!lastStarted || requestedAt! > lastStarted),
    requestedAt,
  };
}

/** 사후 진단이 시작한 단계 (처음 진단이면 null) */
export async function postStartStage(gate: Gate, assessmentId: string): Promise<number | null> {
  const { data } = await gate.supabase.from("tutor_assessments").select("start_stage").eq("id", assessmentId).maybeSingle();
  return (data as { start_stage: number | null } | null)?.start_stage ?? null;
}
