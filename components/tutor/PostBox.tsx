import type { PostState } from "@/lib/tutor/diagnosis-store";
import type { StageDone } from "@/lib/tutor/post";
import { PostRequestButton } from "./PostRequestButton";

/**
 * 부모 화면의 '다시 재 보기(사후 진단)' 칸. 단계를 다 끝냈으면 권하고, 아니어도 버튼으로 열 수 있다.
 * 결과(전후 비교)는 결과보고서 칸에서 본다.
 */
export function PostBox({ childId, state, suggestion, admin }: { childId: string; state: PostState; suggestion: StageDone | null; admin: boolean }) {
  if (state.phase === "unavailable") {
    return admin ? (
      <p className="break-keep text-xs text-[var(--ink-faint)]">다시 재 보기(사후 진단)를 쓰려면 supabase/tutor/09_stage8-3_post_diagnosis.sql을 실행해 주세요.</p>
    ) : null;
  }
  const waiting = state.open !== null || state.requested;
  if (suggestion && !waiting) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border-2 border-[var(--prime)] p-4">
        <h3 className="text-sm font-semibold text-[var(--ink)]">‘{suggestion.title}’ 단계를 모두 끝냈어요</h3>
        <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">
          처음 진단과 같은 방식(다른 숫자)으로 다시 재 보면, 처음과 지금을 나란히 비교한 결과보고서를 볼 수 있어요. 10문제쯤이고 진도는 바뀌지 않아요.
        </p>
        <PostRequestButton id={childId} />
      </div>
    );
  }
  return (
    <details className="rounded-xl border border-[var(--border)] px-4 py-3" open={waiting}>
      <summary className="cursor-pointer text-sm font-semibold text-[var(--ink-soft)]">
        다시 재 보기 (사후 진단){waiting ? " · 열려 있음" : ""}
      </summary>
      <div className="mt-2 flex flex-col gap-2 text-sm text-[var(--ink-soft)]">
        {state.open ? (
          <p className="break-keep">아이가 숫자 놀이를 다시 하는 중이에요. 아이 홈에서 이어 할 수 있어요.</p>
        ) : state.requested ? (
          <p className="break-keep">아이 홈에 ‘숫자 놀이 다시 하기’가 열려 있어요. 아이가 끝내면 결과보고서가 생겨요.</p>
        ) : (
          <>
            <p className="break-keep">처음 진단과 같은 방식(다른 숫자)으로 지금 수준을 다시 재요. 보통은 한 단계를 다 끝냈을 때 해요. 진도는 바뀌지 않아요.</p>
            <PostRequestButton id={childId} label="지금 다시 재 보기 열기" />
          </>
        )}
      </div>
    </details>
  );
}
