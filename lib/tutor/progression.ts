/**
 * AI 튜터 진도 엔진 (서버 규칙, AI 없음).
 * 설계 원본: plan/ai-tutor-concept.md 07장(맞춤 진도)·03장(그릇을 채우는 원칙), plan/ai-tutor-curriculum.md 03장·07장·8-5.
 *
 * 하는 일: 학습목표별 상태(진단 → 수업이 이어받음)를 보고 오늘 무엇을 배울지, 왜 그런지 정한다.
 * - 출발 목표부터 배우는 순서대로 보며, 다 된 목표는 건너뛰고 처음 남은 목표를 고른다.
 * - 계산은 되는데 생각이 확인되지 않았으면 빠른 확인 차시, 그 밖에는 정상 수업.
 * - 같은 목표를 두 번 완료하지 못하면 선수 목표로 되돌아간다.
 * - 출발 목표보다 앞선 목표 중 추정·미확인인 것은 수업 시작(또는 복습 놀이)의 빠른 확인 문제로 검증한다 (차시를 따로 열지 않음).
 *   출발점에 가까운 목표부터 확인한다: 가까운 목표의 계산이 확인되면 그 선수 목표들의 계산도 확인된 것으로 본다 (lib/tutor/quiz.ts).
 * - 선행 허용 상한(max_stage)을 넘는 단계는 열지 않는다.
 *
 * 이 파일은 순수 함수만 둔다 (DB는 lib/tutor/lesson-store.ts). 화면과 서버가 함께 쓸 수 있다.
 */

import { objectiveById, OBJECTIVES, orderOf, STAGES, type StageId } from "./curriculum";
import type { DiagnosisResult } from "./assessment";
import { josa, type Level, type ObjectiveStatus, type Status } from "./diagnosis";

// ───────────────────────── 상태 ─────────────────────────

export type Mastery = ObjectiveStatus & {
  objectiveId: string;
  /** 이 목표 수업을 완료하지 못하고 끝낸 횟수 (완료하면 0) */
  failedLessons: number;
  lastPracticedAt: string | null;
  reviewDueAt: string | null;
};

export type MasteryMap = Map<string, Mastery>;

const UNKNOWN: Status = { level: "not_yet", evidence: "unknown" };

export function emptyMastery(objectiveId: string): Mastery {
  return { objectiveId, calc: UNKNOWN, think: UNKNOWN, misconceptions: [], failedLessons: 0, lastPracticedAt: null, reviewDueAt: null };
}

/** 빠진 목표는 '미확인'으로 채운 전체 지도 */
export function fullMap(rows: Mastery[]): MasteryMap {
  const m: MasteryMap = new Map(OBJECTIVES.map((o) => [o.id, emptyMastery(o.id)]));
  for (const r of rows) if (m.has(r.objectiveId)) m.set(r.objectiveId, r);
  return m;
}

const isCan = (s: Status) => s.level === "can";
const confirmedCan = (s: Status) => s.level === "can" && s.evidence === "confirmed";
/** 직접 확인했는데 아직 '할 수 있어요'가 아님 = 확인된 구멍 */
const confirmedGap = (s: Status) => s.evidence === "confirmed" && s.level !== "can";

/** 계산·생각 모두 직접 확인된 '할 수 있어요' */
export function isDone(m: Mastery): boolean {
  return confirmedCan(m.calc) && confirmedCan(m.think);
}

/**
 * 진단 결과를 지금 상태에 합친다.
 * - 처음(지금 상태 없음): 진단 결과 그대로.
 * - 다시 한 진단: 진단에서 직접 확인한 것은 진단 값으로 바꾸고, 추정은 지금 미확인인 곳만 채운다.
 *   수업 기록(실패 횟수·복습 날짜)은 그대로 둔다. 오개념은 합친다.
 */
