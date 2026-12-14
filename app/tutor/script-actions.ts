"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aiErrorFatal, aiErrorMessage, hasApiKey, MODELS, recordUsage } from "@/lib/tutor/ai";
import { errorCount, isScriptObjective, SCRIPT_BATCH_MAX, isSectionKey, ScriptSchema, setText, type Script } from "@/lib/tutor/script";
import { generateScript, regenerateSection } from "@/lib/tutor/script-ai";
import { getScriptRow, insertVersion, isAdmin } from "@/lib/tutor/script-store";
import { getParent } from "@/lib/tutor/server";

export type ScriptFormState = { error: string | null; done?: string };

const NOTE_MAX = 300;

async function adminGate() {
  const gate = await getParent();
  if (!gate.ok) return { ok: false, error: "로그인이 필요해요." } as const;
  if (!(await isAdmin(gate))) return { ok: false, error: "대본은 관리자만 만들고 고칠 수 있어요." } as const;
  return { ok: true, gate } as const;
}

function scriptsPath(objectiveId: string) {
  return `/tutor/parent/scripts/${objectiveId}`;
}

type AdminGate = Extract<Awaited<ReturnType<typeof adminGate>>, { ok: true }>["gate"];

/** 대본 하나 만들어 새 초안으로 저장 (createScript와 단원 일괄 만들기가 같이 쓴다). 사용 기록도 남긴다. */
async function generateAndSave(
  gate: AdminGate,
  objectiveId: string,
  note: string,
): Promise<{ ok: true; version: number; costUsd: number; errors: number } | { ok: false; error: string; costUsd: number; fatal?: boolean }> {
  let result;
  try {
    result = await generateScript(objectiveId, note);
  } catch (e) {
    const error = aiErrorMessage(e);
    await recordUsage(gate, { purpose: "script", objectiveId, usage: null, model: MODELS.script, error });
    return { ok: false, error, costUsd: 0, fatal: aiErrorFatal(e) };
  }
  await recordUsage(gate, { purpose: "script", objectiveId, usage: result.usage, model: MODELS.script, error: result.ok ? undefined : result.error });
  const costUsd = result.usage?.costUsd ?? 0;
  if (!result.ok) return { ok: false, error: result.error, costUsd, fatal: result.fatal };

  const saved = await insertVersion(gate, objectiveId, result.value, result.usage.model, note || null);
  if (!saved.ok) return { ok: false, error: saved.error, costUsd };
  return { ok: true, version: saved.row.version, costUsd, errors: errorCount(saved.row.lint) };
}

/** 차시 대본 새로 만들기 (Claude 호출, 1~3분) */
export async function createScript(_prev: ScriptFormState, form: FormData): Promise<ScriptFormState> {
  const objectiveId = String(form.get("objectiveId") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, NOTE_MAX);
  if (!isScriptObjective(objectiveId)) return { error: "이번 단계에서 만드는 차시가 아니에요." };
  if (!hasApiKey()) return { error: "API 키가 없어요. 대본은 .env.local에 ANTHROPIC_API_KEY가 있는 곳(로컬)에서 만들어요." };
  const a = await adminGate();
  if (!a.ok) return { error: a.error };

  const saved = await generateAndSave(a.gate, objectiveId, note);
  if (!saved.ok) return { error: saved.error };
  revalidatePath("/tutor/parent/scripts", "layout");
  redirect(`${scriptsPath(objectiveId)}?v=${saved.version}`);
}

export type DraftResult =
  | { objectiveId: string; status: "made"; version: number; costUsd: number; errors: number }
  | { objectiveId: string; status: "skipped"; reason: string }
  | { objectiveId: string; status: "failed"; error: string; costUsd: number; fatal?: boolean };

export type DraftBatchResult = { ok: true; results: DraftResult[] } | { ok: false; error: string };

/**
 * 단원 일괄 만들기용: 차시 몇 개(최대 SCRIPT_BATCH_MAX)를 동시에 만들어 초안으로 저장하고 결과를 돌려준다 (다른 페이지로 넘기지 않음).
 * Next.js는 한 화면의 서버 액션을 하나씩 차례로 보내므로, 동시에 만들기는 이 액션 안에서 한다.
 * 초안이나 승인된 대본이 이미 있는 차시는 건너뛴다 (두 번 누르거나 다른 창에서 만든 경우 돈이 두 번 들지 않게).
 */
export async function createDraftBatch(objectiveIds: string[]): Promise<DraftBatchResult> {
  if (!Array.isArray(objectiveIds) || objectiveIds.length === 0) return { ok: false, error: "만들 차시가 없어요." };
  if (objectiveIds.length > SCRIPT_BATCH_MAX) return { ok: false, error: `한 번에 ${SCRIPT_BATCH_MAX}개까지만 만들 수 있어요.` };
  const ids = [...new Set(objectiveIds.map(String))];
  if (!ids.every(isScriptObjective)) return { ok: false, error: "이번 단계에서 만드는 차시가 아니에요." };
  if (!hasApiKey()) return { ok: false, error: "API 키가 없어요. 대본은 .env.local에 ANTHROPIC_API_KEY가 있는 곳(로컬)에서 만들어요." };
  const a = await adminGate();
  if (!a.ok) return { ok: false, error: a.error };

  const { data: existing, error } = await a.gate.supabase
    .from("tutor_scripts")
    .select("objective_id")
    .in("objective_id", ids)
    .in("status", ["draft", "approved"]);
  if (error) return { ok: false, error: "대본 목록을 읽지 못했어요. 다시 해 주세요." };
  const has = new Set((existing ?? []).map((r) => r.objective_id as string));

  const results = await Promise.all(
    ids.map(async (objectiveId): Promise<DraftResult> => {
      if (has.has(objectiveId)) return { objectiveId, status: "skipped", reason: "이미 대본이 있어요." };
      const saved = await generateAndSave(a.gate, objectiveId, "");
      return saved.ok
        ? { objectiveId, status: "made", version: saved.version, costUsd: saved.costUsd, errors: saved.errors }
        : { objectiveId, status: "failed", error: saved.error, costUsd: saved.costUsd, fatal: saved.fatal };
    }),
  );
  if (results.some((r) => r.status === "made")) revalidatePath("/tutor/parent/scripts", "layout");
  return { ok: true, results };
}

