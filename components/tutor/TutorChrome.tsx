import type { ReactNode } from "react";
import Link from "next/link";

export function TutorPage({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex max-w-page flex-col gap-10 px-4 sm:px-6 pb-[88px] pt-12">{children}</div>;
}

export function TutorHeader({ eyebrow, title, lede, back }: { eyebrow: string; title: string; lede?: string; back?: { href: string; label: string } }) {
  return (
    <header className="flex flex-col gap-3">
      <div className="font-mono-num text-[12.5px] font-semibold tracking-[0.14em] text-[var(--composite)]">
        {back ? (
          <Link href={back.href} className="hover:underline">
            ← {back.label}
          </Link>
        ) : (
          eyebrow
        )}
      </div>
      <h1 className="font-display break-keep text-balance text-[clamp(28px,4.6vw,42px)] font-bold leading-[1.2] text-[var(--ink)]">{title}</h1>
      {lede && <p className="break-keep text-pretty text-[16px] leading-relaxed text-[var(--ink-soft)]">{lede}</p>}
    </header>
  );
}

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
      {title && <h2 className="font-display text-lg font-bold text-[var(--ink)]">{title}</h2>}
      {children}
    </section>
  );
}

/** 로그인 안 됨 / 연결 안 됨 / 표 없음 안내 */
export function GateNotice({ reason, redirect }: { reason: "not_configured" | "signed_out" | "table_missing"; redirect: string }) {
  return (
    <TutorPage>
      <TutorHeader eyebrow="AI 튜터" title="자룡이 산수 교실" />
      <Panel>
        {reason === "not_configured" && <p className="text-sm text-[var(--ink-soft)]">로그인 기능이 아직 연결되지 않았어요 (.env.local 확인).</p>}
        {reason === "signed_out" && (
          <>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)]">AI 튜터는 부모님이 로그인한 뒤에 아이 프로필을 만들어 시작해요. 아이의 기록과 보고서는 로그인한 부모님만 볼 수 있어요.</p>
            <Link href={`/login?redirect=${encodeURIComponent(redirect)}`} className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
              부모님 로그인
            </Link>
          </>
        )}
        {reason === "table_missing" && (
          <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
            아이 프로필 표가 아직 없어요. Supabase SQL Editor에서 <code>supabase/tutor/</code> 폴더의 SQL을 번호 순서대로 실행해 주세요.
          </p>
        )}
      </Panel>
    </TutorPage>
  );
}
