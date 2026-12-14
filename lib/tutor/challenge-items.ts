/**
 * AI 튜터 도전 문제 틀 (9-3 규칙, 9-4…9-7에서 학기별로 채운다).
 * 설계 원본: plan/ai-tutor-concept.md 16장 9단계, plan/ai-tutor-curriculum.md 각 목표의 '도전 활동'.
 *
 * - 같은 단원 안에서 한 번 더 생각하는 문제다. 다음 학년 내용(선행)이 아니다.
 * - 틀 id는 "0-1-1/challenge0"처럼 쓴다. 같은 틀·같은 씨앗이면 같은 문제다 (정답은 저장하지 않는다).
 * - 힌트는 2단계까지다 (L1 다시 보기·격려, L2 방법 귀띔). 그다음은 풀이를 보여 주고 끝낸다.
 * - QuizItem 모양으로 만들어 수업 화면·채점(judgeItem)을 그대로 쓴다. 생각 문제처럼 빠르기는 따지지 않는다.
 */

import { josa, seededRand, type ItemFormat, type Rand, type Scene, type ShapeKind, type Thing } from "./diagnosis";
import type { QuizItem } from "./items";

export type ChallengeDraft = {
  format: ItemFormat;
  say: string;
  text: string;
  scene: Scene | null;
  choices: string[] | null;
  answer: string;
  traps: Record<string, string>;
  /** L1 다시 보기·격려, L2 방법 귀띔. 정답을 말하지 않는다 */
  hints: [string, string];
  reveal: string;
};

type ChallengeGen = (r: Rand) => ChallengeDraft;

