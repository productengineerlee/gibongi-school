import Link from "next/link";
import { HanjaAdmin } from "@/components/hanja/HanjaAdmin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "아빠 추천 한자 관리 · 기본기 학교", robots: { index: false } };

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <h1 className="font-display text-xl font-bold text-[var(--ink)]">{title}</h1>
      <div className="text-sm leading-relaxed text-[var(--ink-soft)]">{children}</div>
    </div>
  );
}

export default async function Page() {
  if (!isSupabaseConfigured()) {
    return <Notice title="아빠 추천 한자 관리">로그인 기능이 연결되지 않아 관리자 화면을 쓸 수 없어요.</Notice>;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return (
      <Notice title="아빠 추천 한자 관리">
        <p>관리자 화면은 로그인해야 열려요.</p>
        <Link href="/login?redirect=/hanja/admin" className="mt-3 inline-block rounded-lg bg-[var(--prime)] px-4 py-2.5 font-semibold text-[var(--surface)]">
          로그인하러 가기
        </Link>
      </Notice>
    );
  }

  const { data: admin, error } = await supabase.from("hanja_admins").select("email").eq("email", user.email).maybeSingle();

  if (error) {
    return (
      <Notice title="관리자 표가 아직 없어요">
        Supabase SQL Editor에서 <code>supabase/hanja-daily.sql</code>을 먼저 실행해 주세요.
      </Notice>
    );
  }

  if (!admin) {
    return (
      <Notice title="관리자 권한이 없어요">
        <p>{user.email} 계정은 관리자 목록에 없어요.</p>
        <p className="mt-2">
          관리자라면 Supabase SQL Editor에서 <code>insert into hanja_admins (email) values (&apos;이메일&apos;);</code> 를 실행해 주세요.
        </p>
      </Notice>
    );
  }

  const { error: picksError } = await supabase.from("hanja_picks").select("id").limit(1);
  if (picksError) {
    return (
      <Notice title="아빠 추천 표가 아직 없어요">
        Supabase SQL Editor에서 <code>supabase/hanja-picks.sql</code>을 실행해 주세요.
      </Notice>
    );
  }

  return <HanjaAdmin />;
}
