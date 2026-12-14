/**
 * AI 튜터 수업 속 문제: 복습·빠른 확인 문제, 혼자 해 보기 퀴즈, 힌트 사다리, 난이도, 완료 판정, 학습목표 갱신.
 * 설계 원본: plan/ai-tutor-concept.md 05장(힌트 사다리)·07장, plan/ai-tutor-curriculum.md 03장(완료 기준)·8-3(판정).
 *
 * 서버 전용 규칙이다 (정답이 든 QuizItem을 다룬다). 화면에는 publicQuizItem()으로 뺀 것만 보낸다. AI는 채점하지 않는다.
 *
 * - 수업 시작 문제(warmup): 복습 날짜가 된 목표는 2문제(계산·이야기), 빠른 확인 목표는 확인되지 않은 쪽만 1문제씩.
 * - 혼자 해 보기 퀴즈: 계산 5문제(셋째는 이야기 문제) + 생각 1문제. 빠른 확인 차시는 계산 3문제(둘째가 이야기) + 생각 1문제.
 *   난이도는 2에서 시작(다시 배우기는 1). 강한 정답 2번 연속이면 한 단계 위, 끝까지 못 맞히면 한 단계 아래.
 *   못 맞힌 계산 문제는 아직 통과하지 못했으면 퀴즈 끝에 같은 틀로 한 번 더 낸다 (최대 2문제).
 * - 힌트 사다리: 퀴즈 계산 문제는 '아직'·'모르겠어'마다 L1→L4, 그 뒤 정답과 풀이를 보여 주고 넘어간다.
 *   생각 문제와 수업 시작 문제는 L1 한 번 뒤 풀이 (확인 문제라 힌트를 많이 주지 않는다).
 */

import { objectiveById } from "./curriculum";
import type { Verdict } from "./diagnosis";
import {
  BANKS,
  calcPassed,
  hasBank,
  judgeItem,
  makeItem,
  publicQuizItem,
  templateIdFor,
  thinkPassed,
  type ItemLevel,
  type PublicQuizItem,
  type QuizItem,
  type QuizJudged,
} from "./items";
import { isChallengeTemplate, makeChallengeItem } from "./challenge-items";
import { REVIEW_AFTER_DAYS, type LessonKind, type Mastery, type MasteryMap } from "./progression";

/** challenge = 도전 문제 (challenge.ts). 진도에 반영하지 않는다 */
export type ItemPurpose = "review" | "verify" | "quiz" | "retry" | "challenge";

/** tutor_lesson_items 한 줄의 문제 부분 (정답은 저장하지 않고 틀·난이도·씨앗으로 다시 만든다) */
export type ItemSpec = { idx: number; purpose: ItemPurpose; objectiveId: string; templateId: string; level: ItemLevel; seed: number };

/** 답까지 든 한 줄 */
export type ItemRow = ItemSpec & {
  given: string | null;
  seconds: number | null;
  countedOneByOne: boolean;
  hintLevel: number;
  verdict: Verdict | null;
  misconceptionId: string | null;
};

/** 수업 시작 문제 수: 수업 앞에는 짧게, 복습 놀이(수업이 없는 날)는 넉넉히 */
export const WARMUP_IN_LESSON = 3;
export const WARMUP_IN_PRACTICE = 6;
/** 퀴즈 끝에 다시 내는 문제 수 */
export const MAX_RETRY = 2;
/** 복습 간격 상한 (이보다 길어지면 복습을 마친다) */
export const MAX_REVIEW_DAYS = 30;

export function itemSeed(lessonSeed: number, idx: number): number {
  return ((Math.abs(lessonSeed) * 7 + idx * 104_729) % 2_000_000_000) + 1;
}

export const isThinkTemplate = (templateId: string) => templateId.includes("/think");

function thinkTemplate(objectiveId: string, seed: number): string {
  const n = BANKS[objectiveId].think.length;
  return templateIdFor(objectiveId, "think", seed % n);
}

