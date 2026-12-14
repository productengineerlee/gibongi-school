/**
 * AI 튜터 수업 진행 (대본 재생). 화면과 서버가 함께 쓴다 (비밀 없음: 대본의 '해 보기' 답은 가르치는 단계의 것).
 * 설계 원본: plan/ai-tutor-concept.md 05장(수업 흐름)·06장(생각 말하기 사다리)·09장(감정 규칙).
 *
 * - 대본 한 편을 '단계(beat)' 목록으로 펼친다: 지난 내용 → 목표 → 이야기 → 해 보기 → 생각 고르기 → 다른 방법
 *   → 자룡이 실수 고쳐 주기 → 혼자 해 보기 퀴즈 → 마무리. 맨 앞에는 복습·빠른 확인 문제(warmup)가 올 수 있다.
 * - warmup·quiz 단계는 문제 여러 개를 담는 칸이다. 문제를 고르고 채점하는 것은 lib/tutor/quiz.ts (서버).
 * - 수업이 없는 날의 '복습 놀이'는 인사 → warmup 만 (practiceBeats).
 * - 도전 문제 (lib/tutor/challenge.ts): 도전 문제가 있는 목표의 수업은 퀴즈 뒤에 '도전해 볼래?'(bonus_ask)와
 *   도전 문제 칸(bonus)을 둔다. 퀴즈를 빠르게 통과한 날만 묻고, 아니면 건너뛴다.
 *   선행 상한에 닿았거나 다 배운 날의 '도전 놀이'는 인사 → 도전 문제 칸 (challengeBeats). 진도에는 반영하지 않는다.
 * - 아이 답의 판정과 다음 단계로 갈지는 서버(app/tutor/lesson-actions.ts)가 judgeBeat로 정하고 기록한다.
 *   화면은 서버가 돌려준 말과 위치만 따른다.
 * - '틀렸어'라고 말하지 않는다. 두 번째에도 어려우면 같이 보며 답을 보여 주고 넘어간다 (가르치는 단계라 괜찮다).
 */

import { josa, type Scene } from "./diagnosis";
import type { LessonKind } from "./progression";
import type { LessonOutcome } from "./quiz";
import type { ChallengeOutcome } from "./challenge";
import type { EndReason, Mood } from "./feelings";
import { sceneData, type Script } from "./script";

type Step = Script["steps"][number];

export type Beat =
  | { key: "goal"; kind: "goal"; say: string }
  | { key: "story"; kind: "story"; lines: string[]; scene: Scene | null }
  | { key: string; kind: "step"; step: Step; scene: Scene | null }
  | { key: "think"; kind: "think"; think: Script["think"] }
  | { key: "other_ways"; kind: "other_ways"; ways: Script["otherWays"] }
  | { key: "doubt"; kind: "doubt"; doubt: Script["doubt"]; scene: Scene | null; countAnswer: string | null }
  | { key: "closing"; kind: "closing"; closing: Script["closing"]; scene: Scene | null; proud: string }
  /** 복습·빠른 확인 문제 칸 */
  | { key: "warmup"; kind: "items" }
  /** 혼자 해 보기 퀴즈 칸 */
  | { key: "quiz"; kind: "quiz" }
  /** 수업 끝 보너스: 도전 문제를 해 볼지 묻기 */
  | { key: "bonus_ask"; kind: "bonus_ask" }
  /** 도전 문제 칸 (수업 끝 보너스·도전 놀이) */
  | { key: "bonus"; kind: "bonus" };

/** 수업 종류 + 복습 놀이 + 도전 놀이 */
export type PlayKind = LessonKind | "practice" | "challenge";

/** 대본으로 하는 수업인지 (복습 놀이·도전 놀이가 아님). 진도·배운 목표는 이 수업만 센다 */
export const isScriptKind = (k: PlayKind): k is LessonKind => k !== "practice" && k !== "challenge";