const FAST_STORY = 20;
const THINGS: Thing[] = ["사과", "별", "쿠키", "구슬", "귤"];
const NATIVE = ["영", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
const ORD = ["", "첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째"];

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

const SHAPE_NAME: Record<ShapeKind, string> = { circle: "동그라미", triangle: "세모", square: "네모" };
const LOOKS_LIKE: Record<ShapeKind, string[]> = {
  circle: ["동전", "접시", "시계"],
  triangle: ["피자 한 조각", "삼각김밥", "옷걸이"],
  square: ["책", "창문", "공책"],
};

// ───────────────────────── 학습목표별 도전 문제 ─────────────────────────

export const CHALLENGES: Record<string, ChallengeGen[]> = {
  // 흩어진 물건 세기: 세다가 멈춘 곳에서 이어 세기
  "0-1-1": [
    (r) => {
      const n = int(r, 4, 5);
      const thing = pick(r, THINGS);
      return {
        format: "number",
        say: `자룡이가 흩어진 ${josa(thing, "을", "를")} 세다가 '셋'에서 멈췄어. 아직 안 센 ${josa(thing, "이", "가")} ${NATIVE[n - 3]} 남았대. ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `'셋'까지 셌고, 안 센 것이 ${n - 3}개. 모두 몇 개?`,
        scene: { kind: "objects", thing, count: n, layout: "scattered" },
        choices: null,
        answer: String(n),
        traps: { "3": "0-1-1:a" },
        hints: ["괜찮아, 천천히 다시 들어 볼까? 이미 센 것과 아직 안 센 것이 있어.", "'셋' 다음부터 남은 것을 하나씩 이어서 세어 봐."],
        reveal: `'셋'까지 센 다음 ${NATIVE.slice(4, n + 1).join(", ")}. 그래서 모두 ${n}개야.`,
      };
    },
  ],
  // 숫자 보고 그만큼 놓기: 몇 개 더 놓아야 할까
  "0-1-2": [
    (r) => {
      const n = int(r, 4, 5);
      const k = int(r, 1, n - 2);
      const thing = pick(r, THINGS);
      return {
        format: "number",
        say: `접시에 ${josa(thing, "을", "를")} ${n}개 놓으려고 해. 지금 ${k}개 있어. 몇 개를 더 놓아야 할까?`,
        text: `${n}개 놓으려면, 지금 ${k}개. 몇 개 더?`,
        scene: { kind: "objects", thing, count: k, layout: "row" },
        choices: null,
        answer: String(n - k),
        traps: {},
        hints: ["괜찮아, 다시 생각해 보자. 지금 있는 것부터 세어 볼까?", `지금 있는 ${k}개 다음부터 ${n}이 될 때까지 손가락을 펴며 이어 세어 봐.`],
        reveal: `${k}개에서 ${n}까지 이어 세면 ${n - k}개를 더 놓아야 해.`,
      };
    },
  ],
  // 길게 늘어놓은 것과 모은 것: 어느 쪽이 몇 개 더 많은지
  "0-1-3": [
    (r) => {
      const few = int(r, 2, 3);
      const d = int(r, 1, 2);
      const many = few + d;
      const fewSide = pick(r, ["left", "right"] as const);
      const side = { left: "왼쪽", right: "오른쪽" } as const;
      const manySide = fewSide === "left" ? "right" : "left";
      const thing = pick(r, THINGS);
      const right = `${side[manySide]}이 ${d}개 더 많아`;
      const spreadWrong = `${side[fewSide]}이 ${d}개 더 많아`;
      return {
        format: "choose",
        say: `한쪽은 ${josa(thing, "이", "가")} 길게 퍼져 있고, 한쪽은 모여 있어. 어느 쪽이 몇 개 더 많을까?`,
        text: "어느 쪽이 몇 개 더 많을까?",
        scene: { kind: "groups", thing, left: fewSide === "left" ? few : many, right: fewSide === "left" ? many : few, spread: fewSide },
        choices: shuffled(r, [right, spreadWrong, "똑같아"]),
        answer: right,
        traps: { [spreadWrong]: "0-1-3:a" },
        hints: ["괜찮아, 길어 보이는 것에 속지 말고 다시 볼까?", "양쪽을 하나씩 짝지어 봐. 짝이 없이 남는 것이 몇 개인지 세어 봐."],
        reveal: `짝을 지으면 ${side[manySide]}에 ${d}개가 남아. 그래서 ${right}. 길게 퍼져 있다고 많은 게 아니야.`,
      };
    },
  ],
  // 가르기를 모두 찾기: 가른 것이 아닌 것 고르기
  "0-1-4": [
    (r) => {
      const n = int(r, 4, 5);
      const ways = Array.from({ length: n - 1 }, (_, i) => [i + 1, n - i - 1] as const);
      const pair = (a: number, b: number) => `${josa(a, "과", "와")} ${b}`;
      const goodText = shuffled(r, ways).slice(0, 2).map(([a, b]) => pair(a, b));
      const a = int(r, 1, n - 2);
      const b = pick(r, [n - a - 1, n - a + 1]);
      const bad = pair(a, b);
      return {
        format: "choose",
        say: `${josa(n, "을", "를")} 두 묶음으로 가른 것이 아닌 것은 무엇일까?`,
        text: `${josa(n, "을", "를")} 가른 것이 아닌 것은?`,
        scene: { kind: "objects", thing: "구슬", count: n, layout: "row" },
        choices: shuffled(r, [...goodText, bad]),
        answer: bad,
        traps: {},
        hints: ["괜찮아, 하나씩 다시 살펴볼까?", `두 묶음을 다시 모았을 때 ${josa(n, "이", "가")} 되는지 하나씩 세어 봐.`],
        reveal: `${a}개와 ${b}개를 모으면 ${a + b}개야. ${josa(n, "이", "가")} 아니라서 ${josa(n, "을", "를")} 가른 것이 아니야.`,
      };
    },
  ],
  // 하나 더 큰 수의 다음 수
  "0-1-5": [
    (r) => {
      const a = int(r, 1, 3);
      return {
        format: "number",
        say: `${a}보다 하나 더 큰 수가 있어. 그 수의 다음 수는 무엇일까?`,
        text: `${a}보다 하나 더 큰 수, 그 다음 수는?`,
        scene: null,
        choices: null,
        answer: String(a + 2),
        traps: {},
        hints: ["괜찮아, 한 걸음씩 가 보자. 먼저 하나 더 큰 수를 떠올려 봐.", "하나 더 큰 수를 찾았으면, 거기서 한 번 더 다음 수로 가 봐."],
        reveal: `${a}보다 하나 더 큰 수는 ${a + 1}, 그 다음 수는 ${a + 2}야.`,
      };
    },
  ],
  // 주변에서 모양 찾기
  "0-1-6": [
    (r) => {
      const shape = pick(r, ["circle", "triangle", "square"] as const);
      const others = (["circle", "triangle", "square"] as const).filter((s) => s !== shape);
      const right = pick(r, LOOKS_LIKE[shape]);
      const choices = shuffled(r, [right, ...others.map((s) => pick(r, LOOKS_LIKE[s]))]);
      return {
        format: "choose",
        say: `우리 주변에서 ${SHAPE_NAME[shape]} 모양을 닮은 것은 무엇일까?`,
        text: `${SHAPE_NAME[shape]} 모양을 닮은 것은?`,
        scene: { kind: "figure", shape, rotation: 0 },
        choices,
        answer: right,
        traps: {},
        hints: ["괜찮아, 하나씩 머릿속에 그려 볼까?", `${SHAPE_NAME[shape]}의 뾰족한 곳과 둥근 곳을 떠올리고, 그런 물건을 골라 봐.`],
        reveal: `${josa(right, "은", "는")} ${SHAPE_NAME[shape]} 모양을 닮았어.`,
      };
    },
  ],
  // 주사위 눈처럼 바로 알기: 5와 몇
  "1-1-2": [
    (r) => {
      const n = int(r, 6, 9);
      return {
        format: "number",
        say: "하나씩 세지 말고 바로 알아볼 수 있을까? 칸에 동그라미가 모두 몇 개일까?",
        text: "하나씩 세지 말고, 모두 몇 개?",
        scene: { kind: "ten_frame", filled: n },
        choices: null,
        answer: String(n),
        traps: { [String(n - 1)]: "1-1-2:a", [String(n + 1)]: "1-1-2:b" },
        hints: ["괜찮아, 다시 볼까? 윗줄과 아랫줄을 따로 봐.", "윗줄은 꽉 찬 다섯이야. 다섯 다음부터 아랫줄을 이어 세어 봐."],
        reveal: `윗줄이 다섯, 아랫줄이 ${n - 5}개. 다섯에서 이어 세면 ${n}개야.`,
      };
    },
  ],
  // 거꾸로 순서: 앞에서 몇째 → 뒤에서 몇째
  "1-1-3": [
    (r) => {
      const len = int(r, 5, 7);
      const k = int(r, 2, len - 1);
      const back = len - k + 1;
      const things = Array.from({ length: len }, () => pick(r, THINGS));
      return {
        format: "number",
        say: `${len}개가 한 줄로 서 있어. 동그라미 친 것은 앞에서 ${ORD[k]}야. 뒤에서는 몇째일까? 숫자로 눌러 줘.`,
        text: `앞에서 ${ORD[k]}, 뒤에서는 몇째?`,
        scene: { kind: "line", things, mark: k - 1 },
        choices: null,
        answer: String(back),
        traps: {},
        hints: ["괜찮아, 다시 보자. 왼쪽이 앞이고 오른쪽 끝이 뒤야.", "오른쪽 끝에서부터 첫째, 둘째… 하고 동그라미까지 세어 봐."],
        reveal: `뒤에서부터 세면 ${ORD.slice(1, back + 1).join(", ")}. 그래서 뒤에서 ${ORD[back]}야.`,
      };
    },
  ],
  // 2만큼 더 큰 수·작은 수
  "1-1-4": [
    (r) => {
      const up = r() < 0.5;
      const a = up ? int(r, 1, 7) : int(r, 3, 9);
      const ans = up ? a + 2 : a - 2;
      return {
        format: "number",
        say: `${a}보다 2만큼 더 ${up ? "큰" : "작은"} 수는 무엇일까?`,
        text: `${a}보다 2만큼 더 ${up ? "큰" : "작은"} 수는?`,
        scene: null,
        choices: null,
        answer: String(ans),
        traps: { [String(up ? a + 1 : a - 1)]: "1-1-4:a" },
        hints: ["괜찮아, 다시 생각해 보자. 2만큼이면 몇 번 움직이면 될까?", `${a}에서 ${up ? "다음 수로" : "앞의 수로"} 한 번, 또 한 번 가 봐.`],
        reveal: `${a}에서 ${up ? "다음 수로" : "앞의 수로"} 두 번 가면 ${ans}야.`,
      };
    },
  ],
  // 세 수 비교
  "1-1-6": [
    (r) => {
      const nums = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
      const big = r() < 0.5;
      const ans = big ? Math.max(...nums) : Math.min(...nums);
      return {
        format: "choose",
        say: `${nums.join(", ")} 중에서 가장 ${big ? "큰" : "작은"} 수는 무엇일까?`,
        text: `${nums.join(", ")} 중 가장 ${big ? "큰" : "작은"} 수는?`,
        scene: null,
        choices: nums.map(String),
        answer: String(ans),
        traps: {},
        hints: ["괜찮아, 두 수씩 먼저 비교해 볼까?", `1부터 세어 갈 때 ${big ? "가장 나중에" : "가장 먼저"} 나오는 수를 찾아봐.`],
        reveal: `1부터 세면 ${[...nums].sort((x, y) => x - y).join(", ")} 순서로 나와. 가장 ${big ? "큰" : "작은"} 수는 ${ans}야.`,
      };
    },
  ],
};

// ───────────────────────── 만들기 ─────────────────────────

export const challengeTemplateId = (objectiveId: string, variant: number) => `${objectiveId}/challenge${variant}`;
export const isChallengeTemplate = (templateId: string) => /\/challenge\d+$/.test(templateId);

export function hasChallenge(objectiveId: string): boolean {
  return (CHALLENGES[objectiveId]?.length ?? 0) > 0;
}

export function challengeTemplates(objectiveId: string): string[] {
  return (CHALLENGES[objectiveId] ?? []).map((_, i) => challengeTemplateId(objectiveId, i));
}

/** 틀 + 씨앗 → 문제. 생각 문제 모양(kind think, 난이도 3)으로 만든다 */
export function makeChallengeItem(templateId: string, seed: number): QuizItem {
  const m = /^(.+)\/challenge(\d+)$/.exec(templateId);
  const gen = m ? CHALLENGES[m[1]]?.[Number(m[2])] : undefined;
  if (!m || !gen) throw new Error(`알 수 없는 도전 문제 틀: ${templateId}`);
  const d = gen(seededRand(seed));
  return {
    templateId,
    objectiveId: m[1],
    kind: "think",
    level: 3,
    target: "think",
    format: d.format,
    say: d.say,
    text: d.text,
    scene: d.scene,
    choices: d.choices,
    answer: d.answer,
    traps: d.traps,
    fastSeconds: FAST_STORY,
    // 힌트는 L2까지만 쓴다 (quiz.ts maxHint). L3·L4 칸은 L2를 그대로 둔다
    hints: [d.hints[0], d.hints[1], d.hints[1], d.hints[1]],
    reveal: d.reveal,
  };
}

export function allChallengeTemplates(): string[] {
  return Object.keys(CHALLENGES).flatMap(challengeTemplates);
}