export function buildItem(spec: Pick<ItemSpec, "templateId" | "level" | "seed">): QuizItem {
  if (isChallengeTemplate(spec.templateId)) return makeChallengeItem(spec.templateId, spec.seed);
  return makeItem(spec.templateId, spec.level, spec.seed);
}

/** 화면에 보낼 문제 (정답·함정·힌트·풀이 없음) */
export type ItemView = PublicQuizItem & { idx: number; purpose: ItemPurpose };

export function itemView(spec: ItemSpec): ItemView {
  return { ...publicQuizItem(buildItem(spec)), idx: spec.idx, purpose: spec.purpose };
}

// ───────────────────────── 수업 시작 문제 ─────────────────────────

/**
 * 복습 날짜가 된 목표 → 빠른 확인 목표 순으로, budget개까지.
 * 복습은 한 목표에 2문제가 한 번에 들어갈 때만 넣는다 (2문제 중 1개 기준).
 */
export function warmupSpecs(verify: string[], reviews: string[], mastery: MasteryMap, lessonSeed: number, budget: number): ItemSpec[] {
  const out: ItemSpec[] = [];
  const add = (purpose: ItemPurpose, objectiveId: string, kind: "calc" | "story" | "think") => {
    const idx = out.length;
    const seed = itemSeed(lessonSeed, idx);
    const templateId = kind === "think" ? thinkTemplate(objectiveId, seed) : templateIdFor(objectiveId, kind);
    out.push({ idx, purpose, objectiveId, templateId, level: kind === "think" ? 1 : 2, seed });
  };
  for (const id of reviews) {
    if (!hasBank(id) || budget - out.length < 2) continue;
    add("review", id, "calc");
    add("review", id, "story");
  }
  for (const id of verify) {
    if (!hasBank(id)) continue;
    const m = mastery.get(id);
    if (!m) continue;
    if (m.calc.evidence !== "confirmed" && out.length < budget) add("verify", id, "calc");
    if (m.think.evidence !== "confirmed" && out.length < budget) add("verify", id, "think");
  }
  return out;
}

// ───────────────────────── 퀴즈 ─────────────────────────

const quizShape = (kind: LessonKind) => (kind === "quick_check" ? { calc: 3, storyAt: 1 } : { calc: 5, storyAt: 2 });

/** 지금 난이도: 시작 난이도에서, 강한 정답 2번 연속이면 위로, 못 맞히면 아래로 */
export function quizLevel(kind: LessonKind, quizRows: ItemRow[]): ItemLevel {
  let lv = kind === "relearn" ? 1 : 2;
  let streak = 0;
  for (const r of quizRows) {
    if (r.purpose !== "quiz" || isThinkTemplate(r.templateId) || !r.verdict) continue;
    if (r.verdict === "wrong") {
      lv = Math.max(1, lv - 1);
      streak = 0;
    } else if (r.verdict === "strong") {
      streak += 1;
      if (streak >= 2) {
        lv = Math.min(3, lv + 1);
        streak = 0;
      }
    } else streak = 0;
  }
  return lv as ItemLevel;
}

/** 답한 줄 → 채점 결과 (저장된 답·시간·힌트로 다시 채점; 끝까지 못 맞혀 풀이를 본 줄은 오답) */
export function judgedRow(r: ItemRow): QuizJudged | null {
  if (!r.verdict) return null;
  const j = judgeItem(buildItem(r), { given: r.given, seconds: r.seconds ?? 0, countedOneByOne: r.countedOneByOne, hintLevel: r.hintLevel });
  return r.verdict === "wrong" ? { ...j, verdict: "wrong", correct: false, solo: false } : j;
}

const quizJudged = (rows: ItemRow[]) =>
  rows
    .filter((r) => r.purpose === "quiz" || r.purpose === "retry")
    .map(judgedRow)
    .filter((j): j is QuizJudged => j !== null);