export const PRACTICE_HELLO = "오늘은 배운 걸로 놀이하자! 자룡이가 문제를 낼게. 천천히 생각해 봐.";
export const PRACTICE_BYE = "오늘 놀이 끝! 끝까지 정말 잘했어. 내일 또 만나!";

/** 복습 놀이: 인사 → 문제들 */
export function practiceBeats(): Beat[] {
  return [
    { key: "goal", kind: "goal", say: PRACTICE_HELLO },
    { key: "warmup", kind: "items" },
  ];
}

export const CHALLENGE_HELLO = "와, 정말 많이 배웠구나! 오늘은 어려운 도전 문제를 풀어 보자. 틀려도 괜찮아, 깊이 생각하는 게 멋진 거야.";
export const CHALLENGE_BYE = "오늘 도전 놀이 끝! 어려운 문제를 끝까지 생각했어. 내일 또 만나!";
/** 수업 끝 보너스를 물을 때 */
export const BONUS_ASK = "오늘 목표를 척척 해냈어! 조금 더 어려운 도전 문제 해 볼래? 안 해도 괜찮아.";
export const BONUS_YES = "도전할래!";
export const BONUS_NO = "다음에 할래";

/** 도전 놀이: 인사 → 도전 문제들 */
export function challengeBeats(): Beat[] {
  return [
    { key: "goal", kind: "goal", say: CHALLENGE_HELLO },
    { key: "bonus", kind: "bonus" },
  ];
}

export type BeatKind = Beat["kind"];

/** 자룡이 실수 고쳐 주기의 두 부분: 맞아/틀려 고르기 → (세는 그림이면) 바른 수 */
export type DoubtPart = "claim" | "count";

export type Blocks = { warmup: boolean; quiz: boolean; bonus?: boolean };

/**
 * 수업 종류별로 펼친다. 다시 배우기는 이야기·다른 방법을 빼고, 빠른 확인은 생각 말하기와 실수 고쳐 주기만.
 * blocks.warmup: 수업 시작 문제가 있으면 맨 앞에. blocks.quiz: 퀴즈 문제 틀이 있으면 마무리 앞에.
 * blocks.bonus: 도전 문제가 있는 목표면 퀴즈 뒤에 '도전해 볼래?'와 도전 문제 칸.
 */
export function lessonBeats(script: Script, kind: LessonKind, blocks: Blocks = { warmup: false, quiz: false }): Beat[] {
  const step = (prefix: "review" | "steps") => (s: Step, i: number): Beat => ({ key: `${prefix}.${i}`, kind: "step", step: s, scene: sceneData(s.scene) });
  const doubtScene = sceneData(script.doubt.scene);
  const countAnswer =
    script.doubt.scene.kind === "objects" && /^\d+$/.test(script.doubt.wrongClaim.trim()) && Number(script.doubt.wrongClaim) !== script.doubt.scene.a
      ? String(script.doubt.scene.a)
      : null;

  const goal: Beat = { key: "goal", kind: "goal", say: script.goal };
  const story: Beat = { key: "story", kind: "story", lines: script.story.lines, scene: sceneData(script.story.scene) };
  const think: Beat = { key: "think", kind: "think", think: script.think };
  const ways: Beat[] = script.otherWays.length ? [{ key: "other_ways", kind: "other_ways", ways: script.otherWays }] : [];
  const doubt: Beat = { key: "doubt", kind: "doubt", doubt: script.doubt, scene: doubtScene, countAnswer };
  const closing: Beat = { key: "closing", kind: "closing", closing: script.closing, scene: sceneData(script.closing.scene), proud: script.feelings.proud };
  const review = script.review.map(step("review"));
  const steps = script.steps.map(step("steps"));

  const warmup: Beat[] = blocks.warmup ? [{ key: "warmup", kind: "items" }] : [];
  const quiz: Beat[] = blocks.quiz
    ? [{ key: "quiz", kind: "quiz" }, ...(blocks.bonus ? ([{ key: "bonus_ask", kind: "bonus_ask" }, { key: "bonus", kind: "bonus" }] as Beat[]) : [])]
    : [];

  switch (kind) {
    case "quick_check":
      return [...warmup, goal, think, doubt, ...quiz, closing];
    case "relearn":
      return [...warmup, ...review, goal, ...steps, think, doubt, ...quiz, closing];
    default:
      return [...warmup, ...review, goal, story, ...steps, think, ...ways, doubt, ...quiz, closing];
  }
}

