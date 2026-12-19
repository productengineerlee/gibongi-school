import Link from "next/link";
import { Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 로그인 안 됨 / 연결 안 됨 / 표 없음 안내 (O,X 퀴즈용) */
export function OxGateNotice({ reason, redirect }: { reason: "not_configured" | "signed_out" | "table_missing"; redirect: string }) {
  return (
    <TutorPage>
      <TutorHeader eyebrow="O,X 퀴즈" title="O,X 퀴즈 도전" />
      <Panel>
        {reason === "not_configured" && <p className="text-sm text-[var(--ink-soft)]">로그인 기능이 아직 연결되지 않았어요 (.env.local 확인).</p>}
        {reason === "signed_out" && (
          <>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)]">O,X 퀴즈는 부모님이 로그인한 뒤에 아이를 골라 시작해요. 점수와 아이가 말한 이유는 로그인한 부모님만 볼 수 있어요.</p>
            <Link href={`/login?redirect=${encodeURIComponent(redirect)}`} className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
              부모님 로그인
            </Link>
          </>
        )}
        {reason === "table_missing" && (
          <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
            퀴즈 표가 아직 없어요. Supabase SQL Editor에서 <code>supabase/tutor/13_ox_quiz.sql</code>을 실행해 주세요.
          </p>
        )}
      </Panel>
    </TutorPage>
  );
}
