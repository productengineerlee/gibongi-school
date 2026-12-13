/**
 * 단원 평가 규칙 (8-1). DB를 모르는 순수 함수만 둔다 (저장·화면은 8-2).
 * 설계 원본: plan/ai-tutor-concept.md 7-6장(전후 비교)·16장 8단계, 결정은 2026-12-13 부모(사용자)와 정함.
 *
 * - 언제: 한 단원의 학습목표가 모두 '다 됨'(계산·생각 모두 직접 확인된 '할 수 있어요')이고,
 *   그 단원의 목표 하나 이상을 이 앱 수업으로 배웠을 때. 진단에서 통째로 건너뛴 단원은 평가하지 않는다.
 *   문제 틀이 없는 목표가 든 단원도 아직 평가하지 않는다.
 * - 무엇을: 목표마다 계산 문제 1개(홀수 번째는 이야기 문제) + 생각 문제 2개. 6개 목표 단원이면 8문제.
 *   다시 보는 평가(지난 평가에서 놓친 목표만)는 목표마다 계산·이야기 2문제 + 생각 문제(놓친 목표에서 최대 2개).
 * - 어떻게: 시간 제한 없음, 힌트는 L1(다시 보기) 한 번까지, 풀이를 보여 주지 않는다. 맞고 틀림은 평가가 끝난 뒤에만 알려 준다.
 * - 결과: 계산 문제를 놓친 목표는 계산을 '연습 중'(확인됨)으로, 생각 문제를 놓친 목표는 생각을 '연습 중'으로 내린다.
 *   그러면 진도 엔진이 다음 수업에서 다시 가르친다 (계산 → 정상 수업, 생각만 → 빠른 확인 차시).
 *   놓친 목표가 다시 '다 됨'이 되면 그 목표만 다시 보는 평가를 낸다.
 * - 채점·진도 반영은 모두 이 코드가 한다. AI는 관여하지 않는다.
 */

import { OBJECTIVES, UNITS, type StageId } from "./curriculum";
import type { Verdict } from "./diagnosis";
import { BANKS, hasBank, judgeItem, makeItem, templateIdFor, type ItemLevel, type QuizItem } from "./items";
import { isDone, type Mastery, type MasteryMap } from "./progression";

// ───────────────────────── 단원 ─────────────────────────

/** 단원 열쇠: "단계-단원", 예: "0-1" */
export type UnitKey = `${number}-${number}`;

export const unitKeyOf = (stage: StageId | number, no: number): UnitKey => `${stage}-${no}`;

export function unitOfObjective(objectiveId: string): UnitKey {
  const [stage, no] = objectiveId.split("-").map(Number);
  return unitKeyOf(stage, no);
}

export function unitObjectives(unit: UnitKey): string[] {
  return OBJECTIVES.filter((o) => unitKeyOf(o.stage, o.unit) === unit).map((o) => o.id);
}

export function unitTitle(unit: UnitKey): string {
  const [stage, no] = unit.split("-").map(Number);
  return UNITS.find((u) => u.stage === stage && u.no === no)?.title ?? unit;
}

/** 모든 목표에 문제 틀이 있어 평가를 낼 수 있는 단원 */
export function isTestableUnit(unit: UnitKey): boolean {
  const ids = unitObjectives(unit);
  return ids.length > 0 && ids.every(hasBank);
}

// ───────────────────────── 언제 내나 ─────────────────────────

/** 끝난 단원 평가 한 번 (가장 최근 것이 판단 기준) */
export type UnitTestDone = {
  unit: UnitKey;
  finishedAt: string;
  /** 놓친 목표 (계산이나 생각). 비었으면 통과 */
  missed: string[];
};

export type UnitTestPlan = {
  unit: UnitKey;
  title: string;
  /** 평가할 목표 (배우는 순서) */
  objectives: string[];
  /** 지난 평가에서 놓친 목표만 다시 보는 평가 */
  retest: boolean;
  /** 부모용 이유 한 줄 */
  reason: string;
};

export type DueInput = {
  mastery: MasteryMap;
  /** 이 앱 수업(정상·빠른 확인·다시 배우기)으로 통과한 적이 있는 목표 */
  taught: Set<string>;
  /** 끝난 단원 평가 (순서 상관없음) */
  done: UnitTestDone[];
};

/** 지금 볼 단원 평가. 배우는 순서로 처음 해당하는 단원 하나. 없으면 null */
export function dueUnitTest({ mastery, taught, done }: DueInput): UnitTestPlan | null {
  for (const u of UNITS) {
    const unit = unitKeyOf(u.stage, u.no);
    if (!isTestableUnit(unit)) continue;
    const ids = unitObjectives(unit);
    if (!ids.every((id) => isDone(mastery.get(id)!))) continue;
    if (!ids.some((id) => taught.has(id))) continue;
    const last = done.filter((d) => d.unit === unit).sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
    if (!last) {
      return { unit, title: u.title, objectives: ids, retest: false, reason: `‘${u.title}’ 단원의 목표를 모두 끝내서, 짧은 단원 평가로 잘 남아 있는지 확인해요.` };
    }
    const missed = ids.filter((id) => last.missed.includes(id));
    if (missed.length > 0) {
      return { unit, title: u.title, objectives: missed, retest: true, reason: `지난 단원 평가에서 놓친 목표를 다시 배워서, 그 목표만 다시 확인해요.` };
    }
  }
  return null;
}