/** 이 단계에서 자룡이가 처음 하는 말 (문제 칸은 그 문제의 말) */
export function beatLine(beat: Beat, part: DoubtPart | null, itemSay: string | null): string {
  switch (beat.kind) {
    case "items":
    case "quiz":
    case "bonus":
      return itemSay ?? "";
    case "bonus_ask":
      return BONUS_ASK;
    case "goal":
      return beat.say;
    case "story":
      return beat.lines.join(" ");
    case "step":
      return beat.step.say;
    case "think":
      return beat.think.question;
    case "other_ways":
      return "또 다른 방법도 있을까? 하나 골라 봐.";
    case "doubt":
      return part === "count" ? "그럼 몇 개일까? 하나씩 눌러서 세어 봐." : beat.doubt.say;
    case "closing":
      return beat.closing.say;
  }
}

/** 마무리 단계 번호 (없으면 -1: 복습 놀이) */
export const closingAt = (beats: Beat[]) => beats.findIndex((b) => b.kind === "closing");

/** 문제 칸인지 (warmup·quiz·bonus) */
export const isItemBeat = (b: Beat): b is Extract<Beat, { kind: "items" | "quiz" | "bonus" }> => b.kind === "items" || b.kind === "quiz" || b.kind === "bonus";

/** 수업 끝 보너스 묻기 다음, 도전 문제 칸 뒤의 단계 번호 (보너스를 건너뛸 때) */
export function afterBonus(beats: Beat[], at: number): number {
  let i = at;
  while (beats[i]?.kind === "bonus_ask" || beats[i]?.kind === "bonus") i += 1;
  return i;
}

// ───────────────────────── 판정 ─────────────────────────

export type BeatInput = {
  /** 고른 보기·누른 숫자. '모르겠어'·'다음'은 null */
  given: string | null;
  /** 자룡이 말이 끝난 뒤부터 걸린 초 */
  seconds: number;
  /** 그림을 눌러 센 수 (세기 그림일 때) */
  taps?: number;
};

export type OutcomeResult =
  /** 맞음 */
  | "right"
  /** 아직: 같은 단계에 머문다 */
  | "not_yet"
  /** 두 번째에도 어려워서 같이 보며 답을 보여 주고 넘어감 */
  | "shown"
  /** 판정 없는 단계 (듣기·다음) */
  | "ok"
  /** 실수 고쳐 주기: '틀려'를 골랐으니 바른 수를 물어본다 */
  | "ask_count";

export type TraceKind = "step" | "think" | "other_way" | "doubt";

export type Outcome = {
  result: OutcomeResult;
  /** 자룡이가 할 말 (빈 문자열이면 말 없이 넘어감) */
  line: string;
  /** 다음 단계로 가는지 */
  advance: boolean;
  /** 생각 기록으로 남길 것 (없으면 null) */
  trace: { kind: TraceKind; chosen: string | null; sound: boolean | null; ladderLevel: number | null } | null;
};

const norm = (s: string) => s.trim().replace(/\s+/g, " ");
const isNum = (s: string) => /^\d+$/.test(s.trim());

function same(given: string | null, answer: string): boolean {
  if (given === null) return false;
  if (isNum(answer)) return isNum(given) && Number(given) === Number(answer);
  return norm(given) === norm(answer);
}

/** 같이 보며 답 보여 주기 */
function showAnswer(answer: string): string {
  const a = answer.trim();
  return isNum(a) ? `괜찮아, 같이 보자. 답은 ${josa(a, "이야", "야")}.` : `괜찮아, 같이 보자. 이렇게 하면 돼: '${a}'.`;
}

const NOT_YET_COUNT = "거의 다 왔어! 하나씩 눌러서 천천히 다시 세어 볼까?";

