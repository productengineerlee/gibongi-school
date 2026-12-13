import Link from "next/link";
import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorPage } from "@/components/tutor/TutorChrome";
import { LivePostDiagnosis } from "@/components/tutor/LivePostDiagnosis";
import { callName } from "@/lib/tutor/children";
import { postState } from "@/lib/tutor/diagnosis-store";
import { getChild, getParent } from "@/lib/tutor/server";

/** 사후 진단(다시 재 보기) 놀이. 부모가 부모 화면에서 열었을 때만 새로 시작한다. */
export default async function PostDiagnosisPage({ params }: { params: Promise<{ child: string }> }) {
  const { child: childId } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/${childId}/post`} />;
  const child = await getChild(gate, childId);
  if (!child) notFound();

  const state = await postState(gate, child.id);
  if (state.phase === "unavailable" || (!state.open && !state.requested)) {
    return (
      <TutorPage>
        <Panel title="지금은 할 놀이가 없어요">
          <p className="break-keep text-sm text-[var(--ink-soft)]">
            {state.phase === "unavailable"
              ? "다시 재 보기 표가 아직 없어요. supabase/tutor/09_stage8-3_post_diagnosis.sql을 실행해 주세요."
              : "부모님이 부모님 화면에서 ‘다시 재 보기’를 열면 할 수 있어요."}
          </p>
          <Link href={`/tutor/${child.id}`} className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
            자룡이 홈으로
          </Link>
        </Panel>
      </TutorPage>
    );
  }
  return <LivePostDiagnosis childId={child.id} name={callName(child.nickname)} voiceMode={child.voice_mode} />;
}
