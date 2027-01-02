"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { signOut } from "@/app/me/actions";

/**
 * 상단 메뉴 오른쪽: 로그인 전 [로그인] [회원가입], 로그인 뒤 [내 점수] [로그아웃].
 * 좁은 화면에서는 로그아웃을 숨긴다. 아이가 잘못 누르기 쉽고, 내 점수 화면 맨 아래에도 있다.
 * 이 브라우저의 로그인 쿠키만 읽는다 (서버에 묻지 않아 페이지가 느려지지 않는다). 화면을 옮길 때마다 다시 본다.
 */
export function AuthLinks() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    let alive = true;
    supabase.auth.getSession().then(({ data }) => alive && setSignedIn(Boolean(data.session)));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => alive && setSignedIn(Boolean(session)));
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [pathname]);

  const here = pathname && !pathname.startsWith("/login") && !pathname.startsWith("/reset-password") ? pathname : "/";
  const back = here !== "/" ? `&redirect=${encodeURIComponent(here)}` : "";
  const link = "whitespace-nowrap text-sm text-[var(--ink-faint)] hover:text-[var(--prime)]";

  return (
    <div className="order-2 ml-auto flex min-h-7 shrink-0 items-center gap-3 min-[960px]:order-3">
      {/* 쿠키를 읽기 전에는 비워 둔다 (로그인한 사람에게 '로그인'이 잠깐 보이지 않게) */}
      {signedIn === null ? null : signedIn ? (
        <>
          <Link href="/me" className={link}>
            내 점수
          </Link>
          <form action={signOut} className="hidden min-[960px]:block">
            <button type="submit" className={link}>
              로그아웃
            </button>
          </form>
        </>
      ) : (
        <>
          <Link href={`/login?mode=login${back}`} className={link}>
            로그인
          </Link>
          <Link
            href={`/login?mode=signup${back}`}
            className="whitespace-nowrap rounded-full bg-[var(--prime)] px-3 py-1 text-sm font-semibold text-[var(--surface)] hover:opacity-90"
          >
            회원가입
          </Link>
        </>
      )}
    </div>
  );
}