export function mergeDiagnosis(current: MasteryMap, result: DiagnosisResult): MasteryMap {
  const out: MasteryMap = new Map();
  for (const o of OBJECTIVES) {
    const cur = current.get(o.id) ?? emptyMastery(o.id);
    const d = result.statuses[o.id];
    if (!d) {
      out.set(o.id, cur);
      continue;
    }
    const pick = (now: Status, diag: Status): Status => {
      if (diag.evidence === "confirmed") return diag;
      if (diag.evidence === "inferred" && now.evidence === "unknown") return diag;
      return now;
    };
    out.set(o.id, {
      ...cur,
      calc: pick(cur.calc, d.calc),
      think: pick(cur.think, d.think),
      misconceptions: [...new Set([...cur.misconceptions, ...d.misconceptions])],
    });
  }
  return out;
}

// ───────────────────────── 오늘의 계획 ─────────────────────────

export type LessonKind = "normal" | "quick_check" | "relearn";

export type DecisionKind = "start" | "skip" | "normal" | "quick_check" | "relearn" | "back" | "verify" | "review" | "no_script" | "limit" | "all_done" | "unit_test" | "challenge";

export type Decision = { decision: DecisionKind; objectiveId: string | null; reason: string };

export type TodayPlan =
  | { kind: "needs_diagnosis" }
  | {
      kind: "lesson";
      objectiveId: string;
      lessonKind: LessonKind;
      /** 부모용 이유 한 줄 */
      reason: string;
      /** 되돌아가기면 원래 배우던 목표 */
      backFrom: string | null;
      /** 빠른 확인으로 검증할 목표 (출발점에 가까운 것부터, 최대 VERIFY_PER_LESSON개) */
      verify: string[];
      /** 복습 날짜가 된 목표 (최대 REVIEW_PER_LESSON개) */
      reviews: string[];
      /** 건너뛴 목표와 이유 (출발 목표 ~ 오늘 목표 사이) */
      skipped: Decision[];
    }
  | {
      /** 선행 허용 상한까지 다 했거나, 커리큘럼 끝까지 다 함 */
      kind: "limit" | "all_done";
      reason: string;
      verify: string[];
      reviews: string[];
    };

export const VERIFY_PER_LESSON = 3;
export const REVIEW_PER_LESSON = 2;
/** 같은 목표를 이만큼 완료하지 못하면 선수 목표로 되돌아간다 */
export const BACK_AFTER_FAILS = 2;
/** 완료 뒤 복습까지 날짜 */
export const REVIEW_AFTER_DAYS = 3;

export type PlanInput = {
  /** 마지막으로 끝난 진단 결과. 없으면 진단부터 */
  diagnosis: DiagnosisResult | null;
  mastery: MasteryMap;
  /** 선행 허용 상한 단계 (tutor_children.max_stage) */
  maxStage: number;
  now?: Date;
  /** 빠른 확인 문제를 낼 수 있는 목표 (문제 틀이 있는 목표). 없으면 모두 */
  verifiable?: Set<string>;
};

const stageTitle = (s: StageId) => STAGES.find((x) => x.id === s)?.title ?? `${s}단계`;

function lessonKindOf(m: Mastery): { kind: LessonKind; reason: string } {
  if (m.failedLessons > 0) return { kind: "relearn", reason: `지난 수업에서 완료 기준을 아직 넘지 못해 다시 배워요 (${m.failedLessons}번째).` };
  if (isCan(m.calc) && !confirmedCan(m.think)) {
    return {
      kind: "quick_check",
      reason:
        m.calc.evidence === "confirmed"
          ? "계산은 진단에서 확인됐지만 이유·방법 설명은 아직이라, 짧게 확인하고 생각 말하기 중심으로 해요."
          : "앞선 결과로 계산은 할 수 있다고 보고, 짧게 확인한 뒤 생각 말하기 중심으로 해요.",
    };
  }
  if (m.calc.level === "practicing") return { kind: "normal", reason: "계산을 연습하는 중이라 정상 수업으로 배워요." };
  if (m.calc.evidence === "confirmed") return { kind: "normal", reason: "진단이나 확인 문제에서 아직 어려워해서 정상 수업으로 배워요." };
  return { kind: "normal", reason: "아직 확인하지 않은 목표라 정상 수업으로 배워요." };
}

const SKIP_REASON = "계산과 설명 모두 '할 수 있어요'가 확인돼 건너뛰었어요.";