/** 빠른 확인 차시의 계산 통과: 최근 3문제 중 혼자 맞힘 2개 이상, 이야기 문제를 혼자 맞힘 */
function quickCalcPassed(quiz: QuizJudged[]): boolean {
  const last = quiz.filter((j) => j.target === "calc").slice(-3);
  return last.length === 3 && last.filter((j) => j.solo).length >= 2 && last.some((j) => j.kind === "story" && j.solo);
}

export function calcPassedFor(kind: LessonKind, quiz: QuizJudged[]): boolean {
  return kind === "quick_check" ? quickCalcPassed(quiz) : calcPassed(quiz);
}

/** 다음 퀴즈 문제. 없으면 퀴즈 끝. rows = 이 수업의 모든 문제 줄 (idx 순) */
export function nextQuizSpec(kind: LessonKind, objectiveId: string, rows: ItemRow[], lessonSeed: number): ItemSpec | null {
  const idx = rows.length;
  const seed = itemSeed(lessonSeed, idx);
  const quiz = rows.filter((r) => r.purpose === "quiz" || r.purpose === "retry");
  const calcRows = quiz.filter((r) => r.purpose === "quiz" && !isThinkTemplate(r.templateId));
  const shape = quizShape(kind);

  if (calcRows.length < shape.calc) {
    const k = calcRows.length === shape.storyAt ? "story" : "calc";
    return { idx, purpose: "quiz", objectiveId, templateId: templateIdFor(objectiveId, k), level: quizLevel(kind, quiz), seed };
  }
  if (!quiz.some((r) => r.purpose === "quiz" && isThinkTemplate(r.templateId))) {
    return { idx, purpose: "quiz", objectiveId, templateId: thinkTemplate(objectiveId, seed), level: 1, seed };
  }
  if (kind !== "quick_check" && !calcPassedFor(kind, quizJudged(rows))) {
    const retries = quiz.filter((r) => r.purpose === "retry");
    const wrongs = calcRows.filter((r) => r.verdict === "wrong");
    if (retries.length < Math.min(MAX_RETRY, wrongs.length)) {
      const w = wrongs[retries.length];
      return { idx, purpose: "retry", objectiveId, templateId: w.templateId, level: Math.max(1, w.level - 1) as ItemLevel, seed };
    }
  }
  return null;
}

// ───────────────────────── 한 번 답하기 (힌트 사다리) ─────────────────────────

export type AttemptInput = { given: string | null; seconds: number; countedOneByOne: boolean };

export type Attempt = {
  /** 이 문제가 끝났는지 (맞힘, 또는 풀이를 봄) */
  done: boolean;
  /** 다음 힌트 단계 (끝났으면 지금 단계 그대로) */
  hint: number;
  /** 자룡이가 할 말 */
  line: string;
  /** 끝났을 때의 판정 */
  verdict: Verdict | null;
  correct: boolean;
  /** 알려진 실수 답이면 그 오개념 */
  misconceptionId: string | null;
};

const PRAISE_STRONG = ["와, 맞았어!", "정확해! 바로 알았구나!", "멋져, 딱 맞았어!"];

/** 도전 문제 힌트 단계 (L1 다시 보기, L2 방법 귀띔) */
export const CHALLENGE_HINTS = 2;

/** 퀴즈 계산 문제만 힌트 사다리를 끝(L4)까지, 도전 문제는 L2까지, 나머지는 L1 한 번 */
export function maxHint(item: QuizItem, purpose: ItemPurpose): number {
  if (purpose === "challenge") return CHALLENGE_HINTS;
  return item.target === "calc" && (purpose === "quiz" || purpose === "retry") ? 4 : 1;
}