/** 대본의 한 부분만 다시 만들기 → 새 버전 */
export async function regenerateScriptSection(_prev: ScriptFormState, form: FormData): Promise<ScriptFormState> {
  const id = String(form.get("scriptId") ?? "");
  const section = String(form.get("section") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, NOTE_MAX);
  if (!isSectionKey(section)) return { error: "다시 만들 부분을 골라 주세요." };
  if (!hasApiKey()) return { error: "API 키가 없어요. 다시 만들기는 .env.local에 ANTHROPIC_API_KEY가 있는 곳(로컬)에서 해요." };
  const a = await adminGate();
  if (!a.ok) return { error: a.error };
  const row = await getScriptRow(a.gate, id);
  if (!row) return { error: "대본을 찾지 못했어요." };

  let result;
  try {
    result = await regenerateSection(row.objective_id, row.script, section, note);
  } catch (e) {
    const error = aiErrorMessage(e);
    await recordUsage(a.gate, { purpose: "script_section", objectiveId: row.objective_id, usage: null, model: MODELS.script, error });
    return { error };
  }
  await recordUsage(a.gate, {
    purpose: "script_section",
    objectiveId: row.objective_id,
    usage: result.usage,
    model: MODELS.script,
    error: result.ok ? undefined : result.error,
  });
  if (!result.ok) return { error: result.error };

  const saved = await insertVersion(a.gate, row.objective_id, result.value, result.usage.model, `v${row.version}에서 '${section}' 다시 만들기${note ? `: ${note}` : ""}`);
  if (!saved.ok) return { error: saved.error };
  revalidatePath("/tutor/parent/scripts", "layout");
  redirect(`${scriptsPath(row.objective_id)}?v=${saved.row.version}`);
}

/** 고친 글을 새 버전으로 저장 (AI 없음) */
export async function saveScriptEdits(_prev: ScriptFormState, form: FormData): Promise<ScriptFormState> {
  const id = String(form.get("scriptId") ?? "");
  let edits: Record<string, string>;
  try {
    edits = JSON.parse(String(form.get("edits") ?? "{}"));
  } catch {
    return { error: "고친 내용을 읽지 못했어요." };
  }
  const entries = Object.entries(edits).filter(([, v]) => typeof v === "string");
  if (entries.length === 0) return { error: "고친 곳이 없어요." };
  const a = await adminGate();
  if (!a.ok) return { error: a.error };
  const row = await getScriptRow(a.gate, id);
  if (!row) return { error: "대본을 찾지 못했어요." };

  let script: Script = row.script;
  for (const [path, value] of entries) {
    const v = value.trim().slice(0, 400);
    if (!v) return { error: "빈 칸으로 둘 수 없어요. 고칠 말을 넣어 주세요." };
    const next = setText(script, path, v);
    if (!next) return { error: `고칠 수 없는 곳이에요: ${path}` };
    script = next;
  }
  const saved = await insertVersion(a.gate, row.objective_id, script, row.model, `v${row.version}에서 직접 고침 (${entries.length}곳)`);
  if (!saved.ok) return { error: saved.error };
  revalidatePath("/tutor/parent/scripts", "layout");
  redirect(`${scriptsPath(row.objective_id)}?v=${saved.row.version}`);
}

/** 승인: 이 버전을 수업에 쓴다. 앞서 승인된 버전은 '지난 버전'이 된다. */
export async function approveScript(_prev: ScriptFormState, form: FormData): Promise<ScriptFormState> {
  const id = String(form.get("scriptId") ?? "");
  const a = await adminGate();
  if (!a.ok) return { error: a.error };
  const row = await getScriptRow(a.gate, id);
  if (!row) return { error: "대본을 찾지 못했어요." };
  if (row.status === "approved") return { error: null, done: "이미 승인된 버전이에요." };
  if (!ScriptSchema.safeParse(row.script).success) return { error: "대본 형식이 맞지 않아 승인할 수 없어요." };
  if (errorCount(row.lint) > 0) return { error: "빨간 표시(고쳐야 할 곳)를 먼저 고쳐 주세요." };

  const { error: e1 } = await a.gate.supabase
    .from("tutor_scripts")
    .update({ status: "archived" })
    .eq("objective_id", row.objective_id)
    .eq("status", "approved");
  if (e1) return { error: "승인하지 못했어요. 다시 해 주세요." };
  const { error: e2 } = await a.gate.supabase
    .from("tutor_scripts")
    .update({ status: "approved", approved_by: a.gate.email, approved_at: new Date().toISOString() })
    .eq("id", row.id);
  if (e2) return { error: "승인하지 못했어요. 다시 해 주세요." };
  revalidatePath("/tutor/parent/scripts", "layout");
  return { error: null, done: `v${row.version}을 승인했어요. 이제 수업에서 이 대본을 써요.` };
}
