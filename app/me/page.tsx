import Link from "next/link";
import { PageContainer, Hero } from "@/components/layout/PageChrome";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ChildOverview } from "@/components/learn/ChildOverview";
import { loadOverview } from "@/lib/learn/overview-store";
import { getParent, listChildren } from "@/lib/tutor/server";
import { signOut } from "./actions";

const PARENT_LINK = "font-semibold text-[var(--composite)] hover:underline";

/** 내 점수: 아이마다 모든 과목의 기록을 모아 보고, 아래에 수학기본 종합문제 점수를 둔다. 아이도 보는 화면이라 계정과 부모 화면 링크는 맨 아래에 모은다. ?child=아이 id */
export default async function MePage({ searchParams }: { searchParams: Promise<{ child?: string | string[] }> }) {
  if (!isSupabaseConfigured()) {
    return (
      <PageContainer>
        <Hero eyebrow="내 점수" title="내 점수" lede="로그인 기능이 아직 연결되지 않았어요." />
      </PageContainer>
    );
  }

  const gate = await getParent();
  if (!gate.ok) {
    return (
      <PageContainer>
        <Hero eyebrow="내 점수" title="내 점수" lede="점수를 보려면 먼저 로그인해주세요." />
        <Link href="/login?redirect=/me" className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
          로그인하러 가기
        </Link>
      </PageContainer>
    );
  }

  const [{ child: wanted }, { children, tableMissing }, { data: attempts }] = await Promise.all([
    searchParams,
    listChildren(gate),
    gate.supabase.from("attempts").select("course_key, score, total, completed_at").eq("email", gate.email).order("completed_at", { ascending: false }),
  ]);
  const child = children.find((c) => c.id === wanted) ?? children[0];
  const overview = child && (await loadOverview(gate, child));

  return (
    <PageContainer>
      <Hero eyebrow="내 점수" title="내 점수" lede="지금까지 공부한 것을 모두 모았어요." />
      <section className="flex flex-col gap-5">
        {child && overview ? (
          <>
            <h2 className="font-display text-2xl font-bold text-[var(--ink)]">{child.nickname}의 학습 기록</h2>
            {children.length > 1 && (
              <nav aria-label="아이 고르기" className="flex flex-wrap gap-2">
                {children.map((c) => (
                  <Link
                    key={c.id}
                    href={`/me?child=${c.id}`}
                    scroll={false}
                    aria-current={c.id === child.id ? "page" : undefined}
                    className={`rounded-full border-2 px-4 py-2 text-sm font-bold ${c.id === child.id ? "border-[var(--prime)] bg-[var(--prime)] text-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--prime)]"}`}
                  >
                    {c.nickname}
                  </Link>
                ))}
              </nav>
            )}
            <ChildOverview data={overview} />
          </>
        ) : tableMissing ? (
          <p className="text-sm text-[var(--ink-soft)]">아이 기록을 지금은 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>
        ) : (
          <>
            <h2 className="font-display text-2xl font-bold text-[var(--ink)]">아이의 학습 기록</h2>
            <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">이 계정에는 아직 아이 프로필이 없어요. 프로필을 만들면 모든 과목의 기록이 여기에 모여요.</p>
            <Link href="/tutor" className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
              아이 프로필 만들기
            </Link>
          </>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-bold text-[var(--ink)]">수학기본 종합문제</h2>
        {!attempts || attempts.length === 0 ? (
          <p className="text-sm text-[var(--ink-faint)]">아직 응시한 종합문제가 없어요.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {attempts.map((a, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <span className="font-mono-num text-sm text-[var(--ink)]">{a.course_key}</span>
                <span className="font-mono-num text-sm font-bold text-[var(--prime)]">
                  {a.score} / {a.total}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="for-parent" className="flex flex-col gap-3 border-t border-[var(--border)] pt-6 text-sm text-[var(--ink-soft)]">
        <h2 id="for-parent" className="font-bold text-[var(--ink)]">부모님께</h2>
        {child && (
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={`/tutor/parent/week/${child.id}`} className={PARENT_LINK}>AI 튜터 주간 보고서</Link>
            <Link href={`/tutor/parent/progress/${child.id}`} className={PARENT_LINK}>AI 튜터 진도 지도</Link>
            <Link href="/ox/parent" className={PARENT_LINK}>O,X퀴즈 답과 이유 · 쿠폰 PIN</Link>
            <Link href="/english/parent" className={PARENT_LINK}>영어 출석과 자주 틀리는 단어</Link>
          </div>
        )}
        <form action={signOut} className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="break-all">{gate.email}로 로그인되어 있어요.</span>
          <button type="submit" className="font-semibold underline underline-offset-2 hover:text-[var(--prime)]">
            로그아웃
          </button>
        </form>
      </section>
    </PageContainer>
  );
}
