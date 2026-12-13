/**
 * AI 튜터 수업 퀴즈: 학습목표별 문제 틀, 힌트 사다리 말, 채점, 정답 새어 나감 검사.
 * 설계 원본: plan/ai-tutor-concept.md 05장(힌트 사다리)·06장(듣는 이야기 문제),
 *           plan/ai-tutor-curriculum.md 03장(완료 기준)·8-3(판정).
 *
 * - 같은 틀·같은 난이도·같은 씨앗이면 같은 문제다. tutor_lesson_items에는 template_id·level·item_seed만 두고
 *   정답은 저장하지 않는다 (필요하면 다시 만든다).
 * - 난이도: 1 = 작은 수·보기 고르기, 2 = 숫자 누르기·넓은 범위, 3 = 헷갈리기 쉬운 모양(흩어짐·함정·그림 없음).
 * - 문제 종류: calc(계산) / story(듣는 이야기 문제, 계산 목표) / think(생각 목표: 방법 고르기·자룡이 실수 찾기).
 * - 힌트 사다리 L1~L4는 정답을 말하지 않는다 (규칙 시나리오에서 mentionsAnswer로 검사).
 *   L4까지 막히면 reveal(정답과 풀이)을 보여 주고, 같은 오개념의 문제를 나중에 다시 낸다.
 * - QuizItem에는 정답이 들어 있다. 화면에는 publicQuizItem()으로 뺀 것만 보낸다. AI도 채점하지 않는다.
 */

import { objectiveById } from "./curriculum";
import { josa, seededRand, type ItemFormat, type Rand, type Response, type Scene, type ShapeKind, type Thing, type Verdict } from "./diagnosis";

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

type Draft = Omit<QuizItem, "templateId" | "objectiveId" | "kind" | "level" | "target">;
type Gen = (r: Rand, level: ItemLevel) => Draft;
type Bank = { calc: Gen; story: Gen; think: ((r: Rand) => Draft)[] };

// ───────────────────────── 도움 함수 ─────────────────────────

const FAST_CHOOSE = 8;
const FAST_MANIPULATE = 15;
const FAST_STORY = 20;

const YES = "맞아";
const NO = "틀려";

const THINGS: Thing[] = ["사과", "별", "쿠키", "구슬", "귤"];
const FOOD: Thing[] = ["사과", "쿠키", "귤"];

/** 물건 셀 때 읽기 (하나, 둘 …) */
const NATIVE = ["영", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 단위 앞 읽기 (한 개, 두 살 …) */
const COUNTER = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 수 읽기 (일, 이 …) */
const SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];
/** 순서 (1부터) */
const ORD = ["", "첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째"];

const SHAPE_NAME: Record<ShapeKind, string> = { circle: "동그라미", triangle: "세모", square: "네모" };
const SHAPE_FEATURE: Record<ShapeKind, string> = {
  circle: "둥글고 뾰족한 곳이 하나도 없어",
  triangle: "뾰족한 곳이 3개, 곧은 선이 3개야",
  square: "뾰족한 곳이 4개, 곧은 선이 4개야",
};

const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
function shuffled<T>(r: Rand, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const byLevel = <T,>(level: ItemLevel, one: T, two: T, three: T): T => (level === 1 ? one : level === 2 ? two : three);

/** 1부터 n까지 "1, 2, 3" (n이 0이면 빈 문자열) */
const digits = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => String(from + i)).join(", ");
/** "하나, 둘, 셋" */
/** 숫자 + (으)로: 받침이 ㄹ(1·7·8)이면 '로' */
const ro = (n: number) => `${n}${"036".includes(String(n).slice(-1)) ? "으로" : "로"}`;
const words = (n: number) => NATIVE.slice(1, n + 1).join(", ");
/** '셋'이 처럼 따옴표 친 말 + 조사 */
const quoted = (w: string, withBatchim: string, withoutBatchim: string) => `'${w}'${josa(w, withBatchim, withoutBatchim).slice(w.length)}`;

/** 숫자 보기 3개: 정답 + 함정 답 + 채움. lo~hi 밖은 버린다 */
function numChoices(r: Rand, answer: number, extras: number[], lo: number, hi: number): string[] {
  const set = new Set<number>([answer]);
  for (const x of [...extras, answer + 1, answer - 1, answer + 2, answer - 2]) {
    if (set.size >= 3) break;
    if (x >= lo && x <= hi) set.add(x);
  }
  return shuffled(r, [...set]).map(String);
}

/** 세기 문항의 오개념 함정: a = 하나 빠뜨림, b = 두 번 셈 (목표의 오개념 순서가 이와 같을 때만) */
function countTraps(objectiveId: string, n: number): Record<string, string> {
  return { [String(n - 1)]: `${objectiveId}:a`, [String(n + 1)]: `${objectiveId}:b` };
}

/** 세기 힌트 (물건 그림을 눌러 셀 수 있을 때) */
function countHints(thing: Thing, n: number): Hints {
  const half = Math.max(1, Math.floor(n / 2));
  return [
    `괜찮아, 천천히 다시 볼까? ${josa(thing, "을", "를")} 하나도 빠뜨리지 않았는지 살펴봐.`,
    `${josa(thing, "을", "를")} 하나씩 누르면서 소리 내어 세어 봐. 누른 건 색이 바뀌어서 두 번 세지 않게 돼.`,
    `먼저 왼쪽부터 ${half}개만 눌러 볼까? 그다음 남은 것을 이어서 세어 봐.`,
    `"${digits(1, n - 1)}, □" 마지막으로 누른 ${thing}에서 말한 수가 답이야.`,
  ];
}

