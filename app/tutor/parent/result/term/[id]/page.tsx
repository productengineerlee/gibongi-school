import { Suspense } from "react";
import { notFound } from "next/navigation";
import { GateNotice, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { TermResultView } from "@/components/tutor/ResultViews";
import { SummaryBox } from "@/components/tutor/WeekReportView";
import { termFacts, termTemplate, type TermComparison } from "@/lib/tutor/compare";
import { resultSummary } from "@/lib/tutor/result-ai";
import { loadTermResult } from "@/lib/tutor/result-store";
import { getParent, isUuid } from "@/lib/tutor/server";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

/** 학기 결과보고서 (부모 전용): 처음 진단과 다시 재 본 숫자 놀이(사후 진단)를 나란히 */
export default async function TermResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/parent/result/term/${id}`} />;
  if (!isUuid(id)) notFound();
  const r = await loadTermResult(gate, id);
  if (!r) notFound();
  const firstDate = fmt(r.first.finished_at ?? r.first.started_at);
  const postDate = fmt(r.post.finished_at ?? r.post.started_at);

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="결과보고서"
        back={{ href: "/tutor/parent", label: "부모님 화면" }}
        title={`${r.child.nickname}의 결과보고서`}
        lede={`처음 진단(${firstDate})과 다시 재 본 숫자 놀이(${postDate})를 나란히 봐요. 같은 방식에 숫자만 다른 문제였어요.`}
      />
      <Suspense fallback={<SummaryBox title="한눈에 보기" text={termTemplate(r.comparison)} by="code" pending />}>
        <Summary childId={r.child.id} postId={r.post.id} cmp={r.comparison} />
      </Suspense>
      <TermResultView cmp={r.comparison} firstDate={firstDate} postDate={postDate} />
    </TutorPage>
  );
}

/** 처음 열 때 한 번 AI 요약을 만들어 저장 */
async function Summary({ childId, postId, cmp }: { childId: string; postId: string; cmp: TermComparison }) {
  const gate = await getParent();
  if (!gate.ok) return null;
  const s = await resultSummary(gate, childId, "term", postId, termFacts(cmp), termTemplate(cmp));
  return <SummaryBox title="한눈에 보기" text={s.text} by={s.by} codeNote="아래 기록의 숫자로 만든 요약이에요." />;
}
