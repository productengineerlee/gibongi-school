/**
 * AI 튜터 도전 문제 규칙 (9-3). 빠른 아이에게 같은 단원 안에서 더 깊이 생각하는 문제를 준다.
 * 설계 원본: plan/ai-tutor-concept.md 7-4('빠른 아이는 심화 먼저')·16장 9단계, 부모 결정(2026-12-14).
 *
 * - 주는 때
 *   1) 수업 끝 보너스: 오늘 목표를 빠르게 통과한 날, 그 목표의 도전 문제를 권한다 (안 해도 된다).
 *      빠르게 = 수업 통과 + 다시 내기 없음 + 퀴즈 계산 문제에 힌트 L2 이상 없음 + 강한 정답이 거의 전부.
 *      모두 강한 정답이면 2문제, 하나만 약하면 1문제.
 *   2) 도전 놀이 날: 선행 상한에 닿았거나(limit) 커리큘럼을 다 배운 날(all_done), 확인·복습할 것이 없으면
 *      그날 수업 대신 이미 '할 수 있어요'인 목표의 도전 문제 4개를 낸다 (커리큘럼 뒤쪽 목표부터: 아이 수준에 가까운 문제).
 * - 진도에 반영하지 않는다. 학습목표 상태·복습 날짜·오개념 목록을 바꾸지 않는다.
 *   맞히면 도전 도장을 주고 보고서에만 남긴다 (틀려도 부담이 없게).
 * - 힌트는 L2까지 (quiz.ts CHALLENGE_HINTS), 그다음 풀이를 보여 주며 "어려운 문제였어"로 마무리한다.
 * - 이미 맞힌 도전 틀은 다른 틀이 남아 있으면 다시 내지 않는다.
 */

import { OBJECTIVES, type StageId } from "./curriculum";
import { challengeTemplates, hasChallenge } from "./challenge-items";
import { itemSeed, isThinkTemplate, type ItemRow, type ItemSpec, type LessonOutcome } from "./quiz";
import type { MasteryMap, TodayPlan } from "./progression";

/** 수업 끝 보너스 최대 문제 수 */
export const BONUS_MAX = 2;
/** 도전 놀이 날 문제 수 */
export const CHALLENGE_DAY_SIZE = 4;

const isQuizCalc = (r: ItemRow) => r.purpose === "quiz" && !isThinkTemplate(r.templateId);

/**
 * 수업 끝 보너스 도전 문제 수 (0이면 권하지 않는다).
 * rows = 이 수업의 모든 문제 줄, outcome = lessonOutcome 결과.
 */
export function bonusCount(objectiveId: string, outcome: LessonOutcome, rows: ItemRow[]): number {
  if (!outcome.passed || !hasChallenge(objectiveId)) return 0;
  if (rows.some((r) => r.purpose === "retry")) return 0;
  const calc = rows.filter(isQuizCalc);
  if (!calc.length || calc.some((r) => !r.verdict || r.hintLevel >= 2)) return 0;
  const weak = calc.filter((r) => r.verdict !== "strong").length;
  const n = weak === 0 ? BONUS_MAX : weak === 1 ? 1 : 0;
  return Math.min(n, challengeTemplates(objectiveId).length);
}

/** 목표 하나의 다음 도전 틀: 아직 맞히지 않은 틀을 앞에서부터, 다 맞혔으면 씨앗으로 고른다 */
function nextTemplate(objectiveId: string, solved: ReadonlySet<string>, used: ReadonlySet<string>, seed: number): string {
  const all = challengeTemplates(objectiveId);
  const fresh = all.find((t) => !solved.has(t) && !used.has(t));
  return fresh ?? all[seed % all.length];
}

/**
 * 도전 문제 줄 만들기. objectiveIds 순서대로 count개 (목표가 모자라면 앞에서부터 다시 돈다).
 * startIdx = 이 수업에서 이미 쓴 줄 수, solved = 전에 맞힌 도전 틀 id.
 */
export function challengeSpecs(objectiveIds: string[], count: number, startIdx: number, lessonSeed: number, solved: ReadonlySet<string> = new Set()): ItemSpec[] {
  const ids = objectiveIds.filter(hasChallenge);
  const out: ItemSpec[] = [];
  const used = new Set<string>();
  for (let k = 0; ids.length && k < count; k++) {
    const idx = startIdx + k;
    const seed = itemSeed(lessonSeed, idx);
    const objectiveId = ids[k % ids.length];
    const templateId = nextTemplate(objectiveId, solved, used, seed);
    used.add(templateId);
    out.push({ idx, purpose: "challenge", objectiveId, templateId, level: 3, seed });
  }
  return out;
}