export function attempt(item: QuizItem, purpose: ItemPurpose, idx: number, hint: number, input: AttemptInput): Attempt {
  const j = judgeItem(item, { given: input.given, seconds: input.seconds, countedOneByOne: input.countedOneByOne, hintLevel: hint });
  if (j.correct) {
    const line =
      hint >= 2
        ? "힌트를 듣고 끝까지 해냈어!"
        : hint === 1
          ? "다시 생각해서 맞혔어! 잘했어."
          : j.verdict === "strong"
            ? PRAISE_STRONG[idx % PRAISE_STRONG.length]
            : input.countedOneByOne
              ? "하나씩 꼼꼼히 세어서 맞혔어!"
              : "맞았어! 천천히 잘 생각했어.";
    return { done: true, hint, line, verdict: j.verdict, correct: true, misconceptionId: null };
  }
  const trapId = j.misconceptionId;
  if (hint < maxHint(item, purpose)) return { done: false, hint: hint + 1, line: item.hints[hint], verdict: null, correct: false, misconceptionId: trapId };
  const opener = purpose === "challenge" ? "어려운 문제였어. 끝까지 생각한 게 멋져! 같이 보자." : "괜찮아, 같이 보자.";
  return { done: true, hint, line: `${opener} ${item.reveal}`, verdict: "wrong", correct: false, misconceptionId: trapId };
}

// ───────────────────────── 수업 결과 ─────────────────────────

export type LessonOutcome = {
  calcPass: boolean;
  thinkPass: boolean;
  passed: boolean;
  /** 1~3. 0개는 주지 않는다 (끝까지 한 것도 칭찬) */
  stars: 1 | 2 | 3;
  /** 혼자 맞힌 계산 문제 / 계산 문제 */
  calcSolo: number;
  calcTotal: number;
  /** 맞는 생각을 고른 횟수 (수업의 생각 고르기·자룡이 실수 찾기 + 생각 문제) */
  sound: number;
};

export function lessonOutcome(kind: LessonKind, rows: ItemRow[], scriptSound: number): LessonOutcome {
  const quiz = quizJudged(rows);
  const calc = quiz.filter((j) => j.target === "calc");
  const sound = scriptSound + quiz.filter((j) => j.target === "think" && j.correct).length;
  const calcPass = calcPassedFor(kind, quiz);
  const thinkPass = thinkPassed(sound);
  const passed = calcPass && thinkPass;
  return { calcPass, thinkPass, passed, stars: passed ? 3 : calcPass || thinkPass ? 2 : 1, calcSolo: calc.filter((j) => j.solo).length, calcTotal: calc.length, sound };
}

/** 수업 끝 말 (마무리 문제 앞에서 자룡이가 한다) */
export function outcomeLine(o: LessonOutcome): string {
  if (o.passed) return "와, 오늘 목표를 해냈어! 별 세 개야!";
  if (o.calcPass) return "계산은 혼자서도 척척 했어! 왜 그런지 말하는 건 다음에 또 해 보자.";
  if (o.thinkPass) return "생각을 정말 잘 골랐어! 혼자 푸는 건 다음에 또 연습하자.";
  return "오늘 끝까지 열심히 했어! 다음에 또 같이 해 보자.";
}

// ───────────────────────── 학습목표 갱신 ─────────────────────────

const DAY = 24 * 3600 * 1000;
const addDays = (now: Date, days: number) => new Date(now.getTime() + days * DAY).toISOString();
const ownMisconception = (objectiveId: string) => (id: string) => id.startsWith(`${objectiveId}:`);

/** 수업(퀴즈)을 마쳤을 때 */
export function applyLesson(m: Mastery, kind: LessonKind, o: LessonOutcome, misconceptions: string[], now: Date): Mastery {
  return {
    ...m,
    calc: { level: o.calcPass ? "can" : "practicing", evidence: "confirmed" },
    think: { level: o.thinkPass ? "can" : "practicing", evidence: "confirmed" },
    // 빠른 확인에서 못 넘으면 다음은 정상 수업 (실패 횟수는 정상 수업·다시 배우기만 센다)
    failedLessons: o.passed ? 0 : kind === "quick_check" ? m.failedLessons : m.failedLessons + 1,
    misconceptions: o.passed ? m.misconceptions.filter((x) => !ownMisconception(m.objectiveId)(x)) : [...new Set([...m.misconceptions, ...misconceptions])],
    lastPracticedAt: now.toISOString(),
    reviewDueAt: o.passed ? addDays(now, REVIEW_AFTER_DAYS) : null,
  };
}

