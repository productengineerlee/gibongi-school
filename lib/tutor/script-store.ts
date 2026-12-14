/**
 * 수업 대본 읽기·쓰기 (서버). 쓰기는 관리자(hanja_admins)만 RLS로 허용된다.
 */

import type { ParentGate } from "./server";
import { lintScript, SCRIPT_COLUMNS, ScriptSchema, type Script, type ScriptRow } from "./script";

type Gate = Extract<ParentGate, { ok: true }>;

export async function isAdmin(gate: Gate): Promise<boolean> {
  const { data } = await gate.supabase.from("hanja_admins").select("email").eq("email", gate.email).maybeSingle();
  return Boolean(data);
}

export type ScriptSummary = Pick<ScriptRow, "id" | "objective_id" | "version" | "status" | "created_at" | "approved_at"> & { errors: number };

/** 목록용: 대본 본문 없이 버전·상태만. 표가 없으면 tableMissing */
export async function listScriptSummaries(gate: Gate): Promise<{ rows: ScriptSummary[]; tableMissing: boolean }> {
  const { data, error } = await gate.supabase
    .from("tutor_scripts")
    .select("id, objective_id, version, status, created_at, approved_at, lint")
    .order("version", { ascending: false });
  if (error) return { rows: [], tableMissing: true };
  return {
    rows: (data ?? []).map((r) => ({
      id: r.id,
      objective_id: r.objective_id,
      version: r.version,
      status: r.status,
      created_at: r.created_at,
      approved_at: r.approved_at,
      errors: ((r.lint ?? []) as { level: string }[]).filter((i) => i.level === "error").length,
    })),
    tableMissing: false,
  };
}

/**
 * 읽은 대본을 지금 형식·지금 검사 규칙으로 맞춘다: 그림의 새 칸은 기본값으로 채우고(10-1 전 대본),
 * 검사는 저장 때 결과 대신 지금 규칙으로 다시 한다 (규칙을 고치면 검토 화면과 승인에 바로 반영).
 */
function current(row: ScriptRow): ScriptRow {
  const parsed = ScriptSchema.safeParse(row.script);
  if (!parsed.success) return row;
  return { ...row, script: parsed.data, lint: lintScript(parsed.data, row.objective_id) };
}

export async function listVersions(gate: Gate, objectiveId: string): Promise<ScriptRow[]> {
  const { data } = await gate.supabase.from("tutor_scripts").select(SCRIPT_COLUMNS).eq("objective_id", objectiveId).order("version", { ascending: false });
  return ((data ?? []) as ScriptRow[]).map(current);
}

export async function getScriptRow(gate: Gate, id: string): Promise<ScriptRow | null> {
  const { data } = await gate.supabase.from("tutor_scripts").select(SCRIPT_COLUMNS).eq("id", id).maybeSingle();
  return data ? current(data as ScriptRow) : null;
}

/** 새 버전으로 저장 (늘 초안). 같은 버전 번호가 겹치면 한 번 더 시도한다. */
export async function insertVersion(
  gate: Gate,
  objectiveId: string,
  script: Script,
  model: string,
  note: string | null,
): Promise<{ ok: true; row: ScriptRow } | { ok: false; error: string }> {
  const parsed = ScriptSchema.safeParse(script);
  if (!parsed.success) return { ok: false, error: "대본 형식이 맞지 않아요." };
  const lint = lintScript(parsed.data, objectiveId);
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: top } = await gate.supabase
      .from("tutor_scripts")
      .select("version")
      .eq("objective_id", objectiveId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    const version = (top?.version ?? 0) + 1;
    const { data, error } = await gate.supabase
      .from("tutor_scripts")
      .insert({ objective_id: objectiveId, version, status: "draft", script: parsed.data, lint, model, note: note?.slice(0, 500) || null, created_by: gate.email })
      .select(SCRIPT_COLUMNS)
      .single();
    if (!error && data) return { ok: true, row: data as ScriptRow };
    if (error?.code !== "23505") return { ok: false, error: "저장하지 못했어요. 관리자로 로그인했는지, supabase/tutor/ 폴더의 SQL을 실행했는지 확인해 주세요." };
  }
  return { ok: false, error: "다른 곳에서 같은 대본을 저장하고 있어요. 새로 고침 뒤 다시 해 주세요." };
}

/** 차시 하나의 대본 상태: 승인 대본이 있으면 approved, 초안만 있으면 draft, 없으면 none. review = 가장 새 버전이 초안 (검토할 것) */
export type ObjectiveScriptState = { state: "none" | "draft" | "approved"; review: boolean; latest: ScriptSummary | null; approved: ScriptSummary | null };

export function objectiveScriptState(rows: ScriptSummary[], objectiveId: string): ObjectiveScriptState {
  const versions = rows.filter((r) => r.objective_id === objectiveId).sort((a, b) => b.version - a.version);
  const latest = versions[0] ?? null;
  const approved = versions.find((r) => r.status === "approved") ?? null;
  const hasDraft = versions.some((r) => r.status === "draft");
  return { state: approved ? "approved" : hasDraft ? "draft" : "none", review: latest?.status === "draft", latest, approved };
}

/** 검토할 초안이 있는 차시 (커리큘럼 순서) */
export function reviewQueue(rows: ScriptSummary[], objectiveIds: string[]): string[] {
  return objectiveIds.filter((id) => objectiveScriptState(rows, id).review);
}
