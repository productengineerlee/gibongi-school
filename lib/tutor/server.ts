import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { CHILD_COLUMNS, type Child } from "./children";

/**
 * AI 튜터 서버 공용: 로그인한 부모와 아이 프로필 읽기.
 * 모든 표는 RLS로 부모 이메일에 묶여 있지만, 코드에서도 한 번 더 이메일로 거른다.
 */

export type ParentGate =
  | { ok: true; email: string; supabase: Awaited<ReturnType<typeof createClient>> }
  | { ok: false; reason: "not_configured" | "signed_out" };

export async function getParent(): Promise<ParentGate> {
  if (!isSupabaseConfigured()) return { ok: false, reason: "not_configured" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { ok: false, reason: "signed_out" };
  return { ok: true, email: user.email, supabase };
}

/** 표가 아직 없으면 tableMissing: true (supabase/tutor.sql을 실행하지 않은 경우) */
export async function listChildren(gate: Extract<ParentGate, { ok: true }>): Promise<{ children: Child[]; tableMissing: boolean }> {
  const { data, error } = await gate.supabase
    .from("tutor_children")
    .select(CHILD_COLUMNS)
    .eq("parent_email", gate.email)
    .order("created_at", { ascending: true });
  if (error) return { children: [], tableMissing: true };
  return { children: (data ?? []) as Child[], tableMissing: false };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getChild(gate: Extract<ParentGate, { ok: true }>, id: string): Promise<Child | null> {
  if (!UUID.test(id)) return null;
  const { data } = await gate.supabase.from("tutor_children").select(CHILD_COLUMNS).eq("id", id).eq("parent_email", gate.email).maybeSingle();
  return (data as Child | null) ?? null;
}

export function isUuid(id: string) {
  return UUID.test(id);
}
