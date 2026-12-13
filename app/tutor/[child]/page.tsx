import Link from "next/link";
import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorPage } from "@/components/tutor/TutorChrome";
import { Jaryong } from "@/components/hanja/Jaryong";
import { josa } from "@/lib/tutor/diagnosis";
import { getChild, getParent } from "@/lib/tutor/server";

/** 자룡이 홈. 진단 놀이와 수업은 다음 개발 단계에서 붙는다. */
export default async function ChildHomePage({ params }: { params: Promise<{ child: string }> }) {
  const { child: childId } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/${childId}`} />;

  const child = await getChild(gate, childId);
  if (!child) notFound();

  return (
    <TutorPage>
      <div className="font-mono-num text-[12.5px] font-semibold tracking-[0.14em] text-[var(--composite)]">
        <Link href="/tutor" className="hover:underline">
          ← 아이 고르기
        </Link>
      </div>

      <div className="flex flex-col items-center gap-5 text-center">
        <Jaryong mood="happy" size={170} />
        <h1 className="font-display text-[clamp(28px,5vw,40px)] font-bold leading-tight text-[var(--ink)]">
          안녕, {josa(child.nickname, "아", "야")}! 나는 자룡이야.
        </h1>
        <p className="max-w-[40ch] text-[17px] leading-relaxed text-[var(--ink-soft)]">우리 먼저 재미있는 숫자 놀이를 해 볼까? 틀려도 괜찮아. 네가 어떻게 생각하는지 궁금해!</p>
        <button
          type="button"
          disabled
          className="rounded-2xl bg-[var(--prime)] px-8 py-4 font-display text-xl font-bold text-[var(--surface)] opacity-50"
        >
          숫자 놀이 시작 (준비 중)
        </button>
      </div>

      <Panel title="오늘의 수업">
        <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
          첫 숫자 놀이(진단)를 마치면 여기에 오늘의 수업과 단원 지도가 나타나요. 하루 수업 시간은 {child.daily_minutes}분이에요.
        </p>
      </Panel>

      <p className="text-center text-sm text-[var(--ink-faint)]">
        <Link href="/tutor/parent" className="text-[var(--composite)] hover:underline">
          부모님 화면
        </Link>
      </p>
    </TutorPage>
  );
}