/**
 * 아이 답 판정. tries = 이 단계(부분)에서 이미 '아직'이었던 횟수.
 * 화면이 보낸 답만 보고, 정답은 대본에서 서버가 다시 꺼낸다.
 */
export function judgeBeat(beat: Beat, input: BeatInput, tries: number, part: DoubtPart = "claim"): Outcome {
  const ok = (line = ""): Outcome => ({ result: "ok", line, advance: true, trace: null });
  switch (beat.kind) {
    case "goal":
    case "story":
    // 문제 칸은 lib/tutor/quiz.ts가 판정한다
    case "items":
    case "quiz":
    case "bonus":
      return ok();

    // 도전할지는 아이가 고른다 (다음에 해도 괜찮다). 건너뛰기는 서버가 한다
    case "bonus_ask":
      return input.given === BONUS_YES ? { result: "right", line: "좋아, 같이 도전해 보자!", advance: true, trace: null } : ok("좋아, 다음에 같이 도전하자!");

    case "step": {
      const s = beat.step;
      if (s.action === "watch") return ok();
      const trace = { kind: "step" as const, chosen: input.given, sound: null, ladderLevel: null };
      if (same(input.given, s.answer)) return { result: "right", line: s.ifRight, advance: true, trace };
      if (tries < 1) return { result: "not_yet", line: s.ifNotYet || NOT_YET_COUNT, advance: false, trace };
      return { result: "shown", line: showAnswer(s.answer), advance: true, trace };
    }

    case "think": {
      const choice = beat.think.choices.find((c) => norm(c.label) === norm(input.given ?? ""));
      const trace = { kind: "think" as const, chosen: choice?.label ?? input.given, sound: choice ? choice.sound : null, ladderLevel: choice ? 1 : null };
      if (choice?.sound) return { result: "right", line: `좋은 생각이야! 자룡이도 비슷하게 생각해. ${beat.think.modelAnswer}`, advance: true, trace };
      if (tries < 1) return { result: "not_yet", line: "그렇게 생각할 수도 있겠다. 다른 생각도 하나 골라 볼까?", advance: false, trace };
      return { result: "shown", line: `자룡이 생각을 들려줄게. ${beat.think.modelAnswer}`, advance: true, trace };
    }

    case "other_ways": {
      const way = beat.ways.find((w) => norm(w.name) === norm(input.given ?? ""));
      const trace = { kind: "other_way" as const, chosen: way?.name ?? null, sound: way ? true : null, ladderLevel: null };
      if (way) return { result: "right", line: way.say, advance: true, trace };
      const names = beat.ways.map((w) => `'${w.name}'`).join(", ");
      return { result: "shown", line: `이런 방법도 있어! ${names}. 다음에 같이 해 보자.`, advance: true, trace };
    }

    case "doubt": {
      const fix = beat.doubt.fix;
      if (part === "count") {
        const trace = { kind: "doubt" as const, chosen: input.given, sound: null, ladderLevel: null };
        if (beat.countAnswer && same(input.given, beat.countAnswer)) return { result: "right", line: fix, advance: true, trace };
        if (tries < 1) return { result: "not_yet", line: NOT_YET_COUNT, advance: false, trace };
        return { result: "shown", line: fix, advance: true, trace };
      }
      // 대본의 자룡이 실수는 늘 틀린 말이다: '틀려'가 이치에 맞는 생각
      const saysWrong = input.given === "틀려";
      const trace = { kind: "doubt" as const, chosen: input.given, sound: input.given === null ? null : saysWrong, ladderLevel: input.given === null ? null : 1 };
      if (saysWrong) {
        if (beat.countAnswer) return { result: "ask_count", line: "고마워! 뭔가 이상하지?", advance: false, trace };
        return { result: "right", line: fix, advance: true, trace };
      }
      if (tries < 1) return { result: "not_yet", line: "정말 그럴까? 그림을 하나씩 눌러 세어 보고 다시 골라 볼래?", advance: false, trace };
      return { result: "shown", line: `자룡이가 다시 해 볼게. ${fix}`, advance: true, trace };
    }

    case "closing": {
      const answer = beat.closing.answer.trim();
      // 숫자 답이 아니면 '다 했어'만 누른다
      if (!isNum(answer)) return ok(beat.proud);
      const trace = { kind: "step" as const, chosen: input.given, sound: null, ladderLevel: null };
      if (same(input.given, answer)) return { result: "right", line: beat.proud, advance: true, trace };
      if (tries < 1) return { result: "not_yet", line: NOT_YET_COUNT, advance: false, trace };
      return { result: "shown", line: `${showAnswer(answer)} ${beat.proud}`, advance: true, trace };
    }
  }
}

