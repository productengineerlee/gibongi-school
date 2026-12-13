import { createClient as createServiceClient } from "@supabase/supabase-js";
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

/**
 * 로컬 개발 전용: 이메일 로그인 없이 지정한 부모 계정으로 연다.
 * `next dev`(NODE_ENV=development)이고 .env.local에 TUTOR_DEV_EMAIL과 SUPABASE_SERVICE_ROLE_KEY가 모두 있을 때만 켜진다.
 * 서비스 키는 RLS를 건너뛰므로 .env.local에만 두고 Vercel에는 절대 넣지 않는다 (배포는 production이라 여기서 꺼진다).
 */
export function devParentEmail(): string | null {
  if (process.env.NODE_ENV !== "development") return null;
  const email = process.env.TUTOR_DEV_EMAIL?.trim();
  if (!email || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  return email;
}

export async function getParent(): Promise<ParentGate> {
  const devEmail = devParentEmail();
  if (devEmail) {
    const supabase = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return { ok: true, email: devEmail, supabase: supabase as unknown as Awaited<ReturnType<typeof createClient>> };
  }
  if (!isSupabaseConfigured()) return { ok: false, reason: "not_configured" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { ok: false, reason: "signed_out" };
  return { ok: true, email: user.email, supabase };
}

/** 표가 아직 없으면 tableMissing: true (supabase/tutor/ 폴더의 SQL을 실행하지 않은 경우) */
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
