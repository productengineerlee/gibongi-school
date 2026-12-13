import { notFound } from "next/navigation";
import { GateNotice, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { UnitResultView } from "@/components/tutor/ResultViews";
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
      <UnitResultView uc={uc} />
    </TutorPage>
  );
}