/** 자룡이 실수 찾기: 절반은 맞게, 절반은 틀리게 말한다 */
function mistake(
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
function strategy(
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

const SIDE = { left: "왼쪽", right: "오른쪽" } as const;
type Side = keyof typeof SIDE;
const other = (s: Side): Side => (s === "left" ? "right" : "left");

/** 두 묶음 비교 장면: few/many, 넓게 퍼진 쪽 */
function groupsScene(thing: Thing, fewSide: Side, few: number, many: number, spread: Side): Scene {
  return { kind: "groups", thing, left: fewSide === "left" ? few : many, right: fewSide === "left" ? many : few, spread };
}

const compareHints = (few: number, many: number): Hints => [
  "괜찮아, 두 쪽을 천천히 다시 볼까?",
  "양쪽에서 하나씩 짝을 지어 봐. 짝이 없이 남는 것이 있는 쪽이 더 많아.",
  "한쪽 하나와 다른 쪽 하나를 손가락으로 짚어 짝지어 볼까? 또 하나, 또 하나…",
  many - few === 1 ? "짝을 다 지었을 때 하나가 남는 쪽을 골라." : "짝을 다 지었을 때 남는 것이 있는 쪽을 골라.",
];

// ───────────────────────── 학습목표별 문제 틀 ─────────────────────────

export const BANKS: Record<string, Bank> = {
  // ── 0-1-1 5개까지 하나씩 세기 (오개념 a 빠뜨림, b 두 번 셈, c 순서 뒤섞임) ──
  "0-1-1": {
    calc: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 2, 3), int(r, 3, 5), int(r, 4, 5));
      const thing = pick(r, THINGS);
      return {
        format: "count",
        say: `${josa(thing, "이", "가")} 모두 몇 개일까? 눌러서 세어 봐도 좋아.`,
        text: `${josa(thing, "은", "는")} 모두 몇 개?`,
        scene: { kind: "objects", thing, count: n, layout: lv === 3 ? "scattered" : "row" },
        choices: lv === 1 ? numChoices(r, n, [n - 1, n + 1], 1, 5) : null,
        answer: String(n),
        traps: countTraps("0-1-1", n),
        fastSeconds: FAST_MANIPULATE,
        hints: countHints(thing, n),
        reveal: `하나씩 세면 ${digits(1, n)}. 그래서 ${thing} ${n}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 2, 3), int(r, 3, 5), int(r, 4, 5));
      const thing = pick(r, FOOD);
      return {
        format: "story",
        say: `자룡이가 친구들이랑 나눠 먹으려고 ${josa(thing, "을", "를")} 꺼냈어. 하나도 빠뜨리지 말고 세어 줄래? ${josa(thing, "은", "는")} 모두 몇 개야?`,
        text: `나눠 먹을 ${thing}, 모두 몇 개?`,
        scene: { kind: "objects", thing, count: n, layout: lv === 3 ? "scattered" : "row" },
        choices: lv === 1 ? numChoices(r, n, [n - 1, n + 1], 1, 5) : null,
        answer: String(n),
        traps: countTraps("0-1-1", n),
        fastSeconds: FAST_STORY,
        hints: countHints(thing, n),
        reveal: `하나씩 세면 ${digits(1, n)}. 그래서 ${thing} ${n}개를 나눠 먹을 수 있어.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 3, 4); // 틀린 말(n+1)도 5를 넘지 않게
        const thing = pick(r, THINGS);
        return mistake(r, {
          scene: { kind: "objects", thing, count: n, layout: "scattered" },
          intro: `자룡이가 ${josa(thing, "을", "를")} 세었어.`,
          right: `"${n}개야!"`,
          wrong: `"${n + 1}개야!"`,
          check: "네가 직접 하나씩 눌러 세어 보면 돼.",
          revealRight: `하나씩 세면 ${n}개야. 자룡이가 잘 셌어.`,
          revealWrong: `하나씩 세면 ${n}개야. 자룡이는 하나를 두 번 세서 ${n + 1}개라고 했어.`,
        });
      },
      (r) => {
        const n = int(r, 4, 5);
        const thing = pick(r, THINGS);
        return strategy(r, {
          scene: { kind: "objects", thing, count: n, layout: "scattered" },
          say: `${josa(thing, "이", "가")} 흩어져 있어. 센 것과 안 센 것을 어떻게 구분할까?`,
          text: "센 것과 안 센 것, 어떻게 구분할까?",
          good: "센 것은 눌러서 표시해요",
          bad: "아무거나 빨리 세요",
          trap: "0-1-1:a",
          hints: [
            "흩어져 있으면 헷갈리지? 괜찮아, 다시 생각해 보자.",
            "한 번 센 것을 또 세지 않으려면 어떻게 하면 좋을까?",
            "센 것과 안 센 것이 눈으로 보이면 어떨까?",
            "센 것이 달라 보이게 하는 방법을 골라.",
          ],
          reveal: "센 것을 눌러서 표시하면 빠뜨리지도 않고 두 번 세지도 않아.",
        });
      },
    ],
  },

  // ── 0-1-2 1~5 숫자와 양 연결 (오개념 a '몇 개야?'에 처음부터 다시 셈) ──
  "0-1-2": {
    calc: (r, lv): Draft => {
      const thing = pick(r, THINGS);
      if (lv === 3) {
        const n = int(r, 3, 5);
        return {
          format: "number",
          say: `자룡이가 ${josa(thing, "을", "를")} "${words(n)}" 하고 셌어. ${josa(thing, "은", "는")} 모두 몇 개일까?`,
          text: `"${words(n)}" 하고 셌어. 모두 몇 개?`,
          scene: { kind: "objects", thing, count: n, layout: "row" },
          choices: null,
          answer: String(n),
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 자룡이가 센 소리를 다시 들어 볼까?",
            "세다가 마지막에 말한 수가 모두의 개수야. 처음부터 다시 세지 않아도 돼.",
            "자룡이가 맨 마지막에 한 말만 떠올려 봐.",
            `"${words(n - 1)}, 그리고…" 그다음에 자룡이가 한 말을 숫자로 눌러.`,
          ],
          reveal: `마지막에 "${NATIVE[n]}" 하고 셌으니까 모두 ${n}개야.`,
        };
      }
      const n = lv === 1 ? int(r, 1, 3) : int(r, 2, 5);
      const otherN = lv === 1 ? n + 2 : n === 5 ? 4 : n + 1;
      const side = pick(r, ["left", "right"] as const);
      return {
        format: "choose",
        say: `${thing} ${n}개가 있는 쪽은 어느 쪽일까?`,
        text: `${n}개인 쪽은?`,
        scene: { kind: "groups", thing, left: side === "left" ? n : otherN, right: side === "left" ? otherN : n, spread: pick(r, ["left", "right"] as const) },
        choices: ["왼쪽", "오른쪽"],
        answer: SIDE[side],
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 두 쪽을 천천히 다시 볼까?",
          "한쪽씩 세어 봐. 세다가 마지막에 말한 수가 그쪽의 개수야.",
          "먼저 한쪽만 세어 볼까? 몇 개야?",
          `두 쪽 중에서 ${n}개인 쪽을 손가락으로 가리켜 봐.`,
        ],
        reveal: `${SIDE[side]}에 ${n}개, ${SIDE[other(side)]}에 ${otherN}개가 있어.`,
      };
    },
    story: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 2, 3), int(r, 3, 4), int(r, 4, 5));
      const thing = pick(r, FOOD);
      return {
        format: "story",
        say: `자룡이가 바구니에 ${josa(thing, "을", "를")} 넣으면서 "${words(n)}" 하고 셌어. 바구니에 ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `바구니에 넣으며 "${words(n)}". 모두 몇 개?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, n, [1, n - 1], 1, 5) : null,
        answer: String(n),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "하나씩 넣을 때마다 센 거야. 마지막에 말한 수가 바구니에 든 개수야.",
          "자룡이가 맨 마지막에 한 말만 떠올려 봐.",
          `"${words(n - 1)}, 그리고…" 그다음 말이 몇이었는지 생각해 봐.`,
        ],
        reveal: `마지막에 "${NATIVE[n]}" 하고 셌으니까 바구니에 ${thing} ${n}개가 있어.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 3, 5);
        const thing = pick(r, THINGS);
        return strategy(r, {
          scene: { kind: "objects", thing, count: n, layout: "row" },
          say: `자룡이가 ${josa(thing, "을", "를")} "${words(n)}" 하고 셌어. "모두 몇 개야?" 하고 물으면 어떻게 할까?`,
          text: "모두 몇 개야? 어떻게 할까?",
          good: `마지막에 센 수를 말해요`,
          bad: "처음부터 다시 세어요",
          trap: "0-1-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 자룡이는 벌써 다 셌어.",
            "다 센 다음에 또 셀 필요가 있을까?",
            "세다가 마지막에 한 말이 무엇을 알려 주는지 생각해 봐.",
            "이미 센 것으로 바로 답하는 방법을 골라.",
          ],
          reveal: `마지막에 센 ${quoted(NATIVE[n], "이", "가")} 모두의 개수야. 다시 세지 않아도 ${n}개라고 말할 수 있어.`,
        });
      },
      (r) => {
        const n = int(r, 3, 5);
        const thing = pick(r, THINGS);
        return mistake(r, {
          scene: { kind: "objects", thing, count: n, layout: "row" },
          intro: `자룡이가 ${josa(thing, "을", "를")} "${words(n)}" 하고 셌어. 모두 몇 개냐고 물었더니`,
          right: `"마지막에 '${NATIVE[n]}' 했으니까 ${n}개야!"`,
          wrong: `"처음에 '하나' 했으니까 1개야!"`,
          check: "세다가 마지막에 한 말과 처음에 한 말 중에서 어느 것이 모두의 개수인지 생각해 봐.",
          revealRight: `마지막에 센 수가 모두의 개수야. 그래서 ${n}개, 자룡이 말이 맞아.`,
          revealWrong: `처음에 한 말이 아니라 마지막에 센 수가 모두의 개수야. 그래서 ${n}개야.`,
        });
      },
    ],
  },

  // ── 0-1-3 5 이하에서 더 많은 쪽 (오개념 a 넓게 퍼진 쪽이 많다고 판단) ──
  "0-1-3": {
    calc: (r, lv): Draft => {
      const few = byLevel(lv, int(r, 1, 2), int(r, 2, 3), int(r, 3, 4));
      const many = lv === 3 ? few + 1 : few + 2;
      const fewSide = pick(r, ["left", "right"] as const);
      // 난이도 1은 많은 쪽이 퍼져 있어 쉽고, 2·3은 적은 쪽을 넓게 퍼뜨려 함정을 둔다
      const spread = lv === 1 ? other(fewSide) : fewSide;
      const thing = pick(r, ["사과", "구슬", "별"] as const);
      return {
        format: "choose",
        say: `${josa(thing, "이", "가")} 더 많은 쪽은 어느 쪽일까?`,
        text: "더 많은 쪽은?",
        scene: groupsScene(thing, fewSide, few, many, spread),
        choices: ["왼쪽", "오른쪽"],
        answer: SIDE[other(fewSide)],
        traps: spread === fewSide ? { [SIDE[fewSide]]: "0-1-3:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: compareHints(few, many),
        reveal: `${SIDE[other(fewSide)]}에 ${many}개, ${SIDE[fewSide]}에 ${few}개야. 짝을 지으면 ${SIDE[other(fewSide)]}에 ${many - few}개가 남아서 더 많아.`,
      };
    },
    story: (r, lv): Draft => {
      const few = byLevel(lv, int(r, 1, 2), int(r, 2, 3), int(r, 3, 4));
      const many = lv === 3 ? few + 1 : few + 2;
      const fewSide = pick(r, ["left", "right"] as const);
      const spread = lv === 1 ? other(fewSide) : fewSide;
      const thing = pick(r, FOOD);
      const who = (s: Side) => (s === "left" ? "자룡이" : "친구");
      return {
        format: "story",
        say: `자룡이랑 친구가 ${josa(thing, "을", "를")} 받았어. 왼쪽이 자룡이 것, 오른쪽이 친구 것이야. 누가 더 많이 받았을까?`,
        text: "왼쪽 자룡이, 오른쪽 친구. 누가 더 많이?",
        scene: groupsScene(thing, fewSide, few, many, spread),
        choices: ["자룡이", "친구"],
        answer: who(other(fewSide)),
        traps: spread === fewSide ? { [who(fewSide)]: "0-1-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: compareHints(few, many),
        reveal: `${who(other(fewSide))}는 ${many}개, ${who(fewSide)}는 ${few}개야. 짝을 지으면 ${who(other(fewSide))} 쪽이 남아서 더 많아.`,
      };
    },
    think: [
      (r) => {
        const few = int(r, 2, 3);
        const fewSide = pick(r, ["left", "right"] as const);
        return strategy(r, {
          scene: groupsScene("구슬", fewSide, few, few + 1, fewSide),
          say: "어느 쪽이 더 많은지 어떻게 알 수 있을까?",
          text: "더 많은 쪽, 어떻게 알까?",
          good: "하나씩 짝지어 봐요",
          bad: "넓게 퍼진 쪽이 많아요",
          trap: "0-1-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 넓게 있다고 꼭 많은 걸까?",
            "구슬 하나하나를 비교하는 방법을 떠올려 봐.",
            "한쪽 구슬 하나와 다른 쪽 구슬 하나를 이어 보면 어떨까?",
            "모양이 아니라 구슬 하나하나를 비교하는 방법을 골라.",
          ],
          reveal: "하나씩 짝을 지어 보면 남는 쪽이 더 많아. 넓게 퍼져 있어도 개수가 많은 건 아니야.",
        });
      },
      (r) => {
        const few = int(r, 2, 3);
        const fewSide = pick(r, ["left", "right"] as const);
        const manySide = other(fewSide);
        return mistake(r, {
          scene: groupsScene("사과", fewSide, few, few + 1, fewSide),
          intro: "자룡이가 두 쪽 사과를 보고 말했어.",
          right: `"하나씩 짝을 지어 보니 ${josa(SIDE[manySide], "이", "가")} 더 많아!"`,
          wrong: `"${josa(SIDE[fewSide], "이", "가")} 넓게 퍼져 있으니까 더 많아!"`,
          check: "양쪽 사과를 하나씩 짝지어 봐.",
          revealRight: `짝을 지으면 ${SIDE[manySide]}에 하나가 남아. 그래서 ${josa(SIDE[manySide], "이", "가")} 더 많아. 자룡이 말이 맞아.`,
          revealWrong: `넓게 퍼져 있어도 ${josa(SIDE[fewSide], "은", "는")} ${few}개뿐이야. 짝을 지으면 ${SIDE[manySide]}에 하나가 남아서 ${josa(SIDE[manySide], "이", "가")} 더 많아.`,
        });
      },
    ],
  },

  // ── 0-1-4 5까지 모으기·가르기 (오개념 a 가르기를 한 가지로만 함) ──
  "0-1-4": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const a = int(r, 1, 3);
        const b = int(r, 2, 5 - a);
        return {
          format: "number",
          say: `${josa(a, "과", "와")} ${josa(b, "을", "를")} 모으면 몇이 될까?`,
          text: `${josa(a, "과", "와")} ${b}, 모으면 □`,
          scene: { kind: "number_sentence", text: `${a} 와 ${b} → □` },
          choices: null,
          answer: String(a + b),
          traps: {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 두 수를 다시 볼까?",
            `한 손에 손가락 ${a}개, 다른 손에 ${b}개를 펴고 모두 세어 봐.`,
            `먼저 ${a}개를 세어 놓고, ${b}개를 하나씩 더 세어 볼까?`,
            `${a} 다음부터 ${b}번 더 세어 봐: ${a + 1}, …`,
          ],
          reveal: `${josa(a, "과", "와")} ${josa(b, "을", "를")} 모으면 ${josa(a + b, "이", "가")} 돼. ${a} 다음부터 ${digits(a + 1, a + b)}.`,
        };
      }
      const total = lv === 1 ? int(r, 3, 4) : int(r, 4, 5);
      const known = int(r, 1, total - 1);
      return {
        format: "number",
        say: `${josa(total, "은", "는")} ${josa(known, "과", "와")} 몇으로 가를 수 있을까?`,
        text: `${josa(total, "은", "는")} ${josa(known, "과", "와")} □`,
        scene: { kind: "split", thing: "구슬", total, known },
        choices: lv === 1 ? numChoices(r, total - known, [total, known], 1, 5) : null,
        answer: String(total - known),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 구슬이 모두 몇 개인지 다시 볼까?",
          `구슬 ${total}개를 두 컵에 나눠 담았어. 한 컵에 ${known}개면, 다른 컵에는 남은 구슬이 들어가.`,
          `손가락 ${total}개를 펴고 ${known}개를 접어 볼까?`,
          `접지 않은 손가락이 몇 개인지 세어 봐.`,
        ],
        reveal: `${josa(total, "은", "는")} ${josa(known, "과", "와")} ${ro(total - known)} 가를 수 있어.`,
      };
    },
    story: (r, lv): Draft => {
      const total = byLevel(lv, 3, 4, 5);
      const known = int(r, 1, total - 1);
      return {
        format: "story",
        say: `자룡이가 구슬 ${total}개를 두 주머니에 나눠 담았어. 한 주머니에 ${known}개가 있어. 다른 주머니에는 몇 개 있을까?`,
        text: `구슬 ${total}개, 한 주머니에 ${known}개. 다른 주머니는?`,
        scene: lv === 3 ? null : { kind: "split", thing: "구슬", total, known },
        choices: lv === 1 ? numChoices(r, total - known, [total, known], 1, 5) : null,
        answer: String(total - known),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          `구슬은 모두 ${total}개야. 한 주머니에 넣고 남은 구슬이 다른 주머니에 있어.`,
          `손가락 ${total}개를 펴고, 한 주머니에 넣은 ${known}개만큼 접어 볼까?`,
          "접지 않은 손가락이 다른 주머니의 구슬이야.",
        ],
        reveal: `${josa(total, "은", "는")} ${josa(known, "과", "와")} ${ro(total - known)} 가를 수 있어. 그래서 다른 주머니에 ${total - known}개.`,
      };
    },
    think: [
      (r) => {
        const total = int(r, 4, 5);
        const a = int(r, 1, total - 1);
        return strategy(r, {
          scene: { kind: "objects", thing: "구슬", count: total, layout: "row" },
          say: `${josa(total, "을", "를")} ${josa(a, "과", "와")} ${ro(total - a)} 갈랐어. 다른 방법으로도 가를 수 있을까?`,
          text: `${total} → ${a}, ${total - a}. 다른 방법도 있을까?`,
          good: "다른 방법도 있어요",
          bad: "이 방법뿐이에요",
          trap: "0-1-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 구슬을 두 컵에 나눠 담는다고 생각해 봐.",
            "한 컵에 담는 구슬 수를 바꿔 보면 어떨까?",
            `한 컵에 1개만 담으면 다른 컵에는 몇 개일까?`,
            "구슬 수를 바꿔 담을 수 있는지만 생각하면 돼.",
          ],
          reveal: `${josa(total, "은", "는")} 1과 ${total - 1}, 2와 ${total - 2}처럼 여러 방법으로 가를 수 있어.`,
        });
      },
      (r) => {
        const total = int(r, 4, 5);
        return mistake(r, {
          scene: { kind: "objects", thing: "구슬", count: total, layout: "row" },
          intro: `자룡이가 구슬 ${total}개를 가르면서 말했어.`,
          right: `"${josa(total, "은", "는")} 1과 ${ro(total - 1)}도, 2와 ${ro(total - 2)}도 가를 수 있어!"`,
          wrong: `"${josa(total, "은", "는")} 2와 ${ro(total - 2)}만 가를 수 있어!"`,
          check: "구슬을 두 무더기로 여러 가지로 나눠 봐.",
          revealRight: `${josa(total, "은", "는")} 여러 방법으로 가를 수 있어. 자룡이 말이 맞아.`,
          revealWrong: `${josa(total, "은", "는")} 1과 ${ro(total - 1)}도 가를 수 있어. 한 가지 방법만 있는 게 아니야.`,
        });
      },
    ],
  },

  // ── 0-1-5 하나 더·하나 덜 (오개념 a 하나 더하면 처음부터 다시 셈) ──
  "0-1-5": {
    calc: (r, lv): Draft => {
      const thing = pick(r, THINGS);
      if (lv === 3) {
        const n = int(r, 2, 5);
        return {
          format: "number",
          say: `${n}보다 하나 적은 수는 무엇일까?`,
          text: `${n}보다 하나 적은 수는?`,
          scene: { kind: "objects", thing, count: n, layout: "row" },
          choices: null,
          answer: String(n - 1),
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 그림을 다시 볼까?",
            `${n} 바로 앞에 오는 수를 생각해 봐.`,
            `손가락 ${n}개를 펴고 하나를 접어 볼까?`,
            `"□, ${n}" ${n} 바로 앞의 수를 숫자로 눌러.`,
          ],
          reveal: `${n} 바로 앞의 수는 ${josa(n - 1, "이야", "야")}. 그래서 하나 적은 수는 ${n - 1}.`,
        };
      }
      const n = lv === 1 ? int(r, 1, 3) : int(r, 2, 4);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${n}보다 하나 많은 수는 무엇일까?`,
        text: `${n}보다 하나 많은 수는?`,
        scene: { kind: "objects", thing, count: n, layout: "row" },
        choices: lv === 1 ? numChoices(r, n + 1, [n, n + 2], 1, 5) : null,
        answer: String(n + 1),
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 그림을 다시 볼까?",
          `${n} 다음에 오는 수를 말하면 돼. 처음부터 다시 세지 않아도 괜찮아.`,
          `${n}개는 벌써 있어. 하나를 더 놓는다고 생각해 봐.`,
          `"${digits(1, n)}, □" □에 올 수를 생각해 봐.`,
        ],
        reveal: `${n} 다음 수는 ${josa(n + 1, "이야", "야")}. 그래서 하나 많은 수는 ${n + 1}.`,
      };
    },
    story: (r, lv): Draft => {
      const thing = pick(r, FOOD);
      if (lv === 3) {
        const n = int(r, 2, 5);
        return {
          format: "story",
          say: `${thing} ${n}개 중에서 자룡이가 하나를 먹었어. 몇 개 남았을까?`,
          text: `${thing} ${n}개, 하나 먹었어. 남은 건?`,
          scene: null,
          choices: null,
          answer: String(n - 1),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까?",
            `하나를 먹으면 ${n}보다 하나 적어져.`,
            `손가락 ${n}개를 펴고, 먹은 하나를 접어 볼까?`,
            `"□, ${n}" ${n} 바로 앞의 수를 생각해 봐.`,
          ],
          reveal: `${n}개에서 하나를 먹으면 ${n - 1}개가 남아.`,
        };
      }
      const n = lv === 1 ? int(r, 1, 3) : int(r, 2, 4);
      return {
        format: "story",
        say: `${josa(thing, "이", "가")} ${n}개 있었는데 엄마가 하나를 더 주셨어. 이제 ${josa(thing, "은", "는")} 몇 개일까?`,
        text: `${thing} ${n}개, 하나 더. 모두 몇 개?`,
        scene: { kind: "objects", thing, count: n, layout: "row" },
        choices: lv === 1 ? numChoices(r, n + 1, [n, n + 2], 1, 5) : null,
        answer: String(n + 1),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          `${n}개에서 하나가 더 생겼어. ${n} 다음 수를 말하면 돼.`,
          `그림의 ${n}개 옆에 하나를 더 놓는다고 생각해 봐.`,
          `"${digits(1, n)}, □" □에 올 수를 생각해 봐.`,
        ],
        reveal: `${n}개에 하나를 더하면 ${n + 1}개야. ${n} 다음 수가 ${n + 1}이거든.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 2, 4);
        return strategy(r, {
          scene: { kind: "objects", thing: "별", count: n, layout: "row" },
          say: `${n}보다 하나 많은 수를 어떻게 알 수 있을까?`,
          text: `${n}보다 하나 많은 수, 어떻게 알까?`,
          good: `${n} 다음 수를 말해요`,
          bad: "처음부터 다시 세어요",
          trap: "0-1-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 별은 벌써 다 세어 놓았어.",
            "이미 센 수에서 이어 갈 수 있을까?",
            `${n}까지 셌으면, 하나를 더 세려면 어떻게 할까?`,
            "다시 세지 않고 이어서 말하는 방법을 골라.",
          ],
          reveal: `${n} 다음 수를 말하면 돼. 처음부터 다시 세지 않아도 ${n + 1}인 걸 알 수 있어.`,
        });
      },
      (r) => {
        const n = int(r, 3, 5);
        return strategy(r, {
          scene: { kind: "objects", thing: "사과", count: n, layout: "row" },
          say: `${n}보다 하나 적은 수를 어떻게 알 수 있을까?`,
          text: `${n}보다 하나 적은 수, 어떻게 알까?`,
          good: `${n} 바로 앞의 수를 말해요`,
          bad: "처음부터 다시 세어요",
          trap: "0-1-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 사과는 벌써 다 세어 놓았어.",
            "수의 순서를 떠올려 봐. 하나 적은 수는 어디에 있을까?",
            `${n} 바로 옆에 있는 수를 떠올려 봐. 앞쪽일까 뒤쪽일까?`,
            "다시 세지 않고 수의 순서로 바로 말하는 방법을 골라.",
          ],
          reveal: `${n} 바로 앞의 수를 말하면 돼. 하나 적은 수는 ${josa(n - 1, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 0-1-6 동그라미·세모·네모 (오개념 a 돌아간 세모는 세모가 아니라고 함) ──
  "0-1-6": {
    calc: (r, lv): Draft => {
      const target = lv === 1 ? pick(r, ["circle", "triangle", "square"] as const) : pick(r, ["triangle", "square"] as const);
      const rot = (s: ShapeKind) => (lv === 1 || s === "circle" ? 0 : s === "triangle" ? pick(r, [90, 180]) : 45);
      const options = shuffled(r, (["circle", "triangle", "square"] as const).map((shape) => ({ shape, rotation: rot(shape) })));
      const corners = target === "triangle" ? 3 : 4;
      const byFeature = lv === 3;
      return {
        format: "choose",
        say: byFeature ? `뾰족한 곳이 ${corners}개인 모양은 어느 것일까?` : `이 중에서 ${SHAPE_NAME[target]}는 어느 것일까?`,
        text: byFeature ? `뾰족한 곳 ${corners}개인 모양은?` : `${SHAPE_NAME[target]}를 찾아봐`,
        scene: { kind: "shapes", options },
        choices: options.map((o) => o.shape),
        answer: target,
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 모양을 하나씩 다시 볼까? 돌아가 있어도 같은 모양일 수 있어.",
          "보기마다 뾰족한 곳이 몇 개인지, 둥근 곳이 있는지 살펴봐.",
          "뾰족한 곳을 손가락으로 하나씩 짚으며 세어 볼까?",
          target === "circle" ? "뾰족한 곳이 하나도 없는 모양을 골라." : `뾰족한 곳이 ${corners}개인 모양을 골라.`,
        ],
        reveal: `${SHAPE_NAME[target]}는 ${SHAPE_FEATURE[target]}. 돌려 놓아도 ${SHAPE_NAME[target]}야.`,
      };
    },
    story: (r, lv): Draft => {
      const target = pick(r, ["circle", "triangle", "square"] as const);
      const rot = (s: ShapeKind) => (lv === 1 || s === "circle" ? 0 : s === "triangle" ? pick(r, [90, 180]) : 45);
      const options = shuffled(r, (["circle", "triangle", "square"] as const).map((shape) => ({ shape, rotation: rot(shape) })));
      const clue: Record<ShapeKind, string> = {
        circle: "둥글둥글하고 뾰족한 곳이 하나도 없어",
        triangle: "뾰족한 곳이 3개 있어",
        square: "뾰족한 곳이 4개 있어",
      };
      return {
        format: "story",
        say: `자룡이가 보물 상자에서 모양 카드를 꺼냈어. 이 카드는 ${clue[target]}. 어떤 카드일까?`,
        text: `${clue[target]}. 어떤 카드?`,
        scene: { kind: "shapes", options },
        choices: options.map((o) => o.shape),
        answer: target,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 자룡이 말을 다시 들어 볼까?",
          "보기마다 뾰족한 곳이 몇 개인지 세어 봐.",
          "뾰족한 곳을 손가락으로 하나씩 짚으며 세어 볼까?",
          `자룡이가 말한 것과 똑같은 카드를 골라: ${clue[target]}.`,
        ],
        reveal: `${clue[target]}. 그래서 ${SHAPE_NAME[target]} 카드야.`,
      };
    },
    think: [
      (r) => {
        const rotation = pick(r, [90, 180]);
        return mistake(r, {
          scene: { kind: "figure", shape: "triangle", rotation },
          intro: "자룡이가 이 모양을 보고 말했어.",
          right: `"뾰족한 곳이 3개니까 세모야!"`,
          wrong: `"거꾸로 있으니까 세모가 아니야!"`,
          check: "뾰족한 곳이 몇 개인지 세어 봐.",
          revealRight: "뾰족한 곳이 3개, 곧은 선이 3개라서 세모야. 돌아가 있어도 세모야.",
          revealWrong: "돌아가 있어도 뾰족한 곳이 3개, 곧은 선이 3개라서 세모야.",
        });
      },
      (r) => {
        const rotation = pick(r, [90, 180]);
        return strategy(r, {
          scene: { kind: "figure", shape: "triangle", rotation },
          say: "이 모양이 세모인지 어떻게 알 수 있을까?",
          text: "세모인지 어떻게 알까?",
          good: "뾰족한 곳이 3개인지 세어요",
          bad: "위쪽이 뾰족한지 봐요",
          trap: "0-1-6:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 모양은 돌려 놓을 수도 있어.",
            "돌려도 변하지 않는 것을 찾아봐.",
            "모양을 빙글 돌려도 뾰족한 곳의 수는 그대로일까?",
            "어느 쪽을 위로 두어도 똑같이 쓸 수 있는 방법을 골라.",
          ],
          reveal: "뾰족한 곳이 3개면 세모야. 위쪽이 뾰족하지 않게 돌려 놓아도 세모야.",
        });
      },
    ],
  },

  // ── 1-1-1 1~5 세고 읽고 쓰기 (오개념 a 거울 글자, b 두 가지 읽기 혼동) ──
  "1-1-1": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        const n = int(r, 2, 5);
        const thing = pick(r, THINGS);
        return {
          format: "count",
          say: `${josa(thing, "이", "가")} 몇 개일까? 맞는 숫자를 골라 봐.`,
          text: `${josa(thing, "은", "는")} 몇 개?`,
          scene: { kind: "objects", thing, count: n, layout: "row" },
          choices: numChoices(r, n, [n - 1, n + 1], 1, 5),
          answer: String(n),
          traps: {},
          fastSeconds: FAST_MANIPULATE,
          hints: countHints(thing, n),
          reveal: `하나씩 세면 ${digits(1, n)}. 숫자로 ${josa(n, "이야", "야")}.`,
        };
      }
      if (lv === 2) {
        const n = int(r, 2, 5);
        return {
          format: "number",
          say: `${quoted(NATIVE[n], "을", "를")} 숫자로 누르면 어떤 숫자일까?`,
          text: `${NATIVE[n]} → 숫자로?`,
          scene: null,
          choices: null,
          answer: String(n),
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 소리를 다시 들어 볼까?",
            "손가락을 하나씩 펴면서 세다가, 그 말이 나오면 멈춰 봐.",
            "손가락을 하나씩 펴면서 소리 내어 세어 볼까?",
            "멈췄을 때 편 손가락 수를 숫자로 눌러.",
          ],
          reveal: `${quoted(NATIVE[n], "은", "는")} 숫자로 ${josa(n, "이야", "야")}.`,
        };
      }
      const n = int(r, 2, 5);
      const choices = shuffled(r, [NATIVE[n], SINO[n], NATIVE[n === 5 ? 4 : n + 1]]);
      return {
        format: "choose",
        say: "이 숫자를 물건 셀 때처럼 읽으면 뭘까?",
        text: "물건 셀 때처럼 읽으면?",
        scene: { kind: "number_sentence", text: String(n) },
        choices,
        answer: NATIVE[n],
        traps: { [SINO[n]]: "1-1-1:b" },
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 숫자를 다시 볼까?",
          "물건을 셀 때 쓰는 말과, '일, 이, 삼'처럼 수를 읽는 말은 달라.",
          "손가락을 하나씩 펴며 물건을 세듯이 소리 내어 세어 볼까?",
          `손가락 ${n}개를 폈을 때, 마지막에 한 말을 골라.`,
        ],
        reveal: `${josa(n, "은", "는")} 물건을 셀 때 '${NATIVE[n]}', 수로 읽을 때는 ${quoted(SINO[n], "이라고", "라고")} 읽어.`,
      };
    },
    story: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 2, 3), int(r, 3, 5), int(r, 4, 5));
      return {
        format: "story",
        say: `자룡이 동생은 ${COUNTER[n]} 살이야. 생일 케이크에 초를 나이만큼 꽂으려고 해. 초는 몇 개 필요할까? 숫자로 골라 봐.`,
        text: `동생은 ${COUNTER[n]} 살. 초는 몇 개?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, n, [n - 1, n + 1], 1, 5) : null,
        answer: String(n),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "나이만큼 초를 꽂아. 동생 나이를 숫자로 바꾸면 돼.",
          "손가락을 하나씩 펴면서 동생 나이까지 세어 볼까?",
          "편 손가락 수를 숫자로 골라.",
        ],
        reveal: `${COUNTER[n]} 살이니까 초는 ${n}개야.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 2, 5);
        return strategy(r, {
          scene: { kind: "objects", thing: "사과", count: n, layout: "row" },
          say: `사과 ${n}개는 어떻게 읽을까?`,
          text: `사과 ${n}개, 어떻게 읽을까?`,
          good: `${COUNTER[n]} 개`,
          bad: `${SINO[n]} 개`,
          trap: "1-1-1:b",
          hints: [
            "괜찮아, 두 가지를 소리 내어 읽어 볼까?",
            "물건 개수를 셀 때와 층·번호를 말할 때는 읽는 말이 달라.",
            "'사과 ○ 개'라고 두 가지로 말해 보고, 어느 쪽이 자연스러운지 들어 봐.",
            "우리가 평소에 사과를 셀 때 쓰는 말을 골라.",
          ],
          reveal: `물건을 셀 때는 '${COUNTER[n]} 개'라고 읽어. ${quoted(SINO[n], "은", "는")} 층이나 번호를 말할 때 써.`,
        });
      },
      (r) => {
        const n = int(r, 2, 5);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${n}층` },
          say: `엘리베이터의 ${n}층은 어떻게 읽을까?`,
          text: `${n}층, 어떻게 읽을까?`,
          good: `${SINO[n]} 층`,
          bad: `${COUNTER[n]} 층`,
          trap: "1-1-1:b",
          hints: [
            "괜찮아, 두 가지를 소리 내어 읽어 볼까?",
            "물건 개수를 셀 때와 층·번호를 말할 때는 읽는 말이 달라.",
            "엘리베이터를 탈 때 사람들이 뭐라고 말하는지 떠올려 봐.",
            "층을 말할 때 쓰는 말을 골라.",
          ],
          reveal: `층은 '${SINO[n]} 층'이라고 읽어. ${quoted(COUNTER[n], "은", "는")} 물건을 셀 때 써.`,
        });
      },
    ],
  },

  // ── 1-1-2 6~9 세기 (오개념 a 6 이상에서 빠뜨림, b 두 번 셈) ──
  "1-1-2": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        const n = int(r, 6, 7);
        return {
          format: "count",
          say: "10칸 상자에 구슬이 몇 개 있을까?",
          text: "구슬은 몇 개?",
          scene: { kind: "ten_frame", filled: n },
          choices: numChoices(r, n, [n - 1, n + 1], 1, 9),
          answer: String(n),
          traps: countTraps("1-1-2", n),
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 칸을 다시 볼까?",
            "위 줄은 5칸이야. 위 줄을 5로 보고 아래 줄을 이어 세어 봐.",
            "위 줄 5개는 세지 말고, 아래 줄만 세어 볼까?",
            n === 6 ? `"5, □" 아래 줄 하나를 이어 세면?` : `"5, ${digits(6, n - 1)}, □" 이어 세면?`,
          ],
          reveal: `위 줄 5개에 아래 줄 ${n - 5}개. 5 다음부터 이어 세면 ${digits(6, n)}. 그래서 ${n}개야.`,
        };
      }
      const n = lv === 2 ? int(r, 6, 9) : int(r, 7, 9);
      const thing = pick(r, THINGS);
      return {
        format: "count",
        say: `${josa(thing, "이", "가")} 모두 몇 개일까? 눌러서 세어 봐도 좋아.`,
        text: `${josa(thing, "은", "는")} 모두 몇 개?`,
        scene: { kind: "objects", thing, count: n, layout: lv === 3 ? "scattered" : "row" },
        choices: null,
        answer: String(n),
        traps: countTraps("1-1-2", n),
        fastSeconds: FAST_MANIPULATE,
        hints: countHints(thing, n),
        reveal: `하나씩 세면 ${digits(1, n)}. 그래서 ${thing} ${n}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 6, 7), int(r, 6, 9), int(r, 7, 9));
      const thing = pick(r, ["별", "구슬"] as const);
      return {
        format: "story",
        say: `자룡이가 친구들에게 나눠 주려고 ${josa(thing, "을", "를")} 상자에 모았어. ${josa(thing, "은", "는")} 모두 몇 개일까? 눌러서 세어 봐도 좋아.`,
        text: `상자에 모은 ${thing}, 모두 몇 개?`,
        scene: { kind: "objects", thing, count: n, layout: lv === 3 ? "scattered" : "row" },
        choices: lv === 1 ? numChoices(r, n, [n - 1, n + 1], 1, 9) : null,
        answer: String(n),
        traps: countTraps("1-1-2", n),
        fastSeconds: FAST_STORY,
        hints: countHints(thing, n),
        reveal: `하나씩 세면 ${digits(1, n)}. 그래서 ${thing} ${n}개야.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 6, 9);
        return strategy(r, {
          scene: { kind: "ten_frame", filled: n },
          say: "10칸 상자의 구슬을 빨리 세는 방법은 무엇일까?",
          text: "빨리 세는 방법은?",
          good: "위 줄 5개를 보고 이어 세요",
          bad: "1부터 하나씩 세요",
          trap: null,
          hints: [
            "괜찮아, 상자를 다시 볼까? 위 줄은 꽉 차 있어.",
            "꽉 찬 위 줄은 몇 개인지 한 번에 알 수 있어.",
            "위 줄은 세지 않고 한 번에 말하면 어떨까?",
            "이미 아는 수에서 이어 세는 방법을 골라.",
          ],
          reveal: `위 줄이 5개인 걸 알면 5 다음부터 ${digits(6, n)} 하고 이어 세면 돼. 그래서 ${n}개야.`,
        });
      },
      (r) => {
        const n = int(r, 6, 8); // 틀린 말(n+1)도 9를 넘지 않게
        return mistake(r, {
          scene: { kind: "ten_frame", filled: n },
          intro: "자룡이가 10칸 상자를 보고 말했어.",
          right: `"위 줄이 5개니까 이어 세서 ${n}개야!"`,
          wrong: `"위 줄이 5개니까 이어 세서 ${n + 1}개야!"`,
          check: "위 줄 5개에서 아래 줄을 이어 세어 봐.",
          revealRight: `5 다음부터 ${digits(6, n)}. ${n}개가 맞아.`,
          revealWrong: `5 다음부터 ${digits(6, n)}. ${n}개야. 자룡이는 하나를 더 셌어.`,
        });
      },
    ],
  },

  // ── 1-1-3 순서(몇째)와 수의 순서 (오개념 a 셋째를 '3개'로 이해) ──
  "1-1-3": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const down = r() < 0.5;
        const start = down ? int(r, 5, 9) : int(r, 1, 6);
        const seq = Array.from({ length: 4 }, (_, i) => (down ? start - i : start + i));
        const blank = int(r, 1, 2);
        const shown = seq.map((v, i) => (i === blank ? "□" : String(v))).join(", ");
        return {
          format: "number",
          say: down ? "수가 거꾸로 차례대로 있어. 빈칸에 들어갈 수는 무엇일까?" : "수가 차례대로 있어. 빈칸에 들어갈 수는 무엇일까?",
          text: `${shown}`,
          scene: { kind: "number_sentence", text: shown },
          choices: null,
          answer: String(seq[blank]),
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 수를 처음부터 다시 읽어 볼까?",
            down ? "수가 하나씩 작아지고 있어." : "수가 하나씩 커지고 있어.",
            `빈칸 바로 앞의 수는 ${josa(seq[blank - 1], "이야", "야")}. 그다음은?`,
            `${seq[blank - 1]} 다음, ${seq[blank + 1]} 앞에 오는 수야.`,
          ],
          reveal: `${seq.join(", ")}. 빈칸은 ${josa(seq[blank], "이야", "야")}.`,
        };
      }
      const len = lv === 1 ? int(r, 4, 5) : int(r, 5, 7);
      const k = lv === 1 ? int(r, 0, 2) : int(r, 2, len - 1);
      const things = lv === 1 ? shuffled(r, THINGS).slice(0, len) : Array.from({ length: len }, () => pick(r, THINGS));
      const ords = [k, k + 1, k + 2].filter((x) => x >= 0 && x < len);
      while (ords.length < 3) ords.unshift(ords[0] - 1);
      return {
        format: "choose",
        say: "동그라미 친 것은 앞에서 몇째일까?",
        text: "동그라미 친 것은 앞에서 몇째?",
        scene: { kind: "line", things, mark: k },
        choices: shuffled(r, ords.map((x) => ORD[x + 1])),
        answer: ORD[k + 1],
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, '앞'이 어느 쪽인지 다시 볼까? 화살표가 있는 쪽이 앞이야.",
          "맨 앞에 있는 것부터 차례로 손가락으로 짚어 봐.",
          "맨 앞부터 동그라미까지 몇 번 짚었는지 세어 볼까?",
          "동그라미까지 짚은 횟수에 '째'를 붙인 말을 골라.",
        ],
        reveal: `앞에서부터 차례로 세면 동그라미 친 것은 ${ORD[k + 1]}야.`,
      };
    },
    story: (r, lv): Draft => {
      if (lv === 3) {
        const k = int(r, 2, 6);
        return {
          format: "story",
          say: `친구들이 한 줄로 섰어. 자룡이는 앞에서 ${ORD[k]}야. 자룡이 앞에는 친구가 몇 명 있을까?`,
          text: `자룡이는 앞에서 ${ORD[k]}. 앞에 몇 명?`,
          scene: null,
          choices: null,
          answer: String(k - 1),
          traps: { [String(k)]: "1-1-3:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까?",
            "줄을 떠올려 봐. 맨 앞 친구부터 자룡이까지 차례로 서 있어.",
            "자룡이는 빼고, 자룡이보다 앞에 선 친구만 세어 봐.",
            `자룡이가 ${ORD[k]}니까 맨 앞부터 자룡이까지 ${k}명이야. 그중 자룡이를 빼면?`,
          ],
          reveal: `${ORD[k]}면 자룡이까지 ${k}명이야. 자룡이를 빼면 앞에 ${k - 1}명이 있어.`,
        };
      }
      const len = lv === 1 ? int(r, 3, 4) : 5;
      const things = shuffled(r, THINGS).slice(0, len);
      const k = int(r, lv === 1 ? 0 : 1, len - 1);
      const ords = [k - 1, k, k + 1].filter((x) => x >= 0 && x < len);
      while (ords.length < 3) {
        if (ords[0] > 0) ords.unshift(ords[0] - 1);
        else ords.push(ords[ords.length - 1] + 1);
      }
      return {
        format: "story",
        say: `${josa(things.join(", "), "이", "가")} 한 줄로 섰어. ${josa(things[k], "은", "는")} 앞에서 몇째일까?`,
        text: `${josa(things[k], "은", "는")} 앞에서 몇째?`,
        scene: { kind: "line", things, mark: k },
        choices: shuffled(r, ords.map((x) => ORD[x + 1])),
        answer: ORD[k + 1],
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, '앞'이 어느 쪽인지 다시 볼까? 화살표가 있는 쪽이 앞이야.",
          `맨 앞부터 ${thingsHint(things[k])} 차례로 손가락으로 짚어 봐.`,
          `맨 앞부터 ${thingsHint(things[k])} 몇 번 짚었는지 세어 볼까?`,
          "짚은 횟수에 '째'를 붙인 말을 골라.",
        ],
        reveal: `앞에서부터 세면 ${josa(things[k], "은", "는")} ${ORD[k + 1]}야.`,
      };
    },
    think: [
      (r) => {
        const k = int(r, 2, 4);
        return mistake(r, {
          scene: { kind: "line", things: Array.from({ length: 5 }, () => "구슬" as Thing), mark: k },
          intro: `"앞에서 ${ORD[k + 1]} 구슬을 가져와" 했더니`,
          right: `자룡이가 동그라미 친 구슬 하나를 가져왔어.`,
          wrong: `자룡이가 구슬 ${k + 1}개를 가져왔어.`,
          check: `'${ORD[k + 1]}'가 구슬 몇 개를 말하는지 생각해 봐.`,
          question: "자룡이가 맞게 했을까?",
          revealRight: `'${ORD[k + 1]}'는 순서야. 그 자리의 구슬 하나만 가리켜. 자룡이가 잘했어.`,
          revealWrong: `'${ORD[k + 1]}'는 순서야. 그 자리의 구슬 하나만 가져와야 해. ${k + 1}개를 가져오는 건 '${COUNTER[k + 1]} 개'야.`,
        });
      },
      (r) => {
        const k = int(r, 2, 5);
        return strategy(r, {
          scene: { kind: "line", things: Array.from({ length: Math.max(5, k + 1) }, () => "사과" as Thing), mark: k - 1 },
          say: `'${ORD[k]}'와 '${COUNTER[k]} 개'는 같은 말일까?`,
          text: `${ORD[k]}와 ${COUNTER[k]} 개, 같을까?`,
          good: `달라요. ${ORD[k]}는 하나만 가리켜요`,
          bad: "같아요",
          trap: "1-1-3:a",
          hints: [
            "괜찮아, 그림을 다시 볼까? 동그라미 친 사과가 있어.",
            `'${ORD[k]}'는 줄에서의 자리를 말해.`,
            `동그라미 친 사과는 몇 개야? 그리고 '${COUNTER[k]} 개'는 사과 몇 개를 말할까?`,
            "가리키는 사과 수가 같은지 다른지 보고 골라.",
          ],
          reveal: `'${ORD[k]}'는 자리라서 사과 하나만 가리키고, '${COUNTER[k]} 개'는 사과 ${k}개 전부야. 둘은 달라.`,
        });
      },
    ],
  },

  // ── 1-1-4 1만큼 더 큰 수·작은 수 (오개념 a 1 작은 수에서 거꾸로 세기를 헷갈림) ──
  "1-1-4": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        const n = int(r, 2, 8);
        return {
          format: "choose",
          say: `${n}보다 1 큰 수는 무엇일까?`,
          text: `${n}보다 1 큰 수는?`,
          scene: null,
          choices: numChoices(r, n + 1, [n - 1, n + 2], 1, 9),
          answer: String(n + 1),
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 수의 순서를 떠올려 볼까?",
            "1 큰 수는 수를 셀 때 바로 다음에 오는 수야.",
            `${n}까지 세어 볼까? ${digits(1, n)}…`,
            `"${n}, □" 바로 다음 수를 골라.`,
          ],
          reveal: `${n} 바로 다음 수는 ${josa(n + 1, "이야", "야")}. 그래서 1 큰 수는 ${n + 1}.`,
        };
      }
      const n = int(r, 3, 9);
      const inverse = lv === 3;
      return {
        format: "number",
        say: inverse ? `어떤 수보다 1 큰 수가 ${josa(n, "이야", "야")}. 어떤 수는 무엇일까?` : `${n}보다 1 작은 수는 무엇일까?`,
        text: inverse ? `□보다 1 큰 수는 ${n}. □는?` : `${n}보다 1 작은 수는?`,
        scene: null,
        choices: null,
        answer: String(n - 1),
        traps: { [String(n + 1)]: "1-1-4:a", [String(n - 2)]: "1-1-4:a" },
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 수의 순서를 떠올려 볼까?",
          inverse ? `□ 바로 다음에 오는 수가 ${josa(n, "이라는", "라는")} 뜻이야.` : "1 작은 수는 수를 셀 때 바로 앞에 오는 수야.",
          `${n}에서 거꾸로 한 칸만 가 볼까?`,
          `"□, ${n}" ${n} 바로 앞의 수를 눌러.`,
        ],
        reveal: `${n} 바로 앞의 수는 ${josa(n - 1, "이야", "야")}. ${inverse ? `${n - 1}보다 1 큰 수가 ${n}` : `그래서 ${n}보다 1 작은 수는 ${n - 1}`}.`,
      };
    },
    story: (r, lv): Draft => {
      if (lv === 1) {
        const n = int(r, 5, 8);
        return {
          format: "story",
          say: `자룡이는 ${COUNTER[n]} 살이야. 내년 생일이 지나면 몇 살이 될까?`,
          text: `자룡이 ${n}살, 내년에는?`,
          scene: null,
          choices: numChoices(r, n + 1, [n - 1, n + 2], 1, 9),
          answer: String(n + 1),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까?",
            "생일이 지나면 나이가 1 많아져.",
            `자룡이 나이 다음에 오는 수를 생각해 봐.`,
            `"${n}, □" 바로 다음 수를 골라.`,
          ],
          reveal: `${n}보다 1 큰 수는 ${n + 1}. 자룡이는 내년에 ${n + 1}살이 돼.`,
        };
      }
      const n = int(r, lv === 2 ? 3 : 4, 9);
      const say =
        lv === 2
          ? `엘리베이터가 ${n}층에 있다가 한 층 아래로 내려갔어. 지금 몇 층일까?`
          : `동생은 자룡이보다 1살 어려. 자룡이가 ${COUNTER[n]} 살이면 동생은 몇 살일까?`;
      return {
        format: "story",
        say,
        text: lv === 2 ? `${n}층에서 한 층 아래로. 몇 층?` : `자룡이 ${n}살, 동생은 1살 어려. 몇 살?`,
        scene: null,
        choices: null,
        answer: String(n - 1),
        traps: { [String(n + 1)]: "1-1-4:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          lv === 2 ? "아래로 내려가면 층 수가 1 작아져." : "1살 어리면 나이가 1 작아.",
          `${n}에서 거꾸로 한 칸만 세어 볼까?`,
          `"□, ${n}" ${n} 바로 앞의 수를 생각해 봐.`,
        ],
        reveal: `${n}보다 1 작은 수는 ${josa(n - 1, "이야", "야")}.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 3, 8);
        return mistake(r, {
          scene: { kind: "number_sentence", text: "1 2 3 4 5 6 7 8 9" },
          intro: "자룡이가 수의 순서를 보고 말했어.",
          right: `"${n}보다 1 작은 수는 ${josa(n - 1, "이야", "야")}!"`,
          wrong: `"${n}보다 1 작은 수는 ${josa(n + 1, "이야", "야")}!"`,
          check: `수의 순서에서 ${n} 바로 앞과 바로 뒤를 찾아봐.`,
          revealRight: `${n} 바로 앞이 ${josa(n - 1, "이라서", "라서")} 1 작은 수야. 자룡이 말이 맞아.`,
          revealWrong: `${josa(n + 1, "은", "는")} ${n} 바로 뒤라서 1 큰 수야. 1 작은 수는 바로 앞의 ${josa(n - 1, "이야", "야")}.`,
        });
      },
      (r) => {
        const n = int(r, 2, 8);
        return strategy(r, {
          scene: { kind: "number_sentence", text: "1 2 3 4 5 6 7 8 9" },
          say: `${n}보다 1 큰 수는 수의 순서에서 어디에 있을까?`,
          text: `${n}보다 1 큰 수는 어디에?`,
          good: `${n} 바로 뒤`,
          bad: `${n} 바로 앞`,
          trap: "1-1-4:a",
          hints: [
            "괜찮아, 수를 1부터 다시 읽어 볼까?",
            "수를 셀수록 수가 커져.",
            `${n} 앞에 있는 수와 뒤에 있는 수 중 어느 쪽이 클까?`,
            "더 큰 수가 있는 쪽을 골라.",
          ],
          reveal: `수를 셀수록 커지니까 1 큰 수는 ${n} 바로 뒤의 ${josa(n + 1, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 1-1-5 0 (오개념 a 0을 수로 생각하지 않음) ──
  "1-1-5": {
    calc: (r, lv): Draft => {
      const thing = pick(r, FOOD);
      if (lv === 3) {
        const n = int(r, 1, 3);
        if (r() < 0.5)
          return {
            format: "choose",
            say: `0과 ${n} 중에서 더 작은 수는 무엇일까?`,
            text: `0, ${n} 중 더 작은 수는?`,
            scene: null,
            choices: shuffled(r, ["0", String(n)]),
            answer: "0",
            traps: { [String(n)]: "1-1-5:a" },
            fastSeconds: FAST_CHOOSE,
            hints: [
              "괜찮아, 두 수를 다시 볼까?",
              "0은 아무것도 없을 때의 수야.",
              `사과 0개와 사과 ${n}개 중 어느 쪽이 적을까?`,
              "아무것도 없는 쪽의 수를 골라.",
            ],
            reveal: `0은 아무것도 없는 거라서 ${n}보다 작아.`,
          };
        return {
          format: "number",
          say: "수가 차례대로 있어. 빈칸에 들어갈 수는 무엇일까?",
          text: "□, 1, 2, 3",
          scene: { kind: "number_sentence", text: "□, 1, 2, 3" },
          choices: null,
          answer: "0",
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 수를 다시 읽어 볼까?",
            "수가 하나씩 커지고 있어. 1보다 앞에도 수가 있어.",
            "1보다 1 작은 수는 무엇일까?",
            "아무것도 없을 때 쓰는 수를 생각해 봐.",
          ],
          reveal: "1보다 1 작은 수는 0이야. 그래서 0, 1, 2, 3.",
        };
      }
      const total = lv === 1 ? int(r, 1, 3) : int(r, 2, 5);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${thing} ${total}개를 모두 먹었어. 몇 개 남았을까?`,
        text: `${thing} ${total}개, 모두 먹었어. 남은 건?`,
        scene: { kind: "take_away", thing, total, removed: total },
        choices: lv === 1 ? shuffled(r, ["0", "1", "셀 수 없어요"]) : null,
        answer: "0",
        traps: { "셀 수 없어요": "1-1-5:a" },
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 그림을 다시 볼까? ✕ 표시는 먹은 거야.",
          "먹은 것을 빼고 남은 것만 세어 봐.",
          "✕가 없는 것이 있는지 하나씩 찾아볼까?",
          "남은 것이 하나도 없을 때 쓰는 수를 생각해 봐.",
        ],
        reveal: `${total}개를 다 먹으면 하나도 안 남아. 아무것도 없을 때는 0이라고 해.`,
      };
    },
    story: (r, lv): Draft => {
      const n = int(r, 2, 5);
      const thing = pick(r, FOOD);
      if (lv === 3)
        return {
          format: "story",
          say: `왼쪽 접시에는 ${thing} ${n}개가 있고, 오른쪽 접시에는 아무것도 없어. 오른쪽 접시의 ${josa(thing, "은", "는")} 몇 개일까?`,
          text: `오른쪽 접시의 ${josa(thing, "은", "는")} 몇 개?`,
          scene: { kind: "groups", thing, left: n, right: 0, spread: "left" },
          choices: null,
          answer: "0",
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 오른쪽 접시를 다시 볼까?",
            "오른쪽 접시만 보고 세어 봐.",
            "오른쪽 접시에 무엇이 있는지 하나씩 찾아볼까?",
            "아무것도 없을 때 쓰는 수를 눌러.",
          ],
          reveal: "오른쪽 접시에는 아무것도 없어. 아무것도 없을 때는 0개라고 해.",
        };
      return {
        format: "story",
        say: `자룡이 접시에 ${josa(thing, "이", "가")} ${n}개 있었는데 자룡이가 모두 먹었어. 접시에 ${josa(thing, "은", "는")} 몇 개 있을까?`,
        text: `${thing} ${n}개를 모두 먹었어. 접시에 몇 개?`,
        scene: lv === 1 ? { kind: "take_away", thing, total: n, removed: n } : null,
        choices: lv === 1 ? shuffled(r, ["0", "1", "셀 수 없어요"]) : null,
        answer: "0",
        traps: { "셀 수 없어요": "1-1-5:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "모두 먹었으면 접시에 무엇이 남을까?",
          `${n}개 중에서 몇 개를 먹었는지 떠올려 봐. 남은 게 있을까?`,
          "아무것도 없을 때 쓰는 수를 생각해 봐.",
        ],
        reveal: "모두 먹으면 접시는 텅 비어. 아무것도 없을 때는 0개라고 해.",
      };
    },
    think: [
      (r) => {
        const n = int(r, 2, 4);
        return strategy(r, {
          scene: { kind: "take_away", thing: "쿠키", total: n, removed: n },
          say: "접시에 아무것도 없을 때 몇 개라고 할까?",
          text: "아무것도 없을 때 몇 개?",
          good: "0개",
          bad: "수로 말할 수 없어요",
          trap: "1-1-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 없는 것도 수로 말할 수 있을까?",
            "1, 2, 3보다 앞에 오는 수가 있어.",
            "1보다 1 작은 수를 떠올려 봐.",
            "아무것도 없음을 나타내는 수를 골라.",
          ],
          reveal: "아무것도 없을 때는 0이라고 해. 0도 수야.",
        });
      },
      (r) =>
        mistake(r, {
          scene: { kind: "groups", thing: "귤", left: 0, right: 0, spread: "left" },
          intro: "자룡이가 귤을 다 먹은 빈 접시를 보며 말했어.",
          right: `"아무것도 없을 때는 0이라고 해. 0도 수야!"`,
          wrong: `"아무것도 없으니까 0은 수가 아니야!"`,
          check: "1, 2, 3 앞에 오는 수가 있는지 생각해 봐.",
          revealRight: "0은 아무것도 없음을 나타내는 수야. 자룡이 말이 맞아.",
          revealWrong: "0도 수야. 아무것도 없음을 0이라고 나타내고, 1보다 1 작은 수야.",
        }),
    ],
  },

  // ── 1-1-6 9까지 수의 크기 비교 (오개념 a 숫자 모양이나 물건 크기로 비교) ──
  "1-1-6": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const nums = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
        const largest = r() < 0.5;
        const ans = largest ? Math.max(...nums) : Math.min(...nums);
        return {
          format: "choose",
          say: `${nums.join(", ")} 중에서 가장 ${largest ? "큰" : "작은"} 수는 무엇일까?`,
          text: `${nums.join(", ")} 중 가장 ${largest ? "큰" : "작은"} 수는?`,
          scene: null,
          choices: nums.map(String),
          answer: String(ans),
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 세 수를 다시 볼까?",
            "수를 1부터 셀 때 뒤에 나오는 수가 더 커.",
            "먼저 두 수만 비교해 볼까? 그다음 남은 수와 비교해 봐.",
            `1부터 세어 갈 때 ${largest ? "가장 나중에" : "가장 먼저"} 나오는 수를 골라.`,
          ],
          reveal: `1부터 세면 ${[...nums].sort((a, b) => a - b).join(", ")} 순서로 나와. 그래서 가장 ${largest ? "큰" : "작은"} 수는 ${ans}.`,
        };
      }
      let a = int(r, 1, 9);
      let b = int(r, 1, 9);
      while (lv === 1 ? Math.abs(a - b) < 3 : Math.abs(a - b) < 1 || Math.abs(a - b) > 2) {
        a = int(r, 1, 9);
        b = int(r, 1, 9);
      }
      const bigger = lv === 1 || r() < 0.5;
      const ans = bigger ? Math.max(a, b) : Math.min(a, b);
      return {
        format: "choose",
        say: `${josa(a, "과", "와")} ${b} 중에서 더 ${bigger ? "큰" : "작은"} 수는 무엇일까?`,
        text: `${a}, ${b} 중 더 ${bigger ? "큰" : "작은"} 수는?`,
        scene: null,
        choices: [String(a), String(b)],
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 두 수를 다시 볼까?",
          "수를 1부터 셀 때 뒤에 나오는 수가 더 커.",
          `1부터 세어 볼까? ${josa(a, "과", "와")} ${b} 중 어느 수가 먼저 나와?`,
          `먼저 나오는 수가 더 작고, 나중에 나오는 수가 더 커. 더 ${bigger ? "큰" : "작은"} 쪽을 골라.`,
        ],
        reveal: `1부터 세면 ${josa(Math.min(a, b), "이", "가")} 먼저, ${josa(Math.max(a, b), "이", "가")} 나중에 나와. 그래서 더 ${bigger ? "큰" : "작은"} 수는 ${ans}.`,
      };
    },
    story: (r, lv): Draft => {
      if (lv === 3) {
        const nums = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
        const who = ["자룡이", "친구", "동생"];
        const ans = who[nums.indexOf(Math.min(...nums))];
        return {
          format: "story",
          say: `구슬을 자룡이는 ${nums[0]}개, 친구는 ${nums[1]}개, 동생은 ${nums[2]}개 가졌어. 누가 가장 적게 가졌을까?`,
          text: `자룡이 ${nums[0]}, 친구 ${nums[1]}, 동생 ${nums[2]}. 가장 적은 사람은?`,
          scene: null,
          choices: who,
          answer: ans,
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까?",
            "가장 적게 가진 사람은 가장 작은 수를 가진 사람이야.",
            "먼저 두 사람만 비교해 볼까? 그다음 남은 사람과 비교해 봐.",
            "1부터 세어 갈 때 가장 먼저 나오는 수를 가진 사람을 골라.",
          ],
          reveal: `가장 작은 수는 ${josa(Math.min(...nums), "이야", "야")}. 그래서 ${josa(ans, "이", "가")} 가장 적게 가졌어.`,
        };
      }
      let a = int(r, 1, 9);
      let b = int(r, 1, 9);
      while (lv === 1 ? Math.abs(a - b) < 3 : Math.abs(a - b) < 1 || Math.abs(a - b) > 2) {
        a = int(r, 1, 9);
        b = int(r, 1, 9);
      }
      const ans = a > b ? "자룡이" : "친구";
      return {
        format: "story",
        say: `구슬을 자룡이는 ${a}개, 친구는 ${b}개 가졌어. 누가 더 많이 가졌을까?`,
        text: `자룡이 ${a}개, 친구 ${b}개. 누가 더 많이?`,
        scene: null,
        choices: ["자룡이", "친구"],
        answer: ans,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "더 많이 가진 사람은 더 큰 수를 가진 사람이야.",
          `${josa(a, "과", "와")} ${b} 중에서 1부터 셀 때 나중에 나오는 수는?`,
          "나중에 나오는 수를 가진 사람을 골라.",
        ],
        reveal: `${josa(Math.max(a, b), "이", "가")} ${Math.min(a, b)}보다 커. 그래서 ${josa(ans, "이", "가")} 더 많이 가졌어.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 2, 5);
        const b = int(r, 6, 9);
        return strategy(r, {
          scene: null,
          say: `${josa(a, "과", "와")} ${b} 중에서 어느 수가 더 큰지 어떻게 알 수 있을까?`,
          text: `${a}, ${b} 중 큰 수, 어떻게 알까?`,
          good: "셀 때 뒤에 나오는 수가 커요",
          bad: "숫자 모양이 큰 게 커요",
          trap: "1-1-6:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 숫자를 크게 써도 수가 커질까?",
            "수의 크기는 개수와 관계있어.",
            "1부터 세어 볼 때 두 수가 나오는 순서를 떠올려 봐.",
            "숫자 모양이 아니라 수의 순서를 쓰는 방법을 골라.",
          ],
          reveal: `1부터 세면 ${josa(a, "이", "가")} 먼저, ${josa(b, "이", "가")} 나중에 나와. 셀 때 뒤에 나오는 수가 더 커.`,
        });
      },
      (r) => {
        const few = int(r, 3, 5);
        const many = few + int(r, 1, 2);
        const fewSide = pick(r, ["left", "right"] as const);
        return mistake(r, {
          scene: groupsScene("귤", fewSide, few, many, fewSide),
          intro: "자룡이가 두 쪽 귤을 보고 말했어.",
          right: `"세어 보니 ${josa(SIDE[other(fewSide)], "이", "가")} ${many}개라서 더 많아!"`,
          wrong: `"${josa(SIDE[fewSide], "이", "가")} 더 넓게 있으니까 더 많아!"`,
          check: "양쪽 귤을 세어서 수로 비교해 봐.",
          revealRight: `${SIDE[other(fewSide)]}은 ${many}개, ${SIDE[fewSide]}은 ${few}개야. ${josa(many, "이", "가")} 더 크니까 자룡이 말이 맞아.`,
          revealWrong: `넓게 있어도 ${josa(SIDE[fewSide], "은", "는")} ${few}개야. ${josa(SIDE[other(fewSide)], "은", "는")} ${many}개라서 더 많아.`,
        });
      },
    ],
  },
};

function thingsHint(t: Thing): string {
  return `${josa(t, "이", "가")} 있는 곳까지`;
}

// ───────────────────────── 만들기 ─────────────────────────

export function hasBank(objectiveId: string): boolean {
  return objectiveId in BANKS;
}

export function templateIdFor(objectiveId: string, kind: ItemKind, variant = 0): string {
  return kind === "think" ? `${objectiveId}/think${variant}` : `${objectiveId}/${kind}`;
}

export function parseTemplateId(templateId: string): { objectiveId: string; kind: ItemKind; variant: number } {
  const [objectiveId, rest] = templateId.split("/");
  if (!rest || !(objectiveId in BANKS)) throw new Error(`알 수 없는 문제 틀: ${templateId}`);
  if (rest === "calc" || rest === "story") return { objectiveId, kind: rest, variant: 0 };
  const m = /^think(\d+)$/.exec(rest);
  if (!m) throw new Error(`알 수 없는 문제 틀: ${templateId}`);
  return { objectiveId, kind: "think", variant: Number(m[1]) };
}

/** 문제 틀 + 난이도 + 씨앗 → 문제. tutor_lesson_items의 template_id·level·item_seed로 다시 만들 수 있다 */
export function makeItem(templateId: string, level: ItemLevel, seed: number): QuizItem {
  const { objectiveId, kind, variant } = parseTemplateId(templateId);
  const bank = BANKS[objectiveId];
  const r = seededRand(seed);
  let draft: Draft;
  if (kind === "think") {
    const gen = bank.think[variant];
    if (!gen) throw new Error(`알 수 없는 문제 틀: ${templateId}`);
    draft = gen(r);
  } else draft = bank[kind](r, level);
  return { templateId, objectiveId, kind, level, target: kind === "think" ? "think" : "calc", ...draft };
}

/** 생각 문제는 씨앗으로 고르기 (같은 수업 안에서 번갈아 나오게) */
export function makeThinkItem(objectiveId: string, seed: number): QuizItem {
  const n = BANKS[objectiveId]?.think.length ?? 0;
  if (!n) throw new Error(`생각 문제 틀이 없는 학습목표: ${objectiveId}`);
  return makeItem(templateIdFor(objectiveId, "think", Math.abs(seed) % n), 1, seed);
}

/** 모든 틀 id (개발 미리보기·시나리오용) */
export function allTemplateIds(): string[] {
  return Object.entries(BANKS).flatMap(([id, b]) => [templateIdFor(id, "calc"), templateIdFor(id, "story"), ...b.think.map((_, i) => templateIdFor(id, "think", i))]);
}

// ───────────────────────── 채점 ─────────────────────────

export type QuizResponse = Response & {
  /** 답하기 전에 받은 힌트 단계 (0 = 없음, 1~4) */
  hintLevel?: number;
};

export type QuizJudged = {
  templateId: string;
  objectiveId: string;
  kind: ItemKind;
  level: ItemLevel;
  target: "calc" | "think";
  verdict: Verdict;
  correct: boolean;
  /** 혼자 맞힘: 정답이고 힌트를 L1(다시 보기·격려)까지만 받음 */
  solo: boolean;
  misconceptionId: string | null;
  seconds: number;
  hintLevel: number;
  refused: boolean;
};

const normalize = (s: string) => s.trim().replace(/\s+/g, "");
const isNumeric = (s: string) => /^\d+$/.test(s);

function sameAnswer(given: string, answer: string): boolean {
  const g = normalize(given);
  const a = normalize(answer);
  if (isNumeric(a)) return isNumeric(g) && Number(g) === Number(a); // "05" = "5"
  return g === a;
}

export function judgeItem(item: QuizItem, res: QuizResponse): QuizJudged {
  const given = res.given === null ? null : normalize(res.given);
  const correct = given !== null && sameAnswer(given, item.answer);
  const hintLevel = Math.max(0, Math.min(4, res.hintLevel ?? 0));
  let verdict: Verdict = "wrong";
  if (correct) {
    // 생각 문제는 빠르기를 따지지 않는다. 힌트 L2 이상을 받으면 약한 정답
    const fast = item.target === "think" || (res.seconds <= item.fastSeconds && !res.countedOneByOne);
    verdict = fast && hintLevel <= 1 ? "strong" : "weak";
  }
  const trapKey = given === null ? null : (Object.keys(item.traps).find((k) => sameAnswer(given, k)) ?? null);
  return {
    templateId: item.templateId,
    objectiveId: item.objectiveId,
    kind: item.kind,
    level: item.level,
    target: item.target,
    verdict,
    correct,
    solo: correct && hintLevel <= 1,
    misconceptionId: !correct && trapKey ? item.traps[trapKey] : null,
    seconds: res.seconds,
    hintLevel,
    refused: res.refused ?? false,
  };
}

// ───────────────────────── 완료 기준 (curriculum 03장) ─────────────────────────

/** 혼자 해 보기 퀴즈 문제 수 */
export const QUIZ_SIZE = 5;
/** 그중 혼자 맞혀야 하는 수 */
export const QUIZ_PASS = 4;
/** 생각 목표: 맞는 방법·이유를 고른 횟수 */
export const THINK_PASS = 2;

/** 계산 목표 통과: 최근 퀴즈 5문제 중 혼자 맞힘 4개 이상, 그중 이야기 문제 1개 이상 */
export function calcPassed(quiz: QuizJudged[]): boolean {
  const last = quiz.filter((j) => j.target === "calc").slice(-QUIZ_SIZE);
  if (last.length < QUIZ_SIZE) return false;
  return last.filter((j) => j.solo).length >= QUIZ_PASS && last.some((j) => j.kind === "story" && j.solo);
}

/** 생각 목표 통과: 맞는 생각을 2번 이상 (수업의 생각 고르기·자룡이 실수 찾기·생각 문제를 합친 수) */
export function thinkPassed(soundCount: number): boolean {
  return soundCount >= THINK_PASS;
}

// ───────────────────────── 정답 새어 나감 검사 ─────────────────────────

/**
 * 말 속에 이 문제의 정답이 들어 있는지 (힌트, 그리고 6-6의 자룡이 대화에 쓴다).
 * - 숫자 정답: 그 숫자, 물건 셀 때 읽기(셋), 단위 앞 읽기(세 개·세 살 …).
 * - 말 정답: 그 말 그대로 (모양은 이름도: triangle → 세모).
 * - 문제 말(say)에 이미 들어 있는 것은 정답을 새로 알려 주는 게 아니므로 보지 않는다
 *   (예: "4는 2와 몇?"의 정답 2, "세모는 어느 것?"의 세모).
 * - 맞아/틀려 문제는 '맞아', '틀려', '맞는 말', '틀린 말'을 본다.
 */
export function mentionsAnswer(text: string, item: QuizItem): boolean {
  const t = text.replace(/\s+/g, " ");
  const say = item.say;
  const hit = (needle: string | RegExp) => (typeof needle === "string" ? t.includes(needle) && !say.includes(needle) : needle.test(t) && !needle.test(say));
  const a = item.answer;
  if (isNumeric(a)) {
    const n = Number(a);
    if (hit(new RegExp(`(?<![0-9])${n}(?![0-9])`))) return true;
    if (n >= 1 && n <= 10) {
      // '하나씩', '하나도', '셋째'처럼 수를 말하지 않는 말은 뺀다
      const plain = t.replace(/하나씩|하나도|하나하나|(하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉)째/g, "");
      if (plain.includes(NATIVE[n]) && !say.includes(NATIVE[n])) return true;
      if (hit(new RegExp(`(^|[^가-힣])${COUNTER[n]} ?(개|명|살|장|층|칸)`))) return true;
    }
    return false;
  }
  if (a === YES || a === NO) return /맞아|틀려|맞는 말|틀린 말/.test(t);
  if (a in SHAPE_NAME) return hit(SHAPE_NAME[a as ShapeKind]);
  return hit(a);
}

/** 이 학습목표 문제들의 수 한계 (curriculum 단계 기준). 시나리오에서 검사 */
export function maxNumberForObjective(objectiveId: string): number {
  return objectiveById(objectiveId).stage === 0 ? 5 : 9;
}
