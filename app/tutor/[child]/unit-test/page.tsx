import { notFound } from "next/navigation";
import { GateNotice } from "@/components/tutor/TutorChrome";
import { LiveUnitTest } from "@/components/tutor/LiveUnitTest";
import { callName } from "@/lib/tutor/children";
import { getChild, getParent } from "@/lib/tutor/server";

/** 단원 평가 놀이. 어느 단원을 볼지는 서버(unit-test.ts의 dueUnitTest)가 정하고 주소로 고를 수 없다. */
export default async function UnitTestPage({ params }: { params: Promise<{ child: string }> }) {
  const { child: childId } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/${childId}/unit-test`} />;
  const child = await getChild(gate, childId);
  if (!child) notFound();
  return <LiveUnitTest childId={child.id} name={callName(child.nickname)} voiceMode={child.voice_mode} />;
}
