import { notFound } from "next/navigation";
import { GateNotice, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { ReportView } from "@/components/tutor/ReportView";
import { getAssessment, getRows } from "@/lib/tutor/diagnosis-store";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";

/** 진단보고서 (부모 전용) */
export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/parent/report/${id}`} />;
  if (!isUuid(id)) notFound();

  const a = await getAssessment(gate, id);
  if (!a || a.status !== "finished" || !a.result) notFound();
  const child = await getChild(gate, a.child_id);
  if (!child) notFound();
  const rows = await getRows(gate, a.id);
  const date = new Date(a.finished_at ?? a.started_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="진단보고서"
        back={{ href: "/tutor/parent", label: "부모님 화면" }}
        title={`${child.nickname}의 진단보고서`}
        lede={`${date} · 숫자 놀이 ${rows.filter((r) => r.answered_at).length}문제. 점수가 아니라, 어디서부터 가르치면 좋을지 찾은 결과예요.`}
      />
      <ReportView result={a.result} rows={rows} />
    </TutorPage>
  );
}
