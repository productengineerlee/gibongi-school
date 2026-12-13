import Link from "next/link";
import { PageContainer, Hero } from "@/components/layout/PageChrome";
import { Card } from "@/components/diagram/primitives";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "./ResetPasswordForm";

/** 비밀번호 찾기 메일 링크가 도착하는 곳 (/auth/callback에서 로그인된 뒤). 새 비밀번호를 정한다. */
export default async function ResetPasswordPage() {
  const user = isSupabaseConfigured() ? (await (await createClient()).auth.getUser()).data.user : null;
  return (
    <PageContainer>
      <Hero eyebrow="비밀번호 정하기" title="새 비밀번호 정하기" lede="다음부터는 이메일과 이 비밀번호로 바로 로그인해요." />
      <Card className="max-w-[420px]">
        {user?.email ? (
          <ResetPasswordForm email={user.email} />
        ) : (
          <div className="flex flex-col gap-3 text-sm text-[var(--ink-soft)]">
            <p className="break-keep">링크가 만료됐거나 이미 쓴 링크예요. 비밀번호 찾기를 다시 해 주세요.</p>
            <Link href="/login?mode=forgot" className="w-fit font-semibold text-[var(--composite)] hover:underline">
              비밀번호 찾기 →
            </Link>
          </div>
        )}
      </Card>
    </PageContainer>
  );
}