// ───────────────────────── 문제 ─────────────────────────

/** 단원 평가 문제 한 줄 (정답은 저장하지 않고 틀·난이도·씨앗으로 다시 만든다) */
export type UnitItemSpec = { idx: number; objectiveId: string; templateId: string; level: ItemLevel; seed: number };

/** 평가 문제 난이도: 수업 퀴즈의 시작 난이도와 같다 */
export const UNIT_TEST_LEVEL: ItemLevel = 2;
/** 생각 문제 수 */
export const UNIT_THINK_ITEMS = 2;

const seedAt = (testSeed: number, idx: number) => ((Math.abs(testSeed) * 13 + idx * 7_919) % 2_000_000_000) + 1;

/** 씨앗으로 섞기 (같은 씨앗이면 같은 순서) */
function seededOrder<T>(xs: readonly T[], seed: number): T[] {
  return xs
    .map((x, i) => ({ x, k: (seed * 31 + i * 2_654_435_761) % 1_000_003 }))
    .sort((a, b) => a.k - b.k)
    .map((v) => v.x);
}

/**
 * 평가 문제 목록.
 * - 처음 평가: 목표마다 계산 1개 (배우는 순서로 홀수 번째 목표는 이야기 문제), 생각 문제는 서로 다른 목표 2개에서.
 * - 다시 보는 평가: 목표마다 계산·이야기 2개, 생각 문제는 생각을 놓쳤던 목표 먼저 (최대 2개).
 * 생각 문제 하나는 가운데에, 하나는 끝에 둔다 (계산만 이어지지 않게).
 */
export function unitTestSpecs(plan: Pick<UnitTestPlan, "objectives" | "retest">, testSeed: number, thinkFirst: string[] = []): UnitItemSpec[] {
  const calc: { objectiveId: string; kind: "calc" | "story" }[] = plan.retest
    ? plan.objectives.flatMap((id) => [
        { objectiveId: id, kind: "calc" as const },
        { objectiveId: id, kind: "story" as const },
      ])
    : plan.objectives.map((id, i) => ({ objectiveId: id, kind: i % 2 === 1 ? ("story" as const) : ("calc" as const) }));

  const pool = [...thinkFirst.filter((id) => plan.objectives.includes(id)), ...seededOrder(plan.objectives, testSeed).filter((id) => !thinkFirst.includes(id))];
  const thinkIds = [...new Set(pool)].filter((id) => BANKS[id].think.length > 0).slice(0, UNIT_THINK_ITEMS);

  type Slot = { objectiveId: string; kind: "calc" | "story" | "think" };
  const slots: Slot[] = [...calc];
  if (thinkIds[0]) slots.splice(Math.ceil(slots.length / 2), 0, { objectiveId: thinkIds[0], kind: "think" });
  if (thinkIds[1]) slots.push({ objectiveId: thinkIds[1], kind: "think" });

  return slots.map((s, idx) => {
    const seed = seedAt(testSeed, idx);
    const templateId = s.kind === "think" ? templateIdFor(s.objectiveId, "think", seed % BANKS[s.objectiveId].think.length) : templateIdFor(s.objectiveId, s.kind);
    return { idx, objectiveId: s.objectiveId, templateId, level: s.kind === "think" ? 1 : UNIT_TEST_LEVEL, seed };
  });
}

export function unitItem(spec: Pick<UnitItemSpec, "templateId" | "level" | "seed">): QuizItem {
  return makeItem(spec.templateId, spec.level, spec.seed);
}

// ───────────────────────── 한 번 답하기 ─────────────────────────

/** 단원 평가의 힌트는 L1(다시 보기) 한 번까지 */
export const UNIT_MAX_HINT = 1;

export type UnitAttemptInput = { given: string | null; seconds: number; countedOneByOne: boolean };

export type UnitAttempt = {
  /** 이 문제가 끝났는지 (맞힘, 또는 L1 뒤에도 못 맞힘) */
  done: boolean;
  hint: number;
  /** 자룡이가 할 말. 맞고 틀림을 말하지 않는다 (L1 다시 보기 말은 예외) */
  line: string;
  verdict: Verdict | null;
  misconceptionId: string | null;
};

const NEXT_LINES = ["좋아, 다음 거 해 볼까?", "알겠어! 다음 문제야.", "좋아, 하나 더 해 보자."];

export function unitAttempt(item: QuizItem, idx: number, hint: number, input: UnitAttemptInput): UnitAttempt {
  const j = judgeItem(item, { given: input.given, seconds: input.seconds, countedOneByOne: input.countedOneByOne, hintLevel: hint });
  const next = NEXT_LINES[idx % NEXT_LINES.length];
  if (j.correct) return { done: true, hint, line: next, verdict: j.verdict, misconceptionId: null };
  if (hint < UNIT_MAX_HINT) return { done: false, hint: hint + 1, line: item.hints[hint], verdict: null, misconceptionId: j.misconceptionId };
  return { done: true, hint, line: next, verdict: "wrong", misconceptionId: j.misconceptionId };
}

