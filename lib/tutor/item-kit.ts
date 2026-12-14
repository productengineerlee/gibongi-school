/**
 * 수업 퀴즈 문제 틀의 공용 모양과 도움 함수. 학습목표별 문제 은행(items.ts, bank-1.ts …)이 같이 쓴다.
 * 설계는 items.ts 머리말을 본다.
 */

import { josa, type ItemFormat, type Rand, type Scene, type ShapeKind, type Thing } from "./diagnosis";

// ───────────────────────── 모양 ─────────────────────────

export type ItemKind = "calc" | "story" | "think";
export type ItemLevel = 1 | 2 | 3;
/** 힌트 사다리: L1 다시 보기·격려, L2 방법 알려 주기, L3 작게 나누기, L4 빈칸만 남기기 */
export type Hints = [string, string, string, string];

export type QuizItem = {
  /** "0-1-1/calc", "0-1-1/story", "0-1-1/think0" … */
  templateId: string;
  objectiveId: string;
  kind: ItemKind;
  level: ItemLevel;
  target: "calc" | "think";
  format: ItemFormat;
  /** 자룡이가 소리로 읽어 주는 말 */
  say: string;
  /** 짧은 글 모드에서 보여 줄 문장 */
  text: string;
  scene: Scene | null;
  /** 고르기 보기. 없으면 숫자 입력 */
  choices: string[] | null;
  /** 정답 (서버만) */
  answer: string;
  /** 알려진 실수 답 → 오개념 번호 (서버만) */
  traps: Record<string, string>;
  /** 이 시간(초) 안에 맞히면 '빠름'. 자룡이 말이 끝난 뒤부터 */
  fastSeconds: number;
  /** 힌트 사다리 (서버가 한 단계씩 내준다) */
  hints: Hints;
  /** L4 뒤에 보여 줄 정답과 풀이 (서버만, 마지막에) */
  reveal: string;
};

export type PublicQuizItem = Omit<QuizItem, "answer" | "traps" | "hints" | "reveal">;

export function publicQuizItem(item: QuizItem): PublicQuizItem {
  const rest: Partial<QuizItem> = { ...item };
  delete rest.answer;
  delete rest.traps;
  delete rest.hints;
  delete rest.reveal;
  return rest as PublicQuizItem;
}

export type Draft = Omit<QuizItem, "templateId" | "objectiveId" | "kind" | "level" | "target">;
export type Gen = (r: Rand, level: ItemLevel) => Draft;
export type Bank = { calc: Gen; story: Gen; think: ((r: Rand) => Draft)[] };

// ───────────────────────── 도움 함수 ─────────────────────────

export const FAST_CHOOSE = 8;
export const FAST_MANIPULATE = 15;
export const FAST_STORY = 20;

export const YES = "맞아";
export const NO = "틀려";

export const THINGS: Thing[] = ["사과", "별", "쿠키", "구슬", "귤"];
export const FOOD: Thing[] = ["사과", "쿠키", "귤"];

/** 물건 셀 때 읽기 (하나, 둘 …) */
export const NATIVE = ["영", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 단위 앞 읽기 (한 개, 두 살 …) */
export const COUNTER = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 수 읽기 (일, 이 …) */
export const SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];
/** 순서 (1부터) */
export const ORD = ["", "첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째"];

export const SHAPE_NAME: Record<ShapeKind, string> = { circle: "동그라미", triangle: "세모", square: "네모" };
export const SHAPE_FEATURE: Record<ShapeKind, string> = {
  circle: "둥글고 뾰족한 곳이 하나도 없어",
  triangle: "뾰족한 곳이 3개, 곧은 선이 3개야",
  square: "뾰족한 곳이 4개, 곧은 선이 4개야",
};

export const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export function shuffled<T>(r: Rand, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const byLevel = <T,>(level: ItemLevel, one: T, two: T, three: T): T => (level === 1 ? one : level === 2 ? two : three);

/** 1부터 n까지 "1, 2, 3" (n이 0이면 빈 문자열) */
export const digits = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => String(from + i)).join(", ");
/** "하나, 둘, 셋" */
/** 숫자 + (으)로: 받침이 ㄹ(1·7·8)이면 '로' */
export const ro = (n: number) => `${n}${"036".includes(String(n).slice(-1)) ? "으로" : "로"}`;
export const words = (n: number) => NATIVE.slice(1, n + 1).join(", ");
/** '셋'이 처럼 따옴표 친 말 + 조사 */
export const quoted = (w: string, withBatchim: string, withoutBatchim: string) => `'${w}'${josa(w, withBatchim, withoutBatchim).slice(w.length)}`;

