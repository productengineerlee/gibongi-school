import { Suspense } from "react";
import { notFound } from "next/navigation";
import { GateNotice, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { UnitResultView } from "@/components/tutor/ResultViews";
import { SummaryBox } from "@/components/tutor/WeekReportView";
import { unitFacts, unitTemplate, type UnitComparison } from "@/lib/tutor/compare";
import { resultSummary } from "@/lib/tutor/result-ai";
import { loadUnitResult } from "@/lib/tutor/result-store";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";
import { isTestableUnit, unitTitle, type UnitKey } from "@/lib/tutor/unit-test";

/** 단원 결과보고서 (부모 전용): 처음 진단 → 수업 → 단원 평가 */
export default async function UnitResultPage({ params }: { params: Promise<{ child: string; unit: string }> }) {
  const { child: childId, unit } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/parent/result/unit/${childId}/${unit}`} />;
  if (!isUuid(childId) || !/^\d-\d$/.test(unit) || !isTestableUnit(unit as UnitKey)) notFound();
  const child = await getChild(gate, childId);
  if (!child) notFound();
  const uc = await loadUnitResult(gate, child, unit as UnitKey);
  if (!uc) notFound();

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="단원 결과보고서"
        back={{ href: "/tutor/parent", label: "부모님 화면" }}
        title={`${child.nickname} · ${unitTitle(unit as UnitKey)}`}
        lede={`${uc.stageTitle} ‘${uc.title}’ 단원을 처음 진단, 수업, 단원 평가로 이어 본 결과예요. 판단은 모두 서버 규칙으로 했어요.`}
      />
      <Suspense fallback={<SummaryBox title="단원 요약" text={unitTemplate(uc)} by="code" pending />}>
        <Summary childId={child.id} uc={uc} />
      </Suspense>
      <UnitResultView uc={uc} />
    </TutorPage>
  );
}

/** 처음 열 때 한 번 AI 요약을 만들어 저장 (다시 보는 평가가 끝나면 새로) */
async function Summary({ childId, uc }: { childId: string; uc: UnitComparison }) {
  const gate = await getParent();
  if (!gate.ok) return null;
  const ref = `${uc.unit}@${uc.tests[uc.tests.length - 1]?.finishedAt ?? ""}`;
  const s = await resultSummary(gate, childId, "unit", ref, unitFacts(uc), unitTemplate(uc));
  return <SummaryBox title="단원 요약" text={s.text} by={s.by} codeNote="아래 기록의 숫자로 만든 요약이에요." />;
}
