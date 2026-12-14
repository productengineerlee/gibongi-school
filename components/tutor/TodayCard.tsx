import Link from "next/link";
import { objectiveById } from "@/lib/tutor/curriculum";
import type { TodayView } from "@/lib/tutor/lesson-store";
import { LESSON_KIND_LABEL } from "@/lib/tutor/progression";
import { isScriptObjective } from "@/lib/tutor/script";
import { TIME_UP } from "@/lib/tutor/feelings";
import { Panel } from "./TutorChrome";

const BIG_BUTTON = "rounded-2xl bg-[var(--prime)] px-8 py-4 font-display text-xl font-bold text-[var(--surface)] shadow-[var(--shadow)]";

/** 아이에게 하는 말 (자룡이 말풍선 아래 큰 글씨) */
export function todayLine(view: Extract<TodayView, { ok: true }>): string {
  const { plan, script, minutesLeft } = view;
  if (minutesLeft <= 0) return TIME_UP;
  if (view.unitTest) return `‘${view.unitTest.title}’ 다 배웠구나! 오늘은 단원 놀이로 별 도장을 받아 볼까?`;
  if (plan.kind === "lesson" && script) return `오늘은 '${script.title}' 해 볼까?`;
  if (plan.kind === "lesson") return view.practiceItems > 0 ? "자룡이가 다음 수업을 준비하고 있어! 그동안 배운 걸로 놀이하자." : "자룡이가 다음 수업을 준비하고 있어! 조금만 기다려 줘.";
  if (view.practiceItems > 0) return "와, 정말 많이 배웠구나! 오늘은 배운 걸로 재미있는 놀이를 하자.";
  if (view.challenge) return "와, 정말 많이 배웠구나! 오늘은 어려운 도전 문제에 도전해 볼까?";
  return "오늘 놀이는 다 했어! 내일 또 만나!";
}

/** 자룡이 홈의 오늘의 수업. 버튼 아래 작은 글은 부모용 설명 (진도 결정과 이유). */
export function TodayCard({ view, childId }: { view: TodayView; childId: string }) {
  if (!view.ok) {
    return (
      <Panel title="오늘의 수업">
        <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">
          수업 표가 아직 없어요. Supabase SQL Editor에서 <code>supabase/tutor/04_stage6_lessons.sql</code>을 실행해 주세요 (6단계 표).
        </p>
      </Panel>
    );
  }
  const { plan, script, minutesLeft, practiceItems } = view;
  if (plan.kind === "needs_diagnosis") return null;
  const hasLesson = plan.kind === "lesson" && Boolean(script);

  const timeUp = minutesLeft <= 0;
  const o = plan.kind === "lesson" ? objectiveById(plan.objectiveId) : null;
  const extra = [plan.reviews.length ? `복습 목표 ${plan.reviews.length}개` : "", plan.verify.length ? `빠른 확인 목표 ${plan.verify.length}개(${plan.verify.join(", ")})` : ""]
    .filter(Boolean)
    .join(", ");

  return (
    <Panel title="오늘의 수업">
      <div className="flex flex-col items-center gap-3 text-center">
        {timeUp ? (
          <button type="button" disabled className={`${BIG_BUTTON} opacity-50`}>
            내일 또 만나!
          </button>
        ) : view.unitTest ? (
          <Link href={`/tutor/${childId}/unit-test`} className={BIG_BUTTON}>
            단원 놀이
          </Link>
        ) : hasLesson ? (
          <Link href={`/tutor/${childId}/lesson`} className={BIG_BUTTON}>
            수업 시작
          </Link>
        ) : practiceItems > 0 ? (
          <Link href={`/tutor/${childId}/lesson`} className={BIG_BUTTON}>
            복습 놀이
          </Link>
        ) : !hasLesson && view.challenge ? (
          <Link href={`/tutor/${childId}/lesson`} className={BIG_BUTTON}>
            도전 놀이 🏔️
          </Link>
        ) : (
          <button type="button" disabled className={`${BIG_BUTTON} opacity-50`}>
            오늘 놀이 끝!
          </button>
        )}
        <p className="text-sm text-[var(--ink-soft)]">{timeUp ? "오늘 수업 시간을 다 썼어요." : `오늘 남은 시간 ${minutesLeft}분`}</p>
      </div>

      <div className="flex flex-col gap-1.5 border-t border-[var(--border)] pt-4 text-sm leading-relaxed text-[var(--ink-soft)]">
        <span className="font-semibold text-[var(--ink)]">부모님께</span>
        {view.unitTest && (
          <span className="break-keep">
            <span className="font-semibold text-[var(--ink)]">단원 평가{view.unitTest.retest ? " (놓친 목표 다시 보기)" : ""}</span> · {view.unitTest.reason} 목표 {view.unitTest.objectives.length}개
            {view.unitTest.retest ? `(${view.unitTest.objectives.join(", ")})` : ""}, 맞고 틀림은 끝에서만 보여 줘요. 놓친 목표는 다음 수업에서 다시 배워요. 평가 뒤에 아래 수업을 이어서 해요.
          </span>
        )}
        {plan.kind === "lesson" && o && (
          <>
            <span className="break-keep">
              <span className="font-mono-num text-xs text-[var(--ink-faint)]">{o.id}</span> {o.calc} · {LESSON_KIND_LABEL[plan.lessonKind]}
            </span>
            <span className="break-keep">{plan.reason}</span>
            {plan.skipped.length > 0 && <span className="break-keep">건너뛴 목표: {plan.skipped.map((d) => d.objectiveId).join(", ")} (진단이나 확인 문제에서 계산·설명 모두 확인됨)</span>}
            {!script && (
              <span className="break-keep text-[var(--redpen)]">
                {isScriptObjective(o.id) ? (
                  <>
                    이 차시의 승인된 대본이 아직 없어요.{" "}
                    <Link href={`/tutor/parent/scripts/${o.id}`} className="font-semibold underline">
                      대본 만들기·승인
                    </Link>
                  </>
                ) : (
                  "이 단원은 아직 대본 차시 목록에 없어요 (lib/tutor/script.ts의 SCRIPT_UNITS)."
                )}
              </span>
            )}
          </>
        )}
        {plan.kind !== "lesson" && <span className="break-keep">{plan.reason}</span>}
        {extra && (
          <span className="break-keep">
            {hasLesson ? "수업 시작에" : "복습 놀이에서"} {extra}를 문제로 확인해요.
          </span>
        )}
        {!hasLesson && practiceItems === 0 && view.challenge && (
          <span className="break-keep">
            <span className="font-semibold text-[var(--ink)]">도전 놀이</span> · 이미 할 수 있는 목표({view.challenge.objectiveIds.join(", ")})로 도전 문제 4개를 풀어요. 맞히면 도전 도장을 받고, 진도에는 반영하지 않아요. 하루 한 번이에요.
          </span>
        )}
        {!hasLesson && practiceItems === 0 && !view.challenge && <span className="break-keep">지금은 복습하거나 확인할 목표가 없어요.</span>}
        <Link href="/tutor/parent" className="w-fit text-[var(--composite)] hover:underline">
          설정 바꾸기 →
        </Link>
      </div>
    </Panel>
  );
}
