import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** 같은 사이트 안의 경로만 허용한다 ("//다른사이트" 같은 주소는 첫 화면으로) */
function safePath(p: string | null) {
  return p && p.startsWith("/") && !p.startsWith("//") ? p : "/";
}

/**
 * 로그인 메일 링크가 도착하는 곳. 두 방식을 모두 받는다.
 * - token_hash (권장): 메일 양식이 {{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email 일 때.
 *   어느 브라우저·기기에서 열어도 로그인된다.
 * - code (Supabase 기본 메일 양식): 링크를 요청한 브라우저에서 열어야만 로그인된다.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const redirect = safePath(searchParams.get("redirect"));
  // reason: Supabase 오류 종류 이름만 남긴다 (원인 찾기용, 비밀 값 아님)
  const failed = (reason: string) =>
    NextResponse.redirect(`${origin}/login?redirect=${encodeURIComponent(redirect)}&error=link&reason=${encodeURIComponent(reason.slice(0, 60))}`);

  const linkError = searchParams.get("error_code") ?? searchParams.get("error");
  if (linkError) return failed(linkError);

  const supabase = await createClient();
  const tokenHash = searchParams.get("token_hash");
  const code = searchParams.get("code");

  if (tokenHash) {
    const type = (searchParams.get("type") ?? "email") as EmailOtpType;
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return failed(error.code ?? "verify_failed");
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return failed(error.code ?? "exchange_failed");
  } else {
    return failed("no_code");
  }

  return NextResponse.redirect(`${origin}${redirect}`);
}