// ───────────────────────── 결과 ─────────────────────────

/** 답까지 든 한 줄 */
export type UnitItemRow = UnitItemSpec & {
  given: string | null;
  seconds: number | null;
  countedOneByOne: boolean;
  hintLevel: number;
  verdict: Verdict | null;
  misconceptionId: string | null;
};

export type ObjectiveCheck = {
  objectiveId: string;
  /** 계산(이야기 포함) 문제: 모두 맞힘 → pass, 하나라도 못 맞힘 → miss, 문제가 없었으면 null */
  calc: "pass" | "miss" | null;
  think: "pass" | "miss" | null;
  /** 계산 문제를 하나씩 세어서 풀었는지 (맞혔어도) */
  countedOneByOne: boolean;
  /** 다시 보기 힌트를 받고 맞힌 문제가 있는지 */
  neededHint: boolean;
  misconceptions: string[];
};

export type UnitTestResult = {
  /** 모든 문제에 답했는지 (중간에 멈춘 평가는 진도에 반영하지 않는다) */
  complete: boolean;
  answered: number;
  total: number;
  /** 맞힌 문제 수 (부모 보고서용. 아이에게는 점수를 보여 주지 않는다) */
  right: number;
  objectives: ObjectiveCheck[];
  /** 놓친 목표 (계산이나 생각) */
  missed: string[];
  passed: boolean;
};

const isRight = (v: Verdict | null) => v === "strong" || v === "weak";

export function unitTestResult(rows: UnitItemRow[]): UnitTestResult {
  const answered = rows.filter((r) => r.verdict !== null);
  const ids = [...new Set(rows.map((r) => r.objectiveId))];
  const objectives: ObjectiveCheck[] = ids.map((id) => {
    const own = answered.filter((r) => r.objectiveId === id);
    const calc = own.filter((r) => !r.templateId.includes("/think"));
    const think = own.filter((r) => r.templateId.includes("/think"));
    return {
      objectiveId: id,
      calc: calc.length === 0 ? null : calc.every((r) => isRight(r.verdict)) ? "pass" : "miss",
      think: think.length === 0 ? null : think.every((r) => isRight(r.verdict)) ? "pass" : "miss",
      countedOneByOne: calc.some((r) => isRight(r.verdict) && r.countedOneByOne),
      neededHint: own.some((r) => isRight(r.verdict) && r.hintLevel >= 1),
      misconceptions: [...new Set(own.map((r) => r.misconceptionId).filter((x): x is string => Boolean(x)))],
    };
  });
  const missed = objectives.filter((o) => o.calc === "miss" || o.think === "miss").map((o) => o.objectiveId);
  const complete = rows.length > 0 && answered.length === rows.length;
  return {
    complete,
    answered: answered.length,
    total: rows.length,
    right: answered.filter((r) => isRight(r.verdict)).length,
    objectives,
    missed,
    passed: complete && missed.length === 0,
  };
}

/**
 * 끝난 평가를 학습목표 상태에 반영한다 (중간에 멈춘 평가는 그대로 돌려준다).
 * - 계산을 놓친 목표: 계산 '연습 중'(확인됨), 복습 날짜 지움, 그 오개념 더함 → 정상 수업으로 다시 배운다.
 * - 생각을 놓친 목표: 생각 '연습 중'(확인됨) → 빠른 확인 차시로 다시 다진다.
 * - 맞힌 목표는 바꾸지 않는다 (복습 날짜도 그대로).
 * 실패 횟수(failedLessons)는 늘리지 않는다: 수업을 못 끝낸 것이 아니라 시간이 지나 흐려진 것이라 '다시 배우기'가 아니라 정상 수업으로 시작한다.
 */
export function applyUnitTest(map: MasteryMap, result: UnitTestResult, now: Date): MasteryMap {
  const out = new Map(map);
  if (!result.complete) return out;
  for (const o of result.objectives) {
    const m = out.get(o.objectiveId);
    if (!m || (o.calc !== "miss" && o.think !== "miss")) continue;
    const next: Mastery = { ...m, lastPracticedAt: now.toISOString() };
    if (o.calc === "miss") {
      next.calc = { level: "practicing", evidence: "confirmed" };
      next.reviewDueAt = null;
    }
    if (o.think === "miss") next.think = { level: "practicing", evidence: "confirmed" };
    next.misconceptions = [...new Set([...m.misconceptions, ...o.misconceptions])];
    out.set(o.objectiveId, next);
  }
  return out;
}

/** 평가를 마친 아이에게 자룡이가 하는 말 (점수 없이) */
export function unitTestEndLine(result: UnitTestResult, title: string): string {
  if (result.passed) return `‘${title}’ 놀이 끝! 배운 걸 정말 잘 기억하고 있구나. 별 도장 쾅!`;
  return `‘${title}’ 놀이 끝! 끝까지 정말 잘했어. 조금 헷갈린 건 다음 수업에서 자룡이랑 다시 해 보자.`;
}