/**
 * 되돌아갈 선수 목표: 가까운 선수부터(바로 앞 선수 → 그 선수 …) 보며, 계산이 확인된 '할 수 있어요'가 아닌 것.
 * 같은 거리에서는 배우는 순서가 앞인 것. 계산이 모두 확인됐으면 같은 방식으로 생각을 본다.
 */
function backTarget(id: string, mastery: MasteryMap): string | null {
  const levels: string[][] = [];
  const seen = new Set<string>();
  let frontier = [id];
  while (frontier.length) {
    const next = [...new Set(frontier.flatMap((x) => objectiveById(x).prereqs))].filter((p) => !seen.has(p));
    next.forEach((p) => seen.add(p));
    if (next.length) levels.push(next.sort((a, b) => orderOf(a) - orderOf(b)));
    frontier = next;
  }
  for (const test of [(p: string) => !confirmedCan(mastery.get(p)!.calc), (p: string) => !confirmedCan(mastery.get(p)!.think)]) {
    for (const level of levels) {
      const hit = level.find(test);
      if (hit) return hit;
    }
  }
  return null;
}

/**
 * 이 목표를 수업해야 하는가.
 * - 출발 목표부터는: 다 된 것이 아니면 수업.
 * - 출발 목표보다 앞은: 직접 확인된 구멍(계산이나 생각)이 있을 때만 수업. 추정·미확인뿐이면 빠른 확인 문제로 검증한다.
 */
function needsLesson(m: Mastery, atOrAfterStart: boolean): boolean {
  if (isDone(m)) return false;
  if (atOrAfterStart) return true;
  return confirmedGap(m.calc) || confirmedGap(m.think) || m.failedLessons > 0;
}

/**
 * 빠른 확인 대상: 출발 목표보다 앞인데 계산이나 생각이 직접 확인되지 않은 목표.
 * 출발점에 가까운 것(배우는 순서가 뒤인 것)부터: 가까운 목표가 확인되면 선수 목표들의 계산도 함께 확인되기 때문이다.
 */
export function verifyQueue(mastery: MasteryMap, startIndex: number, maxStage: number, verifiable?: Set<string>): string[] {
  return OBJECTIVES.filter((o, i) => {
    if (i >= startIndex || o.stage > maxStage) return false;
    if (verifiable && !verifiable.has(o.id)) return false;
    const m = mastery.get(o.id)!;
    if (needsLesson(m, false)) return false;
    return m.calc.evidence !== "confirmed" || m.think.evidence !== "confirmed";
  })
    .map((o) => o.id)
    .reverse();
}

export function dueReviews(mastery: MasteryMap, now: Date): string[] {
  return [...mastery.values()]
    .filter((m) => m.reviewDueAt && new Date(m.reviewDueAt) <= now)
    .sort((a, b) => new Date(a.reviewDueAt!).getTime() - new Date(b.reviewDueAt!).getTime())
    .map((m) => m.objectiveId);
}

/**
 * 진단의 출발 목표 순서. 경계를 못 찾았으면(진단한 가장 높은 단계까지 모두 통과) 그 다음 단계의 첫 목표.
 * 예전 진단(1학년 2학기까지만 재던 때)에서 모두 통과한 아이는 2학년 첫 목표부터 이어 간다. 더 없으면 커리큘럼 끝.
 */
export function startIndexOf(diagnosis: DiagnosisResult): number {
  const sp = diagnosis.startPoint;
  if (sp.startObjective) return orderOf(sp.startObjective);
  const next = OBJECTIVES.findIndex((o) => o.stage > sp.boundaryStage);
  return next === -1 ? OBJECTIVES.length : next;
}

