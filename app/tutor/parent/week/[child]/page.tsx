import { Suspense } from "react";
import { notFound } from "next/navigation";
import { GateNotice, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { SummaryBox, WeekNav, WeekReportView } from "@/components/tutor/WeekReportView";
import { weekSummary } from "@/lib/tutor/report-ai";
import { kstDay } from "@/lib/tutor/lesson-store";
import { loadWeekReport } from "@/lib/tutor/report-store";
import { mondayOf, templateSummary, type WeekReport } from "@/lib/tutor/reports";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";

/** 주간 보고서 (부모 전용). ?w=YYYY-MM-DD 가 든 주(월~일, 서울 날짜). 없으면 이번 주 */
export default async function WeekPage({ params, searchParams }: { params: Promise<{ child: string }>; searchParams: Promise<{ w?: string }> }) {
  const { child: childId } = await params;
  const { w } = await searchParams;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/parent/week/${childId}`} />;
  if (!isUuid(childId)) notFound();
  const child = await getChild(gate, childId);
  if (!child) notFound();

  const thisMonday = mondayOf(kstDay());
  const day = typeof w === "string" && w <= thisMonday ? w : thisMonday;
  // 잘못된 날짜면 이번 주로
  const report = (await loadWeekReport(gate, child, day)) ?? (await loadWeekReport(gate, child, thisMonday));
  if (!report) notFound();

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="주간 보고서"
        back={{ href: "/tutor/parent", label: "부모님 화면" }}
        title={`${child.nickname}의 주간 보고서`}
        lede="한 주 동안 어떻게 생각하고 배웠는지예요. 숫자와 진도 판단은 모두 서버 규칙으로 계산했어요."
      />
      <WeekNav base={`/tutor/parent/week/${child.id}`} report={report} thisMonday={thisMonday} />
      {!report.empty && (
        <Suspense fallback={<SummaryBox text={templateSummary(report) ?? ""} by="code" pending />}>
          <Summary childId={child.id} report={report} />
        </Suspense>
      )}
      <WeekReportView report={report} />
    </TutorPage>
  );
}

/** 끝난 주는 AI 요약(처음 열 때 한 번 만들어 저장), 이번 주는 숫자로 만든 요약 */
async function Summary({ childId, report }: { childId: string; report: WeekReport }) {
  const gate = await getParent();
  if (!gate.ok) return null;
  const s = await weekSummary(gate, childId, report);
  return s ? <SummaryBox text={s.text} by={s.by} /> : null;
}
