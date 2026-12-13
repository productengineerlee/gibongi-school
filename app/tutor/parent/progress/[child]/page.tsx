import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { ProgressMap } from "@/components/tutor/ProgressMap";
import { loadMastery } from "@/lib/tutor/lesson-store";
import { buildProgressMap } from "@/lib/tutor/progress-map";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";

/** 진도 지도 (부모 전용): 단계 → 단원 → 학습목표, 계산·생각 각각의 수준과 근거 */
export default async function ProgressPage({ params }: { params: Promise<{ child: string }> }) {
  const { child: childId } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/parent/progress/${childId}`} />;
  if (!isUuid(childId)) notFound();
  const child = await getChild(gate, childId);
  if (!child) notFound();

  const { map } = await loadMastery(gate, child.id);
  const stages = buildProgressMap(map, child.max_stage);
  const allowed = stages.filter((s) => s.allowed);
  const done = allowed.reduce((n, s) => n + s.done, 0);
  const total = allowed.reduce((n, s) => n + s.total, 0);

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="진도 지도"
        back={{ href: "/tutor/parent", label: "부모님 화면" }}
        title={`${child.nickname}의 진도 지도`}
        lede={`허용한 범위(${allowed.map((s) => s.title).join(" · ")})의 학습목표 ${total}개 중 ${done}개를 끝냈어요. 진도는 진단·수업·복습 결과로 서버가 정해요.`}
      />
      <Panel>
        <ProgressMap stages={stages} now={new Date().toISOString()} />
      </Panel>
    </TutorPage>
  );
}