/** 선수 목표 전부 (가까운 것부터) */
export function allPrereqs(id: string): string[] {
  const out: string[] = [];
  let frontier = [id];
  while (frontier.length) {
    const next = [...new Set(frontier.flatMap((x) => objectiveById(x).prereqs))].filter((p) => !out.includes(p));
    out.push(...next);
    frontier = next;
  }
  return out;
}

/**
 * 빠른 확인 문제 한 개를 마쳤을 때.
 * - 계산: 강한 정답 → '할 수 있어요'(확인됨), 그 선수 목표들의 계산도 확인된 것으로. 약한 정답 → '연습 중'. 못 맞힘 → '아직' (확인된 구멍: 수업으로 채운다).
 * - 생각: 맞음 → '할 수 있어요', 아니면 '연습 중' (한 문제로 '아직'까지 내리지 않는다).
 */
export function applyVerify(map: MasteryMap, row: ItemRow, now: Date): MasteryMap {
  const out = new Map(map);
  const m = out.get(row.objectiveId);
  if (!m || !row.verdict) return out;
  const stamp = { lastPracticedAt: now.toISOString() };
  if (isThinkTemplate(row.templateId)) {
    out.set(m.objectiveId, { ...m, ...stamp, think: { level: row.verdict === "wrong" ? "practicing" : "can", evidence: "confirmed" } });
    return out;
  }
  const level = row.verdict === "strong" ? "can" : row.verdict === "weak" ? "practicing" : "not_yet";
  const misconceptions = row.misconceptionId ? [...new Set([...m.misconceptions, row.misconceptionId])] : m.misconceptions;
  out.set(m.objectiveId, { ...m, ...stamp, calc: { level, evidence: "confirmed" }, misconceptions });
  if (row.verdict === "strong") {
    for (const p of allPrereqs(m.objectiveId)) {
      const pm = out.get(p);
      if (pm && pm.calc.evidence !== "confirmed") out.set(p, { ...pm, calc: { level: "can", evidence: "confirmed" } });
    }
  }
  return out;
}

/**
 * 복습 2문제를 모두 마쳤을 때: 1개 이상 맞히면 '할 수 있어요' 유지, 다음 복습은 지난 간격의 2배 뒤 (최소 7일, 30일이 넘으면 복습 끝).
 * 둘 다 못 맞히면 계산을 '연습 중'으로 되돌린다 (수업으로 다시 가르친다).
 */
export function applyReview(map: MasteryMap, objectiveId: string, rows: ItemRow[], now: Date): MasteryMap {
  const out = new Map(map);
  const m = out.get(objectiveId);
  if (!m) return out;
  const right = rows.filter((r) => r.verdict === "strong" || r.verdict === "weak").length;
  if (right === 0) {
    out.set(objectiveId, { ...m, calc: { level: "practicing", evidence: "confirmed" }, reviewDueAt: null, lastPracticedAt: now.toISOString() });
    return out;
  }
  const last = m.lastPracticedAt ? new Date(m.lastPracticedAt).getTime() : now.getTime() - REVIEW_AFTER_DAYS * DAY;
  const days = Math.max(7, Math.round((2 * (now.getTime() - last)) / DAY));
  out.set(objectiveId, { ...m, lastPracticedAt: now.toISOString(), reviewDueAt: days > MAX_REVIEW_DAYS ? null : addDays(now, days) });
  return out;
}