/** 단계 안의 '아직' 횟수를 세는 열쇠 (실수 고쳐 주기는 부분마다 따로) */
export function triesKey(beat: Beat, part: DoubtPart | null): string {
  return beat.kind === "doubt" ? `doubt:${part ?? "claim"}` : beat.key;
}

/** 서버가 tutor_lessons.state에 두는 진행 위치 */
export type LessonState = {
  /** 지금 단계 번호 (beats.length면 끝) */
  at: number;
  /** 실수 고쳐 주기의 지금 부분 */
  part: DoubtPart | null;
  /** 단계별 '아직' 횟수 */
  tries: Record<string, number>;
  /** 관리자 미리보기 (진도·보고서에 쓰지 않는다) */
  preview?: boolean;
  /** 수업 시작 문제가 있는지 / 퀴즈가 있는지 (단계 목록을 늘 같게 펼치려고 시작할 때 정해 둔다) */
  warmup?: boolean;
  quiz?: boolean;
  /** 문제 칸에 있을 때 지금 문제 번호(tutor_lesson_items.idx)와 받은 힌트 단계. guess: AI가 추정한 오개념 (기록용) */
  item?: { idx: number; hint: number; guess?: string | null } | null;
  /** 대본 단계에서 맞는 생각을 고른 횟수 (생각 고르기·자룡이 실수 찾기) */
  sound?: number;
  /** 퀴즈를 마쳤을 때의 결과 (학습목표는 그때 바로 갱신한다) */
  outcome?: LessonOutcome | null;
  /** 도전 문제 칸이 있는지 (수업 끝 보너스) */
  bonus?: boolean;
  /** 퀴즈를 마쳤을 때 정한 보너스 도전 문제 수 (0이면 묻지 않고 건너뛴다) */
  bonusCount?: number;
  /** 도전 문제를 마쳤을 때의 결과 (진도에는 쓰지 않는다) */
  challenge?: ChallengeOutcome | null;
  /** 지친 신호 (lib/tutor/feelings.ts) */
  mood?: Mood;
  /** 쉬기를 물어보고 답을 기다리는 중 */
  rest?: boolean;
  /** 시간이 되거나 그만하기로 해서 마무리 문제로 건너뛰었을 때, 다음에 이어 할 자리 */
  resume?: { at: number; part: DoubtPart | null; item: { idx: number; hint: number } | null } | null;
  /** 왜 일찍 마무리하는지 */
  endReason?: EndReason | null;
};

export function freshState(preview = false, blocks: Blocks = { warmup: false, quiz: false }): LessonState {
  return {
    at: 0,
    part: null,
    tries: {},
    ...(preview ? { preview: true } : {}),
    warmup: blocks.warmup,
    quiz: blocks.quiz,
    ...(blocks.bonus ? { bonus: true } : {}),
    item: null,
    sound: 0,
    outcome: null,
  };
}

/** 판정 뒤 다음 상태 */
export function nextState(state: LessonState, beat: Beat, outcome: Outcome): LessonState {
  const key = triesKey(beat, state.part);
  if (outcome.advance) return { ...state, at: state.at + 1, part: null };
  if (outcome.result === "ask_count") return { ...state, part: "count" };
  return { ...state, tries: { ...state.tries, [key]: (state.tries[key] ?? 0) + 1 } };
}