/**
 * 도전 놀이 날에 쓸 목표 (최대 n개). 선행 상한 안에서 계산이 '할 수 있어요'인 목표 중
 * 아직 맞히지 않은 도전이 남은 목표 → 커리큘럼 뒤쪽(아이 수준에 가까운) 목표 → 최근에 연습한 목표 순.
 * (최근 연습 순을 앞에 두면, 출발점에서 거꾸로 내려가는 빠른 확인 때문에 아주 쉬운 앞쪽 목표가 먼저 뽑힌다: 9-9 점검)
 */
export function challengeDayObjectives(mastery: MasteryMap, maxStage: StageId, solved: ReadonlySet<string>, n = CHALLENGE_DAY_SIZE): string[] {
  const order = new Map(OBJECTIVES.map((o, i) => [o.id, i]));
  const cands = OBJECTIVES.filter((o) => o.stage <= maxStage && hasChallenge(o.id) && mastery.get(o.id)?.calc.level === "can").map((o) => {
    const m = mastery.get(o.id)!;
    return {
      id: o.id,
      open: challengeTemplates(o.id).some((t) => !solved.has(t)) ? 1 : 0,
      at: m.lastPracticedAt ? Date.parse(m.lastPracticedAt) : 0,
      order: order.get(o.id)!,
    };
  });
  cands.sort((a, b) => b.open - a.open || b.order - a.order || b.at - a.at);
  // 여러 단원에서 고르게: 먼저 단원마다 하나씩, 모자라면 나머지에서
  const unitOf = (id: string) => id.split("-").slice(0, 2).join("-");
  const picked: string[] = [];
  for (const c of cands) if (picked.length < n && !picked.some((p) => unitOf(p) === unitOf(c.id))) picked.push(c.id);
  for (const c of cands) if (picked.length < n && !picked.includes(c.id)) picked.push(c.id);
  return picked;
}

export type ChallengeDay = { objectiveIds: string[]; reason: string };

/**
 * 오늘이 도전 놀이 날인지. 수업할 목표가 없고(limit·all_done) 확인·복습할 것도 없을 때,
 * 도전할 목표가 하나라도 있으면 도전 놀이를 한다.
 */
export function challengeDay(plan: TodayPlan, mastery: MasteryMap, maxStage: StageId, solved: ReadonlySet<string>): ChallengeDay | null {
  if (plan.kind !== "limit" && plan.kind !== "all_done") return null;
  if (plan.verify.length || plan.reviews.length) return null;
  const objectiveIds = challengeDayObjectives(mastery, maxStage, solved);
  if (!objectiveIds.length) return null;
  return { objectiveIds, reason: `${plan.reason} 오늘은 이미 할 수 있는 목표로 도전 문제를 풀어요 (진도에는 반영하지 않아요).` };
}

export type ChallengeOutcome = {
  tried: number;
  /** 맞힌 수 = 도전 도장 수 (L2 힌트 뒤 맞혀도 도장) */
  stamps: number;
  /** 힌트 없이 또는 L1만 받고 맞힌 수 */
  solo: number;
  /** 이번에 처음 맞힌 틀 id (다음에 다른 틀을 내려고 저장) */
  solvedTemplates: string[];
  line: string;
};

/** 도전 문제 결과 (진도에는 쓰지 않는다) */
export function challengeOutcome(rows: ItemRow[]): ChallengeOutcome {
  const done = rows.filter((r) => r.purpose === "challenge" && r.verdict);
  const right = done.filter((r) => r.verdict !== "wrong");
  const solo = right.filter((r) => r.hintLevel <= 1).length;
  const line =
    !done.length
      ? ""
      : right.length === done.length
        ? `도전 문제를 모두 해냈어! 도전 도장 ${right.length}개야!`
        : right.length
          ? `어려운 도전 문제를 ${right.length}개나 해냈어! 도전 도장 ${right.length}개야.`
          : "어려운 문제였는데 끝까지 생각했어. 그게 진짜 멋진 거야!";
  return { tried: done.length, stamps: right.length, solo, solvedTemplates: [...new Set(right.map((r) => r.templateId))], line };
}
