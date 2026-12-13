/**
 * 사후 진단 규칙 (8-3). DB를 모르는 순수 함수만 둔다.
 * 설계 원본: plan/ai-tutor-concept.md 7-6장. 결정(2026-12-13): 단계를 다 끝내면 부모 화면에 안내하고, 부모는 언제든 버튼으로 시작할 수 있다.
 *
 * - 같은 설계도, 다른 숫자: 처음 진단과 같은 적응형 엔진(3문항 묶음 경로)에 새 씨앗을 쓴다.
 * - 처음 진단의 경계 단계에서 시작한다 (그 단계의 첫 묶음).
 * - 사후 진단은 재는 것이다: 학습목표 상태(진도)는 바꾸지 않는다. 전후 비교와 결과보고서에만 쓴다.
 */

import { OBJECTIVES, STAGES, type StageId } from "./curriculum";
import { firstModuleOf, type ModuleId } from "./diagnosis";
import { isDone, type MasteryMap } from "./progression";

/** 사후 진단의 첫 묶음: 처음 진단의 경계 단계 (없으면 1단계) */
export function postFirstModule(startStage: number | null): ModuleId {
  return firstModuleOf(startStage ?? 1);
}

export type StageDone = { stage: StageId; title: string; doneAt: string | null };

/** 학습목표를 모두 끝냈고, 그중 하나 이상을 이 앱 수업으로 배운 단계 (부모가 허용한 단계까지) */
export function finishedStages(mastery: MasteryMap, taught: Set<string>, maxStage: number): StageDone[] {
  return STAGES.filter((s) => s.id <= maxStage)
    .filter((s) => {
      const ids = OBJECTIVES.filter((o) => o.stage === s.id).map((o) => o.id);
      return ids.length > 0 && ids.every((id) => isDone(mastery.get(id)!)) && ids.some((id) => taught.has(id));
    })
    .map((s) => {
      const times = OBJECTIVES.filter((o) => o.stage === s.id)
        .map((o) => mastery.get(o.id)!.lastPracticedAt)
        .filter((t): t is string => Boolean(t))
        .sort();
      return { stage: s.id, title: s.title, doneAt: times[times.length - 1] ?? null };
    });
}

/**
 * 부모 화면에 사후 진단을 권할지: 끝낸 단계가 있고, 그 단계를 끝낸 뒤에 한 사후 진단이 없을 때.
 * '끝낸 때'는 그 단계 목표들의 마지막 수업·확인 시각으로 본다.
 */
export function postSuggestion(stages: StageDone[], lastPostFinishedAt: string | null): StageDone | null {
  const latest = [...stages].sort((a, b) => (a.doneAt ?? "").localeCompare(b.doneAt ?? "")).pop();
  if (!latest) return null;
  if (lastPostFinishedAt && (!latest.doneAt || lastPostFinishedAt >= latest.doneAt)) return null;
  return latest;
}

/** 부모가 사후 진단을 요청했는데 아직 시작하지 않았는지 */
export function postRequested(requestedAt: string | null, lastPostStartedAt: string | null): boolean {
  if (!requestedAt) return false;
  return !lastPostStartedAt || requestedAt > lastPostStartedAt;
}
