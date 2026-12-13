import Link from "next/link";
import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorPage } from "@/components/tutor/TutorChrome";
import { LiveDiagnosis } from "@/components/tutor/LiveDiagnosis";
import { diagnosisState } from "@/lib/tutor/diagnosis-store";
import { callName } from "@/lib/tutor/children";
import { getChild, getParent } from "@/lib/tutor/server";

/** 적응형 진단 놀이 */
export default async function DiagnosisPage({ params }: { params: Promise<{ child: string }> }) {
  const { child: childId } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/${childId}/diagnosis`} />;
  const child = await getChild(gate, childId);
  if (!child) notFound();

  const state = await diagnosisState(gate, childId);
  if (state.phase === "table_missing") return <GateNotice reason="table_missing" redirect={`/tutor/${childId}/diagnosis`} />;
  if (state.phase === "finished") {
    return (
      <TutorPage>
        <Panel title="숫자 놀이를 이미 했어요">
          <p className="text-sm text-[var(--ink-soft)]">결과는 부모님 화면의 진단보고서에서 볼 수 있어요. 다시 하려면 부모님 화면에서 &lsquo;진단 다시 하기&rsquo;를 눌러 주세요.</p>
          <Link href={`/tutor/${childId}`} className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
            자룡이 홈으로
          </Link>
        </Panel>
      </TutorPage>
    );
  }

  return <LiveDiagnosis childId={child.id} name={callName(child.nickname)} voiceMode={child.voice_mode} />;
}
