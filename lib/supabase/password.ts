import { createClient } from "@supabase/supabase-js";

/**
 * 계정 비밀번호가 맞는지만 본다. 지금 로그인은 건드리지 않고, 확인하며 생긴 로그인은 바로 끝낸다.
 * limited: 너무 많이 시도해서 잠시 막힘
 */
export async function checkPassword(email: string, password: string): Promise<"ok" | "wrong" | "limited" | "error"> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) {
    // local: 방금 만든 로그인만 끝낸다 (기본값은 모든 기기에서 로그아웃된다)
    await supabase.auth.signOut({ scope: "local" });
    return "ok";
  }
  if (error.code === "invalid_credentials") return "wrong";
  return error.status === 429 ? "limited" : "error";
}
