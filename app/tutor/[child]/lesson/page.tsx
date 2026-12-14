import Link from "next/link";
import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorPage } from "@/components/tutor/TutorChrome";
import { LiveLesson } from "@/components/tutor/LiveLesson";
import { callName } from "@/lib/tutor/children";
import { diagnosisState } from "@/lib/tutor/diagnosis-store";
import { isScriptObjective } from "@/lib/tutor/script";
import { isAdmin } from "@/lib/tutor/script-store";
import { getChild, getParent } from "@/lib/tutor/server";

/**
 * 수업. 차시는 서버(진도 엔진)가 정하고 주소로 고를 수 없다.
 * 관리자만 ?objective=0-1-1 로 진도와 상관없이 승인된 대본을 미리 해 볼 수 있다 (기록은 미리보기로 표시).
 * &v=2 를 붙이면 승인 대신 그 버전(초안도)으로 미리 해 본다.
 */
export default async function LessonPage({ params, searchParams }: { params: Promise<{ child: string }>; searchParams: Promise<{ objective?: string; v?: string }> }) {
  const { child: childId } = await params;
  const { objective, v } = await searchParams;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/${childId}/lesson`} />;
  const child = await getChild(gate, childId);
  if (!child) notFound();

  const preview = objective && isScriptObjective(objective) && (await isAdmin(gate)) ? objective : undefined;
  const version = preview && v && /^\d{1,4}$/.test(v) ? Number(v) : undefined;
  if (!preview) {
    const state = await diagnosisState(gate, child.id);
    if (state.phase !== "finished") {
      return (
        <TutorPage>
          <Panel title="먼저 숫자 놀이를 해요">
            <p className="text-sm text-[var(--ink-soft)]">첫 숫자 놀이(진단)를 마치면 자룡이가 오늘의 수업을 골라 줘요.</p>
            <Link href={`/tutor/${child.id}`} className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
              자룡이 홈으로
            </Link>
          </Panel>
        </TutorPage>
      );
    }
  }

  return <LiveLesson childId={child.id} name={callName(child.nickname)} voiceMode={child.voice_mode} previewObjective={preview} previewVersion={version} />;
}