export function planToday({ diagnosis, mastery, maxStage, now = new Date(), verifiable }: PlanInput): TodayPlan {
  if (!diagnosis) return { kind: "needs_diagnosis" };

  const startIndex = startIndexOf(diagnosis);
  const verify = verifyQueue(mastery, startIndex, maxStage, verifiable).slice(0, VERIFY_PER_LESSON);
  const reviews = dueReviews(mastery, now).slice(0, REVIEW_PER_LESSON);

  // 배우는 순서대로 처음 수업이 필요한 목표. 출발 목표 앞이라도 확인된 구멍이면 먼저 채운다.
  const skipped: Decision[] = [];
  let target: string | null = null;
  for (let i = 0; i < OBJECTIVES.length; i++) {
    const o = OBJECTIVES[i];
    const m = mastery.get(o.id)!;
    if (needsLesson(m, i >= startIndex)) {
      target = o.id;
      break;
    }
    if (i >= startIndex && isDone(m)) skipped.push({ decision: "skip", objectiveId: o.id, reason: SKIP_REASON });
  }

  if (!target) {
    return {
      kind: "all_done",
      reason: "지금 있는 커리큘럼(2학년 2학기까지)의 목표를 모두 확인했어요. 다음은 도전 문제로 생각을 넓혀요.",
      verify,
      reviews,
    };
  }

  // 같은 목표를 여러 번 완료하지 못했으면 선수 목표로 되돌아간다
  let backFrom: string | null = null;
  const first = mastery.get(target)!;
  if (first.failedLessons >= BACK_AFTER_FAILS) {
    const back = backTarget(target, mastery);
    if (back) {
      backFrom = target;
      target = back;
    }
  }

  // 오늘 수업하는 목표는 빠른 확인 문제로 따로 내지 않는다
  const verifyToday = verify.filter((id) => id !== target);
  const o = objectiveById(target);
  if (o.stage > maxStage) {
    return {
      kind: "limit",
      reason: `부모님이 정한 선행 상한(${stageTitle(maxStage as StageId)})까지 모두 배웠어요. 다음은 ${stageTitle(o.stage)}의 ${o.id}이에요. 상한을 올리거나, 그 전까지는 복습과 도전 문제를 해요.`,
      verify,
      reviews,
    };
  }

  const m = mastery.get(target)!;
  const { kind, reason } = lessonKindOf(m);
  return {
    kind: "lesson",
    objectiveId: target,
    lessonKind: kind,
    reason: backFrom
      ? `${josa(backFrom, "을", "를")} ${BACK_AFTER_FAILS}번 완료하지 못해, 선수 목표 ${target}부터 되돌아가 다져요.`
      : orderOf(target) < startIndex
        ? `출발점보다 앞선 목표지만 확인된 구멍이 있어 먼저 채워요. ${reason}`
        : reason,
    backFrom,
    verify: verifyToday,
    reviews,
    skipped,
  };
}

/** 계획을 진도 결정 기록으로 (tutor_decisions). 같은 결정을 거듭 기록하지 않도록 decisionKey로 비교한다. */
export function planDecisions(plan: TodayPlan): Decision[] {
  if (plan.kind === "needs_diagnosis") return [];
  const extra: Decision[] = [
    ...plan.verify.map((id) => ({ decision: "verify" as const, objectiveId: id, reason: "진단에서 직접 확인하지 않은 목표라, 수업 시작이나 복습 놀이에서 1~2문제로 확인해요." })),
    ...plan.reviews.map((id) => ({ decision: "review" as const, objectiveId: id, reason: `완료한 지 ${REVIEW_AFTER_DAYS}일이 지나 복습 문제로 다시 확인해요.` })),
  ];
  if (plan.kind !== "lesson") return [{ decision: plan.kind, objectiveId: null, reason: plan.reason }, ...extra];
  const main: Decision = { decision: plan.backFrom ? "back" : plan.lessonKind, objectiveId: plan.objectiveId, reason: plan.reason };
  return [...plan.skipped, main, ...extra];
}

export function decisionKey(d: Decision): string {
  return `${d.decision}|${d.objectiveId ?? ""}`;
}

// ───────────────────────── 표시용 ─────────────────────────

export const LESSON_KIND_LABEL: Record<LessonKind, string> = {
  normal: "정상 수업",
  quick_check: "빠른 확인",
  relearn: "다시 배우기",
};

export const LEVEL_LABEL: Record<Level, string> = { not_yet: "아직", practicing: "연습 중", can: "할 수 있어요" };