/** 숫자 보기 3개: 정답 + 함정 답 + 채움. lo~hi 밖은 버린다 */
export function numChoices(r: Rand, answer: number, extras: number[], lo: number, hi: number): string[] {
  const set = new Set<number>([answer]);
  for (const x of [...extras, answer + 1, answer - 1, answer + 2, answer - 2]) {
    if (set.size >= 3) break;
    if (x >= lo && x <= hi) set.add(x);
  }
  return shuffled(r, [...set]).map(String);
}

/** 세기 문항의 오개념 함정: a = 하나 빠뜨림, b = 두 번 셈 (목표의 오개념 순서가 이와 같을 때만) */
export function countTraps(objectiveId: string, n: number): Record<string, string> {
  return { [String(n - 1)]: `${objectiveId}:a`, [String(n + 1)]: `${objectiveId}:b` };
}

/** 세기 힌트 (물건 그림을 눌러 셀 수 있을 때) */
export function countHints(thing: Thing, n: number): Hints {
  const half = Math.max(1, Math.floor(n / 2));
  return [
    `괜찮아, 천천히 다시 볼까? ${josa(thing, "을", "를")} 하나도 빠뜨리지 않았는지 살펴봐.`,
    `${josa(thing, "을", "를")} 하나씩 누르면서 소리 내어 세어 봐. 누른 건 색이 바뀌어서 두 번 세지 않게 돼.`,
    `먼저 왼쪽부터 ${half}개만 눌러 볼까? 그다음 남은 것을 이어서 세어 봐.`,
    `"${digits(1, n - 1)}, □" 마지막으로 누른 ${thing}에서 말한 수가 답이야.`,
  ];
}

/** 자룡이 실수 찾기: 절반은 맞게, 절반은 틀리게 말한다 */
export function mistake(
  r: Rand,
  o: { scene: Scene | null; intro: string; right: string; wrong: string; check: string; revealRight: string; revealWrong: string; question?: string },
): Draft {
  const correct = r() < 0.5;
  const claim = correct ? o.right : o.wrong;
  return {
    format: "mistake",
    say: `${o.intro} ${claim} ${o.question ?? "자룡이 말이 맞을까?"}`,
    text: `${claim} 맞을까?`,
    scene: o.scene,
    choices: [YES, NO],
    answer: correct ? YES : NO,
    traps: {},
    fastSeconds: FAST_STORY,
    hints: [
      "괜찮아, 자룡이 말을 다시 천천히 들어 볼까?",
      `자룡이 말이 맞는지 알려면 ${o.check}`,
      "자룡이가 말한 답만 따로 떠올려 봐. 네가 생각한 답과 같아?",
      "네 답과 자룡이 답이 같은지 다른지만 보면 돼.",
    ],
    reveal: correct ? o.revealRight : o.revealWrong,
  };
}

/** 방법 고르기: 보기 2개, 이치에 맞지 않는 쪽은 오개념 함정 */
export function strategy(
  r: Rand,
  o: { scene: Scene | null; say: string; text: string; good: string; bad: string; trap: string | null; hints: Hints; reveal: string },
): Draft {
  return {
    format: "strategy",
    say: o.say,
    text: o.text,
    scene: o.scene,
    choices: shuffled(r, [o.good, o.bad]),
    answer: o.good,
    traps: o.trap ? { [o.bad]: o.trap } : {},
    fastSeconds: FAST_STORY,
    hints: o.hints,
    reveal: o.reveal,
  };
}

export const SIDE = { left: "왼쪽", right: "오른쪽" } as const;
export type Side = keyof typeof SIDE;
export const other = (s: Side): Side => (s === "left" ? "right" : "left");

/** 두 묶음 비교 장면: few/many, 넓게 퍼진 쪽 */
export function groupsScene(thing: Thing, fewSide: Side, few: number, many: number, spread: Side): Scene {
  return { kind: "groups", thing, left: fewSide === "left" ? few : many, right: fewSide === "left" ? many : few, spread };
}

export const compareHints = (few: number, many: number): Hints => [
  "괜찮아, 두 쪽을 천천히 다시 볼까?",
  "양쪽에서 하나씩 짝을 지어 봐. 짝이 없이 남는 것이 있는 쪽이 더 많아.",
  "한쪽 하나와 다른 쪽 하나를 손가락으로 짚어 짝지어 볼까? 또 하나, 또 하나…",
  many - few === 1 ? "짝을 다 지었을 때 하나가 남는 쪽을 골라." : "짝을 다 지었을 때 남는 것이 있는 쪽을 골라.",
];

export function thingsHint(t: Thing): string {
  return `${josa(t, "이", "가")} 있는 곳까지`;
}
