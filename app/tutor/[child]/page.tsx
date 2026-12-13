import Link from "next/link";
import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorPage } from "@/components/tutor/TutorChrome";
import { Jaryong } from "@/components/hanja/Jaryong";
import { josa } from "@/lib/tutor/diagnosis";
import { getChild, getParent } from "@/lib/tutor/server";
import { diagnosisState, postState } from "@/lib/tutor/diagnosis-store";
import { loadMastery, todayView } from "@/lib/tutor/lesson-store";
import { buildProgressMap } from "@/lib/tutor/progress-map";
import { StarMap } from "@/components/tutor/StarMap";
import { TodayCard, todayLine } from "@/components/tutor/TodayCard";

/** 자룡이 홈: 진단 놀이, 진단을 마친 뒤에는 서버가 고른 오늘의 수업 (lib/tutor/progression.ts). */
export default async function ChildHomePage({ params }: { params: Promise<{ child: string }> }) {
  const { child: childId } = await params;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={`/tutor/${childId}`} />;

  const child = await getChild(gate, childId);
  if (!child) notFound();
  const state = await diagnosisState(gate, child.id);
  const done = state.phase === "finished";
  const today = done ? await todayView(gate, child) : null;
  const stages = done ? buildProgressMap((await loadMastery(gate, child.id)).map, child.max_stage) : null;
  // 부모가 연 '다시 재 보기'(사후 진단)
  const post = done ? await postState(gate, child.id) : null;
  const postOpen = post?.phase === "ready" && (post.open !== null || post.requested);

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
        <p className="max-w-[40ch] break-keep text-[17px] leading-relaxed text-[var(--ink-soft)]">
          {done
            ? today?.ok
              ? todayLine(today)
              : "첫 숫자 놀이를 끝까지 해 줘서 고마워! 다음에는 같이 수업해 보자."
            : state.phase === "in_progress"
              ? "하던 숫자 놀이가 있어. 이어서 해 볼까?"
              : "우리 먼저 재미있는 숫자 놀이를 해 볼까? 틀려도 괜찮아. 네가 어떻게 생각하는지 궁금해!"}
        </p>
        {!done && (
          <Link href={`/tutor/${child.id}/diagnosis`} className="rounded-2xl bg-[var(--prime)] px-8 py-4 font-display text-xl font-bold text-[var(--surface)] shadow-[var(--shadow)]">
            {state.phase === "in_progress" ? "숫자 놀이 이어 하기" : "숫자 놀이 시작"}
          </Link>
        )}
      </div>

      {postOpen && (
        <Panel title="숫자 놀이 다시 하기">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="break-keep text-[16px] text-[var(--ink-soft)]">처음 만났을 때 했던 숫자 놀이를 다시 해 볼까? 그동안 얼마나 자랐는지 자룡이가 궁금해!</p>
            <Link href={`/tutor/${child.id}/post`} className="rounded-2xl bg-[var(--prime)] px-8 py-4 font-display text-xl font-bold text-[var(--surface)] shadow-[var(--shadow)]">
              {post?.phase === "ready" && post.open ? "숫자 놀이 이어 하기" : "숫자 놀이 다시 하기"}
            </Link>
          </div>
        </Panel>
      )}

      {today ? (
        <TodayCard view={today} childId={child.id} />
      ) : (
        <Panel title="오늘의 수업">
          <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">
            첫 숫자 놀이(진단)를 마치면 여기에 오늘의 수업이 나타나요. 하루 수업 시간은 {child.daily_minutes}분이에요.
          </p>
        </Panel>
      )}

      {stages && <StarMap stages={stages} />}

      <p className="text-center text-sm text-[var(--ink-faint)]">
        <Link href="/tutor/parent" className="text-[var(--composite)] hover:underline">
          부모님 화면
        </Link>
      </p>
    </TutorPage>
  );
}
