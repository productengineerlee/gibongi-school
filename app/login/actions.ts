"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * 이메일 + 비밀번호 로그인 (서버 액션).
 * - 회원가입: Supabase의 'Confirm email'이 꺼져 있으면 가입 즉시 로그인된다. 켜져 있으면 인증 메일을 한 번 보낸다.
 * - 비밀번호 찾기: 재설정 메일 → /auth/callback → /reset-password 에서 새 비밀번호를 정한다.
 *   (예전에 메일 링크로만 로그인하던 계정은 비밀번호가 없으니, 처음 한 번 이 길로 비밀번호를 만든다.)
 */

export type AuthState = { error?: string; success?: string; email?: string };

const MIN_PASSWORD = 8;

/** 같은 사이트 안의 경로만 ("//다른사이트" 같은 주소는 첫 화면으로) */
function safePath(p: FormDataEntryValue | null): string {
  const s = typeof p === "string" ? p : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function authMessage(e: { message: string; code?: string; status?: number }): string {
  const code = e.code ?? "";
  const m = e.message.toLowerCase();
  if (code === "invalid_credentials" || m.includes("invalid login credentials")) return "이메일 또는 비밀번호가 맞지 않아요. 예전에 메일 링크로만 로그인했다면 '비밀번호 찾기'로 비밀번호를 먼저 만들어 주세요.";
  if (code === "email_not_confirmed" || m.includes("email not confirmed")) return "가입 인증 메일의 링크를 먼저 눌러 주세요.";
  if (code === "user_already_exists" || m.includes("already registered")) return "이미 가입된 이메일이에요. 로그인하거나 비밀번호 찾기를 해 주세요.";
  if (code === "weak_password" || m.includes("password")) return `비밀번호는 ${MIN_PASSWORD}자 이상으로, 추측하기 어렵게 정해 주세요.`;
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || e.status === 429 || m.includes("rate limit")) return "요청이 너무 많았어요. 잠시 뒤에 다시 해 주세요.";
  if (code === "signup_disabled") return "지금은 새로 가입할 수 없어요.";
  if (code === "email_address_invalid" || code === "validation_failed") return "이메일 주소를 다시 확인해 주세요.";
  return "처리하지 못했어요. 잠시 뒤에 다시 해 주세요.";
}

function readEmail(formData: FormData): string {
  return String(formData.get("email") ?? "").trim().toLowerCase();
}

const notReady: AuthState = { error: "아직 로그인 기능이 연결되지 않았어요. 관리자에게 문의해 주세요." };

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notReady;
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");
  if (!email.includes("@") || !password) return { error: "이메일과 비밀번호를 입력해 주세요.", email };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authMessage(error), email };
  revalidatePath("/", "layout");
  redirect(safePath(formData.get("redirect")));
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notReady;
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!email.includes("@")) return { error: "이메일 주소를 확인해 주세요.", email };
  if (password.length < MIN_PASSWORD) return { error: `비밀번호는 ${MIN_PASSWORD}자 이상으로 정해 주세요.`, email };
  if (password !== confirm) return { error: "비밀번호 확인이 같지 않아요.", email };

  const next = safePath(formData.get("redirect"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback?redirect=${encodeURIComponent(next)}` },
  });
  if (error) return { error: authMessage(error), email };
  // 이미 가입된 이메일이면 Supabase는 오류 없이 빈 identities를 돌려준다
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { error: "이미 가입된 이메일이에요. 로그인하거나 비밀번호 찾기를 해 주세요.", email };
  }
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(next);
  }
  return { success: `${email}로 가입 인증 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요.`, email };
}

export async function requestPasswordReset(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notReady;
  const email = readEmail(formData);
  if (!email.includes("@")) return { error: "이메일 주소를 확인해 주세요.", email };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/callback?redirect=${encodeURIComponent("/reset-password")}`,
  });
  if (error) return { error: authMessage(error), email };
  // 가입 여부는 알려 주지 않는다
  return { success: `${email}이 가입된 주소라면 비밀번호를 정하는 메일을 보냈어요. 메일의 링크를 눌러 주세요.`, email };
}

/** 재설정 메일 링크로 들어와 로그인된 상태에서 새 비밀번호를 정한다 */
export async function updatePassword(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notReady;
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD) return { error: `비밀번호는 ${MIN_PASSWORD}자 이상으로 정해 주세요.` };
  if (password !== confirm) return { error: "비밀번호 확인이 같지 않아요." };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "링크가 만료됐어요. 비밀번호 찾기를 다시 해 주세요." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authMessage(error) };
  revalidatePath("/", "layout");
  return { success: "새 비밀번호를 정했어요. 다음부터는 이메일과 비밀번호로 로그인하면 돼요." };
}
