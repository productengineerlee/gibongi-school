/**
 * AI 튜터 도전 문제 틀 (9-3 규칙, 9-4…9-7에서 학기별로 채운다).
 * 설계 원본: plan/ai-tutor-concept.md 16장 9단계, plan/ai-tutor-curriculum.md 각 목표의 '도전 활동'.
 *
 * - 같은 단원 안에서 한 번 더 생각하는 문제다. 다음 학년 내용(선행)이 아니다.
 * - 틀 id는 "0-1-1/challenge0"처럼 쓴다. 같은 틀·같은 씨앗이면 같은 문제다 (정답은 저장하지 않는다).
 * - 힌트는 2단계까지다 (L1 다시 보기·격려, L2 방법 귀띔). 그다음은 풀이를 보여 주고 끝낸다.
 * - QuizItem 모양으로 만들어 수업 화면·채점(judgeItem)을 그대로 쓴다. 생각 문제처럼 빠르기는 따지지 않는다.
 */

import { josa, seededRand, type ItemFormat, type OutlineKind, type Rand, type Scene, type ShapeKind, type Thing, type TokenColor } from "./diagnosis";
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
const MINUS = "−";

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

/** 3시 5분, 4시 (0분이면 '분'을 쓰지 않는다) */
const timeOf = (h: number, m: number) => (m === 0 ? `${h}시` : `${h}시 ${m}분`);
/** 2 m 30 cm */
const mcm = (m: number, cm: number) => (cm === 0 ? `${m} m` : `${m} m ${cm} cm`);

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
        hints: ["괜찮아, 다시 생각해 보자. 지금 있는 것부터 세어 볼까?", `지금 있는 ${k}개 다음부터 ${josa(n, "이", "가")} 될 때까지 손가락을 펴며 이어 세어 봐.`],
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
        reveal: `${a}보다 하나 더 큰 수는 ${a + 1}, 그 다음 수는 ${josa(a + 2, "이야", "야")}.`,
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
        reveal: `${a}에서 ${up ? "다음 수로" : "앞의 수로"} 두 번 가면 ${josa(ans, "이야", "야")}.`,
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
        reveal: `1부터 세면 ${[...nums].sort((x, y) => x - y).join(", ")} 순서로 나와. 가장 ${big ? "큰" : "작은"} 수는 ${josa(ans, "이야", "야")}.`,
      };
    },
  ],

  // ── 1-2 여러 가지 모양 ──
  // 분류 기준 바꾸기: 모양으로 / 색깔로
  "1-2-1": [
    (r) => {
      const [c1, c2] = shuffled(r, ["빨간", "파란", "노란"]).slice(0, 2);
      const ball = pick(r, ["축구공", "농구공"]);
      const box = pick(r, ["주사위", "선물 상자"]);
      const byShape = r() < 0.5;
      const sameShape = `${c2} ${ball}`;
      const sameColor = `${c1} ${box}`;
      return {
        format: "choose",
        say: `${c1} ${ball}, ${c2} ${ball}, ${c1} ${box}가 있어. ${byShape ? "모양으로" : "색깔로"} 나누면 ${c1} ${josa(ball, "과", "와")} 같은 묶음에 들어가는 것은 무엇일까?`,
        text: `${byShape ? "모양으로" : "색깔로"} 나누면 ${c1} ${josa(ball, "과", "와")} 같은 묶음은?`,
        scene: null,
        choices: shuffled(r, [sameShape, sameColor]),
        answer: byShape ? sameShape : sameColor,
        traps: byShape ? { [sameColor]: "1-2-1:a" } : {},
        hints: ["괜찮아, 다시 들어 볼까? 무엇으로 나누는지가 중요해.", byShape ? "모양으로 나눌 때는 색깔을 잊고 생긴 모습만 봐." : "색깔로 나눌 때는 모양을 잊고 색깔만 봐."],
        reveal: byShape ? `모양으로 나누면 ${josa(ball, "은", "는")} 색이 달라도 같은 묶음이야. 그래서 ${josa(sameShape, "이야", "야")}.` : `색깔로 나누면 ${c1} 것끼리 같은 묶음이야. 그래서 ${josa(sameColor, "이야", "야")}.`,
      };
    },
  ],
  // 일부만 보고 모양 맞히기: 위에서 본 모습
  "1-2-2": [
    (r) => {
      const top = pick(r, ["circle", "square"] as const);
      return {
        format: "choose",
        say: `물건을 위에서 내려다봤더니 ${top === "circle" ? "동그라미" : "네모"}로 보였어. 이 물건이 될 수 없는 모양은 무엇일까?`,
        text: `위에서 보니 ${top === "circle" ? "동그라미" : "네모"}. 될 수 없는 모양은?`,
        scene: { kind: "figure", shape: top, rotation: 0 },
        choices: shuffled(r, ["box", "cylinder", "ball"]),
        answer: top === "circle" ? "box" : "ball",
        traps: {},
        hints: ["괜찮아, 세 모양을 하나씩 위에서 내려다본다고 생각해 볼까?", `위에서 봤을 때 ${top === "circle" ? "동그라미가 아닌" : "네모가 될 수 없는"} 모양을 찾아봐.`],
        reveal:
          top === "circle"
            ? "둥근기둥과 공은 위에서 보면 동그라미야. 상자 모양은 위에서 보면 네모라서 될 수 없어."
            : "상자 모양은 위에서 보면 네모야. 공 모양은 어디서 봐도 동그라미라서 될 수 없어. (둥근기둥은 눕히면 위에서 네모로 보여.)",
      };
    },
  ],

  // ── 1-3 덧셈과 뺄셈 ──
  // 가르는 방법 모두 찾기
  "1-3-1": [
    (r) => {
      const n = int(r, 5, 9);
      return {
        format: "number",
        say: `${josa(n, "을", "를")} 두 수로 가르는 방법은 모두 몇 가지일까? 1과 ${n - 1}, ${josa(n - 1, "과", "와")} 1처럼 순서가 바뀌면 다른 방법으로 세어 줘. 0은 쓰지 않아.`,
        text: `${josa(n, "을", "를")} 두 수로 가르는 방법은 모두 몇 가지? (순서가 다르면 다른 방법, 0은 안 씀)`,
        scene: { kind: "objects", thing: "구슬", count: n, layout: "row" },
        choices: null,
        answer: String(n - 1),
        traps: {},
        hints: ["괜찮아, 차근차근 찾아볼까? 한쪽 묶음에 하나, 둘, 셋… 넣어 봐.", "한쪽 묶음의 수가 바뀔 때마다 새 방법이야. 한쪽이 가장 클 때까지 세어 봐."],
        reveal: `한쪽에 1부터 ${n - 1}까지 넣을 수 있어. 그래서 모두 ${n - 1}가지야.`,
      };
    },
  ],
  // 그림 보고 덧셈 이야기 만들기
  "1-3-2": [
    (r) => {
      const a = int(r, 2, 5);
      const b = int(r, 2, 9 - a);
      const thing = pick(r, THINGS);
      const right = `${thing} ${a}개와 ${b}개를 모으면 ${a + b}개`;
      const wrongSum = `${thing} ${a}개와 ${b}개를 모으면 ${a + b - 1}개`;
      const wrongOp = `${thing} ${a + b}개에서 ${b}개를 덜면 ${a}개`;
      return {
        format: "choose",
        say: "그림에 맞는 덧셈 이야기는 어느 것일까?",
        text: "그림에 맞는 덧셈 이야기는?",
        scene: { kind: "groups", thing, left: a, right: b, spread: "left" },
        choices: shuffled(r, [right, wrongSum, wrongOp]),
        answer: right,
        traps: { [wrongSum]: "1-3-3:b" },
        hints: ["괜찮아, 그림과 이야기를 하나씩 맞춰 볼까?", "덧셈 이야기는 두 묶음을 모으는 이야기야. 모은 수도 맞는지 세어 봐."],
        reveal: `왼쪽 ${a}개와 오른쪽 ${b}개를 모으면 ${a + b}개야. 그래서 '${right}'.`,
      };
    },
  ],
  // 큰 수부터 이어 세기
  "1-3-3": [
    (r) => {
      const small = int(r, 1, 3);
      const big = int(r, 5, 9 - small);
      return {
        format: "number",
        say: `${small} + ${josa(big, "을", "를")} 이어 세기로 하려고 해. 가장 적게 세려면 몇 번만 세면 될까?`,
        text: `${small} + ${big}, 가장 적게 이어 세면 몇 번?`,
        scene: { kind: "number_sentence", text: `${small} + ${big}` },
        choices: null,
        answer: String(small),
        traps: { [String(big)]: "1-3-3:a" },
        hints: ["괜찮아, 어느 수에서 시작하면 좋을지 생각해 볼까?", "큰 수를 마음속에 넣어 두고 시작하면, 작은 수만큼만 세면 돼."],
        reveal: `${big}에서 시작하면 ${small}번만 세면 돼. 더하는 순서를 바꿔도 답은 같아.`,
      };
    },
  ],
  // 뺄셈 이야기 고르기
  "1-3-4": [
    (r) => {
      const a = int(r, 5, 9);
      const b = int(r, 2, a - 1);
      const thing = pick(r, ["사탕", "딱지", "구슬"]);
      const right = `${thing} ${a}개 중에서 ${b}개를 친구에게 주었어`;
      const plus = `${thing} ${a}개에 ${b}개를 더 받았어`;
      const flipped = `${thing} ${b}개 중에서 ${a}개를 친구에게 주었어`;
      return {
        format: "choose",
        say: `${a} ${MINUS} ${b}에 맞는 이야기는 어느 것일까?`,
        text: `${a} ${MINUS} ${b}에 맞는 이야기는?`,
        scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
        choices: shuffled(r, [right, plus, flipped]),
        answer: right,
        traps: { [flipped]: "1-3-4:a" },
        hints: ["괜찮아, 이야기마다 식으로 바꿔 볼까?", "빼기 이야기는 처음 수에서 줄어드는 이야기야. 처음에 있던 수가 무엇인지 봐."],
        reveal: `처음에 ${a}개가 있고 ${b}개가 줄어드는 이야기가 ${a} ${MINUS} ${josa(b, "이야", "야")}.`,
      };
    },
  ],
  // 덧셈으로 뺄셈 확인하기
  "1-3-5": [
    (r) => {
      const a = int(r, 6, 9);
      let b = int(r, 2, a - 2);
      if (a - b === b) b += 1; // 남은 수와 뺀 수가 같으면 보기가 겹친다
      const c = a - b;
      const right = `${c} + ${b}`;
      return {
        format: "choose",
        say: `${a} ${MINUS} ${b} = ${josa(c, "이", "가")} 맞는지 덧셈으로 확인하려면 어떤 덧셈을 하면 될까?`,
        text: `${a} ${MINUS} ${b} = ${c}, 어떤 덧셈으로 확인할까?`,
        scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b} = ${c}` },
        choices: shuffled(r, [right, `${a} + ${b}`, `${a} + ${c}`]),
        answer: right,
        traps: {},
        hints: ["괜찮아, 빼기를 거꾸로 생각해 볼까?", "남은 것과 뺀 것을 다시 모으면 처음 수가 돼야 해."],
        reveal: `남은 ${josa(c, "과", "와")} 뺀 ${josa(b, "을", "를")} 모으면 ${josa(a, "이", "가")} 돼. 그래서 덧셈 ${josa(right, "을", "를")} 해 보면 돼.`,
      };
    },
  ],
  // 필요 없는 정보가 섞인 이야기
  "1-3-7": [
    (r) => {
      const a = int(r, 5, 9);
      const b = int(r, 1, a - 2);
      const c = int(r, 1, 9 - a);
      return {
        format: "number",
        say: `바구니에 사과 ${a}개와 귤 ${c}개가 있었어. 자룡이가 사과 ${b}개를 먹었어. 남은 사과는 몇 개일까?`,
        text: `사과 ${a}개, 귤 ${c}개. 사과 ${b}개를 먹었어. 남은 사과는?`,
        scene: null,
        choices: null,
        answer: String(a - b),
        traps: { [String(a + c - b)]: "1-3-7:a" },
        hints: ["괜찮아, 질문을 다시 들어 볼까? 무엇이 남았는지 물었지?", "사과만 물었으니까 귤은 빼고 생각해. 사과가 처음에 몇 개였는지부터 봐."],
        reveal: `사과만 생각하면 ${a}개에서 ${b}개를 먹어서 ${a - b}개가 남아. 귤은 묻지 않았어.`,
      };
    },
  ],

  // ── 1-4 비교하기 ──
  // 구부러진 줄 비교
  "1-4-1": [
    (r) => {
      const thing = pick(r, ["줄", "끈", "리본"]);
      const right = `구불구불한 ${thing}`;
      const choices = shuffled(r, [right, `곧은 ${thing}`, "똑같아"]);
      return {
        format: "choose",
        say: `구불구불한 ${josa(thing, "과", "와")} 곧은 ${josa(thing, "이", "가")} 있어. 두 ${thing} 모두 양쪽 끝이 같은 자리에 있어. 쭉 펴면 어느 ${josa(thing, "이", "가")} 더 길까?`,
        text: `양 끝이 같은 구불구불한 ${josa(thing, "과", "와")} 곧은 ${thing}. 펴면 어느 쪽이 더 길까?`,
        scene: null,
        choices,
        answer: right,
        traps: { 똑같아: "1-4-1:a" },
        hints: ["괜찮아, 끝만 보지 말고 가운데도 떠올려 볼까?", "구불구불한 것을 쭉 펴면 어떻게 될지 생각해 봐. 펴면 끝이 어디까지 갈까?"],
        reveal: `구불구불한 ${josa(thing, "은", "는")} 펴면 더 멀리 뻗어. 그래서 ${josa(right, "이", "가")} 더 길어.`,
      };
    },
  ],
  // 시소 세 번 비교
  "1-4-2": [
    (r) => {
      const [a, b, c] = shuffled(r, [["곰", "🐻"], ["토끼", "🐰"], ["쥐", "🐭"], ["고양이", "🐱"]] as const).slice(0, 3);
      const askHeavy = r() < 0.5;
      return {
        format: "choose",
        say: `그림처럼 ${josa(a[0], "과", "와")} ${josa(b[0], "이", "가")} 시소를 타면 ${a[0]} 쪽이 내려가. ${josa(b[0], "과", "와")} ${josa(c[0], "이", "가")} 타면 ${b[0]} 쪽이 내려가. 셋 중 가장 ${askHeavy ? "무거운" : "가벼운"} 동물은?`,
        text: `${a[0]} > ${b[0]}, ${b[0]} > ${c[0]} (시소). 가장 ${askHeavy ? "무거운" : "가벼운"} 동물은?`,
        scene: { kind: "seesaw", left: a[1], right: b[1], down: "left" },
        choices: shuffled(r, [a[0], b[0], c[0]]),
        answer: askHeavy ? a[0] : c[0],
        traps: {},
        hints: ["괜찮아, 시소 두 번을 하나씩 떠올려 볼까? 내려간 쪽이 더 무거워.", "두 번 모두 나온 동물을 가운데에 놓고, 무거운 순서대로 줄 세워 봐."],
        reveal: `무거운 순서는 ${a[0]}, ${b[0]}, ${c[0]}야. 가장 ${askHeavy ? "무거운" : "가벼운"} 동물은 ${josa(askHeavy ? a[0] : c[0], "이야", "야")}.`,
      };
    },
  ],
  // 그릇 옮겨 붓기
  "1-4-4": [
    (r) => {
      const overflow = r() < 0.5;
      return {
        format: "choose",
        say: `가 그릇에 물을 가득 채워서 나 그릇에 모두 부었더니 ${overflow ? "물이 넘쳤어" : "나 그릇이 다 차지 않았어"}. 어느 그릇에 물을 더 많이 담을 수 있을까?`,
        text: `가 → 나에 부었더니 ${overflow ? "넘쳤어" : "다 차지 않았어"}. 더 많이 담는 그릇은?`,
        scene: { kind: "cups", a: { width: 2, level: 5 }, b: { width: 2, level: 0 } },
        choices: ["가", "나", "똑같아"],
        answer: overflow ? "가" : "나",
        traps: {},
        hints: ["괜찮아, 물이 어떻게 됐는지 다시 들어 볼까?", overflow ? "넘쳤다는 건 나 그릇에 다 들어가지 않았다는 뜻이야." : "다 차지 않았다는 건 나 그릇에 자리가 남았다는 뜻이야."],
        reveal: overflow ? "가 그릇의 물이 나 그릇에 다 들어가지 않고 넘쳤어. 그래서 가 그릇에 더 많이 담을 수 있어." : "가 그릇의 물을 다 부어도 나 그릇에 자리가 남았어. 그래서 나 그릇에 더 많이 담을 수 있어.",
      };
    },
  ],

  // ── 1-5 50까지의 수 ──
  // 10 짝꿍 빨리 찾기
  "1-5-1": [
    (r) => {
      const a = int(r, 1, 9);
      const pair = (x: number, y: number) => `${josa(x, "과", "와")} ${y}`;
      const right = pair(a, 10 - a);
      // 틀린 짝: 앞 수만 바꿔 합이 10이 아니게
      const [b, c] = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a)).slice(0, 2);
      const choices = shuffled(r, [right, pair(b, 10 - a), pair(c, 10 - a)]);
      return {
        format: "choose",
        say: "모으면 10이 되는 짝은 어느 것일까?",
        text: "모으면 10이 되는 짝은?",
        scene: null,
        choices,
        answer: right,
        traps: {},
        hints: ["괜찮아, 10칸 상자를 떠올려 볼까?", "한 수만큼 칸을 채웠을 때 빈칸이 다른 수와 같은지 봐."],
        reveal: `${josa(a, "과", "와")} ${josa(10 - a, "을", "를")} 모으면 10이야.`,
      };
    },
  ],
  // 묶음 바꾸기: 낱개가 10개를 넘을 때
  "1-5-3": [
    (r) => {
      const t = int(r, 1, 3);
      const o = int(r, 11, 15);
      const n = t * 10 + o;
      return {
        format: "number",
        say: `10개씩 ${t}묶음과 낱개 ${o}개가 있어. 모두 몇 개일까?`,
        text: `10개씩 ${t}묶음과 낱개 ${o}개는?`,
        scene: null,
        choices: null,
        answer: String(n),
        traps: { [`${t}${o}`]: "1-5-3:a", [String(t + o)]: "1-5-3:a" },
        hints: ["괜찮아, 낱개를 다시 볼까? 낱개가 10개보다 많아.", "낱개 10개를 한 묶음으로 바꿔 봐. 그러면 묶음은 몇 개, 낱개는 몇 개가 될까?"],
        reveal: `낱개 ${o}개 중 10개를 한 묶음으로 바꾸면 ${t + 1}묶음과 낱개 ${o - 10}개. 그래서 ${n}개야.`,
      };
    },
  ],
  // 거꾸로 세기: 몇십을 넘어
  "1-5-5": [
    (r) => {
      const t = int(r, 2, 4);
      const start = t * 10 + 1;
      const seq = [start, start - 1, start - 2];
      return {
        format: "number",
        say: `1씩 거꾸로 세고 있어. ${seq.join(", ")}, 그다음 수는 무엇일까?`,
        text: `${seq.join(", ")}, □ (거꾸로)`,
        scene: { kind: "number_sentence", text: `${seq.join(", ")}, □` },
        choices: null,
        answer: String(start - 3),
        traps: {},
        hints: ["괜찮아, 수가 하나씩 작아지고 있어. 마지막 수를 다시 볼까?", "낱개가 줄어들어. 묶음이 하나 줄었으니 낱개는 큰 수부터 하나씩 내려가."],
        reveal: `${seq.join(", ")} 다음은 ${josa(start - 3, "이야", "야")}. 1씩 작아져.`,
      };
    },
  ],
  // 세 수 비교 (두 자리)
  "1-5-6": [
    (r) => {
      const t = int(r, 1, 3);
      const bigOnes = t * 10 + int(r, 6, 9); // 묶음은 적지만 낱개가 큰 수 (함정)
      const nums = shuffled(r, [bigOnes, (t + 1) * 10 + int(r, 0, 3), t * 10 + int(r, 1, 4)]);
      const askBig = r() < 0.5;
      const ans = askBig ? Math.max(...nums) : Math.min(...nums);
      return {
        format: "choose",
        say: `${nums.join(", ")} 중에서 가장 ${askBig ? "큰" : "작은"} 수는 무엇일까?`,
        text: `${nums.join(", ")} 중 가장 ${askBig ? "큰" : "작은"} 수는?`,
        scene: null,
        choices: nums.map(String),
        answer: String(ans),
        traps: askBig ? { [String(bigOnes)]: "1-5-6:a" } : {},
        hints: ["괜찮아, 10개씩 묶음 수부터 볼까?", "묶음 수가 같은 수끼리는 낱개를 비교해. 묶음이 다르면 묶음만 보면 돼."],
        reveal: `가장 ${askBig ? "큰" : "작은"} 수는 ${josa(ans, "이야", "야")}. 묶음 수를 먼저 비교하고, 같으면 낱개를 비교해.`,
      };
    },
  ],
  // ── 2단계 (9-5) ──

  // 100 알아보기: 몇십에서 100까지 묶음 몇 개 더
  "2-1-2": [
    (r) => {
      const k = int(r, 5, 9);
      const thing = pick(r, ["밤", "귤", "사탕"]);
      return {
        format: "number",
        say: `${josa(thing, "이", "가")} 10개씩 묶음으로 ${k}묶음 있어. 100개가 되려면 10개씩 묶음이 몇 개 더 있어야 할까?`,
        text: `10개씩 ${k}묶음. 100개가 되려면 몇 묶음 더?`,
        scene: { kind: "bundles", tens: k, ones: 0 },
        choices: null,
        answer: String(10 - k),
        traps: { [String(100 - k * 10)]: "2-1-2:a" },
        hints: ["괜찮아, 다시 생각해 보자. 100은 99 바로 다음 수야. 100은 10개씩 묶음 몇 개일까?", "100의 묶음 수에서 지금 있는 묶음 수만큼 빼 봐."],
        reveal: `100은 10개씩 묶음 10개야. 지금 ${k}묶음이니까 ${10 - k}묶음이 더 있어야 해.`,
      };
    },
  ],
  // 수 배열표 빈칸 채우기: 아래로 한 칸, 오른쪽으로 한 칸
  "2-1-3": [
    (r) => {
      const c = int(r, 3, 7) * 10 + int(r, 1, 8);
      return {
        format: "choose",
        say: `수 배열표에서 ${c}의 바로 아래 칸으로 내려간 다음, 오른쪽으로 한 칸 가면 어떤 수가 있을까?`,
        text: `${c} → 아래로 한 칸 → 오른쪽으로 한 칸`,
        scene: null,
        choices: shuffled(r, [String(c + 11), String(c + 2), String(c + 20)]),
        answer: String(c + 11),
        traps: { [String(c + 2)]: "2-5-3:a" },
        hints: ["괜찮아, 수 배열표를 떠올려 볼까? 한 줄에 10칸이야.", "아래로 한 칸 가면 10 커지고, 오른쪽으로 한 칸 가면 1 커져. 차례로 해 봐."],
        reveal: `아래로 한 칸 가면 ${c + 10}, 오른쪽으로 한 칸 가면 ${josa(c + 11, "이야", "야")}.`,
      };
    },
  ],
  // 이야기로 세 수 식 만들기
  "2-2-1": [
    (r) => {
      const a = int(r, 2, 5);
      const b = int(r, 1, 9 - a);
      const c = int(r, 1, a + b - 1);
      const right = `${a} + ${b} ${MINUS} ${c}`;
      const allPlus = `${a} + ${b} + ${c}`;
      return {
        format: "choose",
        say: `버스에 ${a}명이 타고 있었어. 정류장에서 ${b}명이 타고, ${c}명이 내렸어. 이 이야기에 알맞은 식은 무엇일까?`,
        text: `${a}명, ${b}명 탐, ${c}명 내림. 알맞은 식은?`,
        scene: null,
        choices: shuffled(r, [right, `${a} ${MINUS} ${b} + ${c}`, allPlus]),
        answer: right,
        traps: { [allPlus]: "2-4-3:a" },
        hints: ["괜찮아, 이야기를 다시 들어 볼까? 일이 일어난 차례대로 식을 써.", "타면 더하고, 내리면 빼. 처음 수에서 시작해."],
        reveal: `${a}명에서 ${b}명이 타서 더하고, ${c}명이 내려서 빼. ${right} = ${a + b - c}.`,
      };
    },
  ],
  // 편한 순서 찾기: 네 수에서 10 짝꿍 찾기
  "2-2-3": [
    (r) => {
      const p = int(r, 1, 9);
      const q = int(r, 1, 9);
      const two = r() < 0.5;
      const x = int(r, 1, 4);
      const y = int(r, 1, 9 - x);
      const nums = two ? [p, q, 10 - p, 10 - q] : [p, x, 10 - p, y];
      const ans = two ? 20 : 10 + x + y;
      return {
        format: "number",
        say: `${josa(nums.join(" 더하기 "), "은", "는")} 얼마일까? 편한 순서로 더해 봐.`,
        text: `${nums.join(" + ")} = □`,
        scene: { kind: "number_sentence", text: nums.join(" + ") },
        choices: null,
        answer: String(ans),
        traps: { [String(ans - 1)]: "2-2-3:b" },
        hints: ["괜찮아, 네 수를 다시 볼까? 더하기만 있으면 순서를 바꿔도 돼.", "더해서 10이 되는 두 수를 먼저 짝지어 봐."],
        reveal: two
          ? `${p} + ${10 - p} = 10, ${q} + ${10 - q} = 10. 10 + 10 = 20이야.`
          : `${p} + ${10 - p} = 10을 먼저 만들고, ${x} + ${y} = ${x + y}. 10 + ${x + y} = ${josa(ans, "이야", "야")}.`,
      };
    },
  ],
  // 모양 조각으로 그림 만들기: 조각들의 꼭짓점 세기
  "2-3-1": [
    (r) => {
      const sq = int(r, 1, 2);
      const tri = int(r, 1, 3);
      const what = pick(r, [["집", "지붕"], ["로켓", "날개"], ["나무", "잎"]] as const);
      return {
        format: "number",
        say: `□ 모양 조각 ${sq}개와 △ 모양 조각 ${tri}개로 ${josa(what[0], "을", "를")} 만들었어. 조각들의 꼭짓점은 모두 몇 개일까?`,
        text: `□ 조각 ${sq}개, △ 조각 ${tri}개. 꼭짓점은 모두?`,
        scene: null,
        choices: null,
        answer: String(sq * 4 + tri * 3),
        traps: {},
        hints: ["괜찮아, 조각 하나씩 생각해 보자. □ 조각과 △ 조각은 꼭짓점이 몇 개씩일까?", "□ 조각들의 꼭짓점과 △ 조각들의 꼭짓점을 따로 세고 더해 봐."],
        reveal: `□ 조각은 꼭짓점 4개씩, △ 조각은 3개씩이야. ${sq * 4} + ${tri * 3} = ${josa(sq * 4 + tri * 3, "이야", "야")}.`,
      };
    },
  ],
  // 하루 일과와 시각 연결
  "2-3-2": [
    (r) => {
      const others = shuffled(r, [
        [7, "일어나기"],
        [8, "아침 먹기"],
        [3, "놀이터 가기"],
        [6, "저녁 먹기"],
      ] as [number, string][]).slice(0, 2);
      const [hour, act] = others[0];
      const plan = [...others, [12, "점심 먹기"] as [number, string]].sort((x, y) => (x[0] < 7 ? x[0] + 12 : x[0]) - (y[0] < 7 ? y[0] + 12 : y[0]));
      return {
        format: "choose",
        say: `자룡이의 하루야. ${plan.map(([h, a]) => `${h}시에 ${a}`).join(", ")}. 시계를 봐. 지금 자룡이는 무엇을 할 시간일까?`,
        text: plan.map(([h, a]) => `${h}시 ${a}`).join(" · "),
        scene: { kind: "clock", hour, minute: 0 },
        choices: shuffled(r, plan.map(([, a]) => a)),
        answer: act,
        traps: { "점심 먹기": "2-3-2:a" },
        hints: ["괜찮아, 시계를 다시 볼까? 짧은바늘과 긴바늘을 따로 봐.", "짧은바늘이 '몇 시'를 알려 줘. 그 시각에 하는 일을 찾아봐."],
        reveal: `짧은바늘이 ${josa(hour, "을", "를")} 가리키니까 ${hour}시. ${hour}시에는 ${act}야.`,
      };
    },
  ],
  // 여러 방법으로 풀기: 다른 수를 갈라 10 만들기
  "2-4-1": [
    (r) => {
      const [a, b] = shuffled(r, [6, 7, 8, 9]).slice(0, 2);
      return {
        format: "number",
        say: `자룡이는 ${a} + ${josa(b, "을", "를")} 풀 때 ${josa(b, "을", "를")} 갈라서 ${josa(a, "을", "를")} 10으로 만들었어. 이번에는 ${josa(a, "을", "를")} 갈라서 ${josa(b, "을", "를")} 10으로 만들어 보자. ${b}에게 몇을 보내야 할까?`,
        text: `${a} + ${b}: ${josa(a, "을", "를")} 갈라 ${josa(b, "을", "를")} 10으로. ${b}에게 몇을?`,
        scene: { kind: "number_sentence", text: `${a} + ${b}` },
        choices: null,
        answer: String(10 - b),
        traps: { [String(10 - a)]: "2-4-1:a" },
        hints: ["괜찮아, 다시 생각해 보자. 이번에 10이 되어야 하는 수는 어느 쪽일까?", `${b}에 몇을 더하면 10이 되는지 생각해 봐.`],
        reveal: `${b} + ${10 - b} = 10이니까 ${josa(a, "을", "를")} ${josa(10 - b, "과", "와")} ${josa(a - (10 - b), "으로", "로")} 갈라. 10 + ${a - (10 - b)} = ${a + b}. 어느 쪽을 갈라도 답은 같아.`,
      };
    },
  ],
  // 덧셈으로 확인하기
  "2-4-2": [
    (r) => {
      const o = int(r, 1, 5);
      const n = 10 + o;
      let b = int(r, o + 1, 9);
      if (b === 2 * o) b = b === 9 ? o + 1 : b + 1; // 틀린 답이 처음 수와 같아지지 않게
      const wrong = 10 + (b - o);
      const right = r() < 0.4;
      const said = right ? n - b : wrong;
      return {
        format: "number",
        say: `자룡이가 ${n} ${MINUS} ${josa(b, "을", "를")} ${josa(said, "이라고", "라고")} 했어. ${said} + ${josa(b, "을", "를")} 계산해서 확인해 봐. 바른 답은 얼마일까?`,
        text: `${n} ${MINUS} ${b} = ${said}? 덧셈으로 확인하고 바른 답을`,
        scene: { kind: "number_sentence", text: `${n} ${MINUS} ${b} = ${said}` },
        choices: null,
        answer: String(n - b),
        traps: right ? {} : { [String(wrong)]: "2-4-2:a" },
        hints: [`괜찮아, 다시 보자. 뺄셈 답에 빼는 수를 더하면 처음 수 ${josa(n, "이", "가")} 되어야 해.`, `자룡이 답에 빼는 수를 더해서 ${josa(n, "이", "가")} 되는지 계산해 봐. 아니면 ${n}에서 ${josa(o, "을", "를")} 먼저 빼서 10을 만들어 다시 풀어.`],
        reveal: right
          ? `${said} + ${b} = ${n}. 자룡이 답이 맞아. ${n} ${MINUS} ${b} = ${josa(n - b, "이야", "야")}.`
          : `${said} + ${b} = ${josa(said + b, "이라서", "라서")} ${josa(n, "이", "가")} 아니야. 바른 답은 ${josa(n - b, "이야", "야")}. ${n - b} + ${b} = ${n}.`,
      };
    },
  ],
  // 문제 만들기: 식에 맞는 이야기 고르기
  "2-4-3": [
    (r) => {
      const sub = r() < 0.5;
      const o = int(r, 1, 6);
      const n = 10 + o;
      const b = int(r, o + 1, 9);
      const a = int(r, 11 - b, 9);
      const expr = sub ? `${n} ${MINUS} ${b}` : `${a} + ${b}`;
      const big = sub ? n : Math.max(a, b);
      const small = sub ? b : Math.min(a, b);
      const addStory = sub ? `사탕 ${n}개가 있는데 ${b}개를 더 받았어. 모두 몇 개?` : `사탕 ${a}개가 있는데 ${b}개를 더 받았어. 모두 몇 개?`;
      const subStory = `사탕 ${big}개 중 ${small}개를 먹었어. 남은 것은 몇 개?`;
      return {
        format: "choose",
        say: `${expr}에 맞는 이야기 문제를 만들려고 해. 어느 이야기가 알맞을까?`,
        text: `${expr}에 맞는 이야기는?`,
        scene: { kind: "number_sentence", text: expr },
        choices: shuffled(r, [addStory, subStory]),
        answer: sub ? subStory : addStory,
        traps: sub ? { [addStory]: "2-4-3:a" } : {},
        hints: ["괜찮아, 식을 다시 볼까? 더하기인지 빼기인지 먼저 봐.", sub ? "빼기는 줄어들거나 남은 것을 묻는 이야기야." : "더하기는 많아지거나 모두를 묻는 이야기야."],
        reveal: sub ? `${josa(expr, "은", "는")} ${n}개에서 ${b}개가 줄어드는 이야기야. 먹고 남은 것을 묻는 이야기가 맞아.` : `${josa(expr, "은", "는")} ${a}개에 ${b}개가 더해지는 이야기야. 더 받아서 모두를 묻는 이야기가 맞아.`,
      };
    },
  ],
  // 자룡이에게 규칙 문제 내기: 규칙대로 바르게 늘어놓은 것 고르기
  "2-5-2": [
    (r) => {
      const unit = pick(r, [["○", "○", "△"], ["□", "△", "△"], ["△", "□", "○"], ["○", "□", "□"]]);
      const right = [...unit, ...unit].join("");
      const rotated = [...unit, unit[1], unit[2], unit[0]].join("");
      const lastOff = [...unit, unit[0], unit[1], unit[1] === unit[2] ? unit[0] : unit[1]].join("");
      const choices = [...new Set([right, rotated, lastOff, [...unit, ...unit.slice().reverse()].join("")])].slice(0, 3);
      return {
        format: "choose",
        say: `자룡이에게 규칙 문제를 내려고 해. ${unit.join("")} 묶음이 되풀이되도록 바르게 늘어놓은 것은 무엇일까?`,
        text: `${unit.join("")} 묶음이 되풀이되는 것은?`,
        scene: null,
        choices: shuffled(r, choices),
        answer: right,
        traps: {},
        hints: ["괜찮아, 하나씩 다시 볼까? 앞의 세 개와 뒤의 세 개를 나눠 봐.", "뒤의 세 개가 앞의 세 개와 똑같은 차례인지 확인해."],
        reveal: `${unit.join("")}, ${unit.join("")}처럼 묶음이 똑같이 되풀이돼야 해. 그래서 ${right}.`,
      };
    },
  ],
  // 규칙 있는 수 배열 만들기
  "2-5-3": [
    (r) => {
      if (r() < 0.5) {
        const s = int(r, 1, 20);
        const k = pick(r, [2, 3, 4, 5, 10]);
        return {
          format: "number",
          say: `자룡이가 ${s}에서 시작해서 ${k}씩 커지는 수 배열을 만들려고 해. ${s}, ${s + k}, … 다섯째 수는 무엇일까?`,
          text: `${s}에서 ${k}씩: ${s}, ${s + k}, □, □, □ 다섯째는?`,
          scene: { kind: "number_sentence", text: `${s}, ${s + k}, □, □, □` },
          choices: null,
          answer: String(s + 4 * k),
          traps: {},
          hints: ["괜찮아, 차근차근 해 보자. 셋째 수부터 하나씩 구해.", `앞의 수에 ${josa(k, "을", "를")} 더하면 다음 수야. 다섯째까지 이어 가.`],
          reveal: `${[0, 1, 2, 3, 4].map((i) => s + i * k).join(", ")}. 다섯째 수는 ${josa(s + 4 * k, "이야", "야")}.`,
        };
      }
      const s = int(r, 1, 5) * 10 + int(r, 1, 6);
      return {
        format: "number",
        say: `수 배열표에서 ${s}부터 오른쪽 아래로 한 칸씩 내려가며 수를 적었어. ${s}, ${s + 11}, ${s + 22}, 다음 수는 무엇일까?`,
        text: `${s}, ${s + 11}, ${s + 22}, □`,
        scene: { kind: "number_sentence", text: `${s}, ${s + 11}, ${s + 22}, □` },
        choices: null,
        answer: String(s + 33),
        traps: { [String(s + 32)]: "2-5-3:a" },
        hints: ["괜찮아, 이웃한 두 수가 얼마씩 커지는지 볼까?", "오른쪽 아래로 한 칸은 아래로 한 칸(10)과 오른쪽으로 한 칸(1)을 합친 거야."],
        reveal: `오른쪽 아래로 한 칸마다 11씩 커져. ${s + 22} 다음은 ${josa(s + 33, "이야", "야")}.`,
      };
    },
  ],
  // 어림하고 계산하기: 가장 가까운 몇십 고르기
  "2-6-1": [
    (r) => {
      const ta = int(r, 1, 5);
      const tb = int(r, 1, 8 - ta);
      const oa = int(r, 0, 3);
      const ob = int(r, 1, 4 - oa);
      const a = ta * 10 + oa;
      const b = tb * 10 + ob;
      const T = (ta + tb) * 10;
      return {
        format: "choose",
        say: `${a} + ${josa(b, "은", "는")} 어느 수에 가장 가까울까? 묶음끼리 먼저 더해서 어림해 봐.`,
        text: `${a} + ${b}에 가장 가까운 수는?`,
        scene: { kind: "number_sentence", text: `${a} + ${b}` },
        choices: shuffled(r, [String(T), String(T + 10), String(T + 20)]),
        answer: String(T),
        traps: {},
        hints: ["괜찮아, 낱개는 잠깐 두고 10개씩 묶음만 볼까?", "묶음끼리 더하면 몇십이 돼. 낱개는 모두 합쳐도 10이 안 돼."],
        reveal: `묶음끼리 ${ta} + ${josa(tb, "이니까", "니까")} ${T}에 가까워. 계산하면 ${a} + ${b} = ${josa(a + b, "이야", "야")}.`,
      };
    },
  ],
  // 필요 없는 정보가 섞인 이야기
  "2-6-3": [
    (r) => {
      const a = int(r, 4, 9) * 10 + int(r, 4, 9);
      const b = int(r, 1, Math.floor(a / 10) - 1) * 10 + int(r, 0, 3);
      const balls = int(r, 3, 9);
      return {
        format: "number",
        say: `운동장에 학생이 ${a}명 있었어. 공은 ${balls}개 있었어. 그중 ${b}명이 교실로 들어갔어. 운동장에 남은 학생은 몇 명일까?`,
        text: `학생 ${a}명, 공 ${balls}개, ${b}명이 들어감. 남은 학생은?`,
        scene: null,
        choices: null,
        answer: String(a - b),
        traps: { [String(a + b)]: "2-6-3:a" },
        hints: ["괜찮아, 이야기를 다시 들어 볼까? 무엇을 묻는지, 필요 없는 수는 무엇인지 찾아봐.", "공의 수는 학생과 상관없어. 학생 수만 가지고 계산해."],
        reveal: `공은 필요 없는 정보야. ${a} ${MINUS} ${b} = ${a - b}. 남은 학생은 ${a - b}명이야.`,
      };
    },
  ],

  // ───────────── 3단계 (2학년 1학기) ─────────────

  // 100을 10원짜리로 바꾸기
  "3-1-1": [
    (r) => {
      const k = int(r, 1, 9);
      return {
        format: "number",
        say: `자룡이 저금통에 100원짜리 동전 1개와 10원짜리 동전 ${k}개가 있어. 모두 10원짜리 동전으로 바꾸면 10원짜리는 몇 개일까?`,
        text: `100원 1개, 10원 ${k}개 → 모두 10원짜리로 바꾸면?`,
        scene: null,
        choices: null,
        answer: String(10 + k),
        traps: { [String(1 + k)]: "3-1-1:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 100원짜리 1개를 먼저 10원짜리로 바꿔 봐.", "10원짜리 몇 개가 모여야 100원이 되는지 떠올리고, 원래 있던 10원짜리와 합쳐."],
        reveal: `100원은 10원짜리 10개야. 원래 있던 ${k}개와 합치면 ${10 + k}개야.`,
      };
    },
  ],
  // 수 모형으로 같은 수를 여러 방법으로
  "3-1-3": [
    (r) => {
      const h = int(r, 2, 6);
      const t = int(r, 1, 8);
      const o = int(r, 1, 9);
      const n = h * 100 + t * 10 + o;
      return {
        format: "number",
        say: `수 모형으로 ${josa(n, "을", "를")} 나타냈어. 백 모형 1개를 십 모형으로 바꾸면, 십 모형은 모두 몇 개가 될까?`,
        text: `${n}: 백 모형 1개를 십 모형으로 바꾸면 십 모형은?`,
        scene: { kind: "blocks", hundreds: h, tens: t, ones: o },
        choices: null,
        answer: String(t + 10),
        traps: { [String(t + 1)]: "3-1-1:a" },
        hints: ["괜찮아, 그림을 다시 볼까? 지금 십 모형이 몇 개인지 먼저 세어 봐.", "백 모형 1개는 십 모형 몇 개와 같은지 떠올리고, 원래 있던 십 모형과 합쳐."],
        reveal: `백 모형 1개는 십 모형 10개야. 원래 ${t}개와 합치면 ${t + 10}개. 수는 그대로 ${josa(n, "이야", "야")}.`,
      };
    },
  ],
  // 숫자 카드 3장으로 가장 큰 수·작은 수
  "3-1-4": [
    (r) => {
      const withZero = r() < 0.5;
      const digits = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, withZero ? 2 : 3);
      if (withZero) digits.push(0);
      const cards = shuffled(r, digits);
      const big = r() < 0.4;
      const desc = [...digits].sort((a, b) => b - a);
      const asc = [...digits].sort((a, b) => a - b);
      if (asc[0] === 0) [asc[0], asc[1]] = [asc[1], asc[0]];
      const ans = Number((big ? desc : asc).join(""));
      return {
        format: "number",
        say: `숫자 카드 ${josa(cards.join(", "), "을", "를")} 한 번씩 써서 세 자리 수를 만들어. 만들 수 있는 가장 ${big ? "큰" : "작은"} 수는 무엇일까?`,
        text: `카드 ${cards.join(", ")} → 가장 ${big ? "큰" : "작은"} 세 자리 수는?`,
        scene: null,
        choices: null,
        answer: String(ans),
        traps: {},
        hints: [
          "괜찮아, 다시 생각해 볼까? 백의 자리 숫자가 수의 크기를 가장 크게 바꿔.",
          big ? "가장 큰 숫자부터 백, 십, 일의 자리에 차례로 놓아 봐." : "가장 작은 숫자부터 놓되, 0은 백의 자리에 올 수 없어.",
        ],
        reveal: big ? `큰 숫자부터 차례로 놓으면 ${josa(ans, "이야", "야")}.` : `작은 숫자부터 놓되 0은 맨 앞에 올 수 없어. 가장 작은 수는 ${josa(ans, "이야", "야")}.`,
      };
    },
  ],
  // 거꾸로 뛰어 세기
  "3-1-5": [
    (r) => {
      const h = int(r, 2, 8);
      const t = int(r, 0, 2);
      const o = int(r, 0, 9);
      const start = h * 100 + t * 10 + o;
      const k = int(r, t + 1, t + 3);
      const end = start - 10 * k;
      return {
        format: "number",
        say: `${josa(start, "에서", "에서")} 10씩 거꾸로 ${k}번 뛰어 세면 어떤 수가 될까?`,
        text: `${start}에서 10씩 거꾸로 ${k}번`,
        scene: null,
        choices: null,
        answer: String(end),
        traps: {},
        hints: ["괜찮아, 다시 해 볼까? 10씩 거꾸로 뛰면 십의 자리 숫자가 하나씩 작아져.", "십의 자리가 0에서 더 작아지면 백의 자리 숫자가 하나 줄고 십의 자리는 9가 돼."],
        reveal: `${[...Array(k + 1)].map((_, i) => start - 10 * i).join(", ")}. 그래서 ${josa(end, "이야", "야")}.`,
      };
    },
  ],
  // 빈칸에 들어갈 수 있는 숫자 모두 찾기
  "3-1-6": [
    (r) => {
      const a = int(r, 2, 8);
      const c = int(r, 2, 7);
      const b = int(r, 0, 9);
      const d = int(r, 0, 9);
      const count = 9 - c + (b > d ? 1 : 0);
      return {
        format: "number",
        say: `${a}□${b} > ${josa(`${a}${c}${d}`, "이", "가")} 되도록 □ 안에 넣을 수 있는 숫자는 모두 몇 개일까?`,
        text: `${a}□${b} > ${a}${c}${d}, □에 들어갈 수 있는 숫자는 몇 개?`,
        scene: { kind: "number_sentence", text: `${a}□${b} > ${a}${c}${d}` },
        choices: null,
        answer: String(count),
        traps: {},
        hints: [
          "괜찮아, 다시 생각해 볼까? 백의 자리는 같으니까 십의 자리를 비교해.",
          "□가 오른쪽 수의 십의 자리 숫자보다 클 때를 모두 세고, 같을 때는 일의 자리로 비교해 봐.",
        ],
        reveal:
          b > d
            ? `□가 ${c}보다 크면 되고, ${josa(c, "이어도", "여도")} 일의 자리 ${josa(b, "이", "가")} ${d}보다 커서 돼. 모두 ${count}개야.`
            : `□가 ${c}보다 커야 해. ${josa(c, "이면", "면")} 일의 자리 ${josa(b, "이", "가")} ${d}보다 크지 않아서 안 돼. 모두 ${count}개야.`,
      };
    },
  ],
  // 여러 가지 삼각형 (점 종이에 그린 다른 삼각형)
  "3-2-1": [
    (r) => {
      const real: OutlineKind[] = ["triangle", "right_triangle", "thin_triangle"];
      const fake: OutlineKind[] = ["open_triangle", "curved_triangle"];
      const nReal = int(r, 2, 3);
      const nFake = int(r, 1, 2);
      const items = shuffled(r, [...shuffled(r, real).slice(0, nReal), ...shuffled(r, fake).slice(0, nFake), pick(r, ["square", "circle", "quad"] as OutlineKind[])]).map((shape) => ({
        shape,
        rotation: pick(r, [0, 0, 20, -25, 45, 90]),
      }));
      return {
        format: "number",
        say: "친구들이 점 종이에 여러 가지 모양을 그렸어. 이 중 삼각형은 모두 몇 개일까?",
        text: "삼각형은 모두 몇 개?",
        scene: { kind: "outline", items },
        choices: null,
        answer: String(nReal),
        traps: { [String(nReal + nFake)]: "3-2-1:a" },
        hints: ["괜찮아, 모양을 하나씩 다시 볼까? 기울어지거나 길쭉해도 삼각형일 수 있어.", "선이 모두 곧은지, 빈틈없이 닫혀 있는지 하나씩 확인해 봐."],
        reveal: `곧은 선 3개로 닫혀 있는 모양만 삼각형이야. 열려 있거나 굽은 선이 있으면 삼각형이 아니야. 모두 ${nReal}개야.`,
      };
    },
  ],
  // 사각형을 잘라 삼각형 2개
  "3-2-2": [
    (r) => {
      const what = pick(r, ["변", "꼭짓점"]);
      return {
        format: "number",
        say: `사각형의 마주 보는 두 꼭짓점을 곧은 선으로 잇고 잘랐더니 삼각형 2개가 됐어. 두 삼각형의 ${josa(what, "을", "를")} 모두 합하면 몇 개일까?`,
        text: `사각형을 잘라 만든 삼각형 2개, ${what}의 수를 모두 합하면?`,
        scene: { kind: "outline", items: [{ shape: pick(r, ["square", "rectangle", "quad"] as OutlineKind[]), rotation: 0 }] },
        choices: null,
        answer: "6",
        traps: { "4": "3-2-2:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 자르고 나면 삼각형이 2개야.", `삼각형 하나의 ${josa(what, "이", "가")} 몇 개인지 떠올리고, 2개만큼 더해 봐.`],
        reveal: `삼각형 하나는 ${josa(what, "이", "가")} 3개야. 2개면 3 + 3 = 6개야.`,
      };
    },
  ],
  // 조각 2·3개로 같은 삼각형
  "3-2-3": [
    (r) => {
      const k = int(r, 2, 5);
      return {
        format: "number",
        say: `작은 삼각형 조각 2개를 붙이면 큰 삼각형 1개가 돼. 큰 삼각형을 ${k}개 만들려면 작은 삼각형 조각이 몇 개 필요할까?`,
        text: `작은 삼각형 2개 → 큰 삼각형 1개. 큰 삼각형 ${k}개에는?`,
        scene: { kind: "outline", items: [{ shape: "right_triangle", rotation: 0 }, { shape: "right_triangle", rotation: 90 }] },
        choices: null,
        answer: String(2 * k),
        traps: { [String(k)]: "3-2-3:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 큰 삼각형 하나마다 작은 조각이 똑같이 필요해.", "큰 삼각형을 하나 만들 때마다 작은 조각 수를 이어서 더해 봐."],
        reveal: `큰 삼각형 하나에 작은 조각 2개씩, ${k}개면 ${[...Array(k)].map(() => 2).join(" + ")} = ${2 * k}개야.`,
      };
    },
  ],
  // 설명만 듣고 쌓기
  "3-2-4": [
    (r) => {
      const n = int(r, 3, 4);
      const left = int(r, 1, 2);
      const right = int(r, 1, 2);
      const total = n + left + right;
      return {
        format: "number",
        say: `자룡이 설명대로 쌓아 봐. "1층에 쌓기나무 ${n}개를 옆으로 나란히 놓아. 맨 왼쪽 쌓기나무 위에 ${left}개, 맨 오른쪽 쌓기나무 위에 ${right}개를 더 쌓아." 쌓기나무는 모두 몇 개 필요할까?`,
        text: `1층 ${n}개, 맨 왼쪽 위 ${left}개, 맨 오른쪽 위 ${right}개. 모두?`,
        scene: null,
        choices: null,
        answer: String(total),
        traps: { [String(n)]: "3-2-4:a" },
        hints: ["괜찮아, 설명을 다시 들어 볼까? 1층과 그 위에 쌓은 것을 따로 세어 봐.", "1층의 수에 왼쪽 위와 오른쪽 위에 쌓은 수를 모두 더해."],
        reveal: `1층 ${n}개 + 왼쪽 위 ${left}개 + 오른쪽 위 ${right}개 = ${total}개야.`,
      };
    },
  ],
  // 여러 방법으로 계산하기 (십의 자리끼리, 일의 자리끼리)
  "3-3-1": [
    (r) => {
      const ta = int(r, 2, 5);
      const tb = int(r, 1, 8 - ta);
      const oa = int(r, 3, 9);
      const ob = int(r, 10 - oa, 9);
      const a = ta * 10 + oa;
      const b = tb * 10 + ob;
      return {
        format: "number",
        say: `자룡이는 ${a} + ${josa(b, "을", "를")} 이렇게 계산했어. 십끼리 ${ta * 10} + ${tb * 10} = ${(ta + tb) * 10}, 낱개끼리 ${oa} + ${ob} = ${oa + ob}. 두 결과를 합치면 얼마일까?`,
        text: `${josa((ta + tb) * 10, "과", "와")} ${josa(oa + ob, "을", "를")} 합치면?`,
        scene: { kind: "number_sentence", text: `${a} + ${b}` },
        choices: null,
        answer: String(a + b),
        traps: { [`${ta + tb}${oa + ob}`]: "3-3-1:b" },
        hints: ["괜찮아, 다시 볼까? 두 결과를 숫자로 나란히 붙여 쓰면 안 돼.", `${(ta + tb) * 10}에 ${josa(oa + ob, "을", "를")} 더해. 낱개 10개는 십 하나가 돼.`],
        reveal: `${(ta + tb) * 10} + ${oa + ob} = ${a + b}. 받아올려 계산한 것과 같아.`,
      };
    },
  ],
  // 덧셈으로 확인하기
  "3-3-3": [
    (r) => {
      const oa = int(r, 0, 6);
      const ob = int(r, oa + 1, 9);
      const ta = int(r, 4, 9);
      let tb = int(r, 1, ta - 2);
      if ((ta - tb) * 10 + oa - ob === tb * 10 + ob) tb -= 1; // 남은 수와 뺀 수가 같으면 보기가 겹친다
      const a = ta * 10 + oa;
      const b = tb * 10 + ob;
      const c = a - b;
      const right = `${c} + ${b}`;
      return {
        format: "choose",
        say: `자룡이가 ${a} ${MINUS} ${b} = ${josa(c, "이라고", "라고")} 계산했어. 맞는지 덧셈으로 확인하려면 어떤 덧셈을 해야 할까?`,
        text: `${a} ${MINUS} ${b} = ${c}, 확인하는 덧셈은?`,
        scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b} = ${c}` },
        choices: shuffled(r, [right, `${a} + ${b}`, `${a} + ${c}`]),
        answer: right,
        traps: { [`${a} + ${b}`]: "3-3-5:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 뺄셈의 답에 무엇을 더하면 처음 수로 돌아갈까?", "남은 수와 뺀 수를 더해서 처음 수가 되는지 보면 돼."],
        reveal: `남은 수 ${josa(c, "과", "와")} 뺀 수 ${josa(b, "을", "를")} 더하면 ${c} + ${b} = ${josa(a, "이", "가")} 돼. 그래서 계산이 맞아.`,
      };
    },
  ],
  // 몇십을 써서 계산하기 (두 수 모두 몇십에 가까울 때)
  "3-3-4": [
    (r) => {
      const t1 = int(r, 1, 4);
      const t2 = int(r, 1, 4);
      const a = t1 * 10 + 9;
      const b = t2 * 10 + 9;
      return {
        format: "number",
        say: `${a} + ${josa(b, "을", "를")} ${(t1 + 1) * 10} + ${josa((t2 + 1) * 10, "으로", "로")} 바꿔 생각해 보자. 바른 답은 얼마일까?`,
        text: `${a} + ${b} = □`,
        scene: { kind: "number_sentence", text: `${a} + ${b}` },
        choices: null,
        answer: String(a + b),
        traps: { [String(a + b + 2)]: "3-3-4:a", [String(a + b + 1)]: "3-3-4:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 두 수를 모두 1씩 크게 바꿨어.", `${(t1 + 1) * 10} + ${(t2 + 1) * 10}을 먼저 하고, 더 더한 만큼 빼 봐.`],
        reveal: `${(t1 + 1) * 10} + ${(t2 + 1) * 10} = ${(t1 + t2 + 2) * 10}. 1씩 두 번 더 더했으니 2를 빼면 ${josa(a + b, "이야", "야")}.`,
      };
    },
  ],
  // 세 수로 식 만들기
  "3-3-5": [
    (r) => {
      const a = int(r, 20, 49);
      const b = int(r, 11, a - 5);
      const c = a + b;
      const ok = [`${a} + ${b} = ${c}`, `${b} + ${a} = ${c}`, `${c} ${MINUS} ${a} = ${b}`, `${c} ${MINUS} ${b} = ${a}`];
      const bad = `${a} ${MINUS} ${b} = ${c}`;
      const shown = shuffled(r, ok).slice(0, 3);
      return {
        format: "choose",
        say: `세 수 ${a}, ${b}, ${josa(c, "으로", "로")} 식을 만들었어. 잘못 만든 식은 무엇일까?`,
        text: `${a}, ${b}, ${josa(c, "으로", "로")} 만든 식 중 틀린 것은?`,
        scene: null,
        choices: shuffled(r, [...shown, bad]),
        answer: bad,
        traps: {},
        hints: ["괜찮아, 다시 볼까? 세 수 중 가장 큰 수가 전체야.", "뺄셈식은 맨 앞에 전체가 와야 해. 식마다 계산해서 맞는지 확인해 봐."],
        reveal: `${josa(c, "이", "가")} 전체라서 뺄셈식은 맨 앞에 ${josa(c, "이", "가")} 와야 해. ${a} ${MINUS} ${josa(b, "은", "는")} ${josa(c, "이", "가")} 아니야.`,
      };
    },
  ],
  // 이야기를 □ 식으로
  "3-3-6": [
    (r) => {
      const a = int(r, 30, 80);
      const c = int(r, 11, a - 11);
      const right = `${a} ${MINUS} □ = ${c}`;
      return {
        format: "choose",
        say: `자룡이는 구슬이 ${a}개 있었어. 친구에게 몇 개를 주었더니 ${c}개가 남았어. 이 이야기를 □가 있는 식으로 바르게 나타낸 것은?`,
        text: `구슬 ${a}개, 몇 개 주고 ${c}개 남음. 알맞은 식은?`,
        scene: null,
        choices: shuffled(r, [right, `□ ${MINUS} ${a} = ${c}`, `${a} + □ = ${c}`]),
        answer: right,
        traps: { [`${a} + □ = ${c}`]: "3-3-6:a" },
        hints: ["괜찮아, 이야기를 다시 들어 볼까? 모르는 수, 준 구슬을 □로 놓아.", "처음 수에서 준 만큼 빼서 남은 수가 됐어. 그 차례대로 식을 써 봐."],
        reveal: `처음 ${a}개에서 □개를 주고 ${c}개가 남았으니 ${right}. □는 ${josa(a - c, "이야", "야")}.`,
      };
    },
  ],
  // 계산 순서를 바꿔도 되는 경우 찾기
  "3-3-7": [
    (r) => {
      const a = int(r, 50, 80);
      const b = int(r, 12, 25);
      const c = int(r, 11, 20);
      const right = `${a} + ${b} + ${c}`;
      const minusPlus = `${a} ${MINUS} ${b} + ${c}`;
      const minusMinus = `${a} ${MINUS} ${b} ${MINUS} ${c}`;
      return {
        format: "choose",
        say: "뒤의 두 수를 먼저 계산해도 답이 똑같은 식은 무엇일까?",
        text: "뒤의 두 수를 먼저 계산해도 되는 식은?",
        scene: null,
        choices: shuffled(r, [right, minusPlus, minusMinus]),
        answer: right,
        traps: { [minusPlus]: "3-3-7:a", [minusMinus]: "3-3-7:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 식마다 앞에서부터, 뒤에서부터 두 번 계산해 봐.", "뺄셈이 끼어 있으면 차례를 바꿀 때 답이 달라지기 쉬워."],
        reveal: `더하기만 있는 ${josa(right, "은", "는")} 어떤 차례로 더해도 ${josa(a + b + c, "이야", "야")}. 뺄셈이 있는 식은 답이 달라져.`,
      };
    },
  ],
  // 내 뼘과 자룡이 뼘으로 재기
  "3-4-1": [
    (r) => {
      const k = int(r, 3, 8);
      return {
        format: "number",
        say: `선생님 뼘 1개의 길이는 자룡이 뼘 2개와 같아. 책상의 길이가 선생님 뼘으로 ${k}뼘이면, 자룡이 뼘으로는 몇 뼘일까?`,
        text: `선생님 1뼘 = 자룡이 2뼘. 책상이 선생님 ${k}뼘이면 자룡이 몇 뼘?`,
        scene: null,
        choices: null,
        answer: String(2 * k),
        traps: { [String(k)]: "3-4-1:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 자룡이 뼘은 선생님 뼘보다 짧아서 더 많이 재야 해.", "선생님 뼘 하나마다 자룡이 뼘 2개씩 세어 봐."],
        reveal: `선생님 뼘 하나에 자룡이 뼘 2개씩, ${k}번이면 ${2 * k}뼘이야. 짧은 단위로 재면 수가 커져.`,
      };
    },
  ],
  // 자 중간에서 재기
  "3-4-2": [
    (r) => {
      const from = int(r, 2, 5);
      const len = int(r, 3, 7);
      return {
        format: "number",
        say: `자의 앞부분이 부러져서 ${from} 눈금부터 남았어. ${len} cm짜리 리본의 한쪽 끝을 ${from} 눈금에 맞추면, 다른 끝은 몇 눈금에 닿을까?`,
        text: `${from} 눈금에서 시작해 ${len} cm. 끝 눈금은?`,
        scene: { kind: "ruler", from, to: from, max: 15 },
        choices: null,
        answer: String(from + len),
        traps: { [String(len)]: "3-4-2:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 0에서 시작하지 않았어.", `${from} 눈금에서 1 cm 칸을 하나씩 세어 나가 봐.`],
        reveal: `${from}부터 1 cm씩 ${len}칸을 가면 ${from + len} 눈금이야.`,
      };
    },
  ],
  // 주어진 길이와 어림
  "3-4-3": [
    (r) => {
      const L = int(r, 5, 12);
      return {
        format: "number",
        say: `두 친구가 같은 리본을 쟀어. 한 친구는 "${L} cm보다 조금 짧아", 다른 친구는 "${L} cm보다 조금 길어"라고 했어. 사실 리본은 ${L} cm 눈금에 아주 가까웠어. 리본은 약 몇 cm라고 말해야 할까?`,
        text: `${L} cm보다 조금 짧거나 조금 긴 리본. 약 몇 cm?`,
        scene: null,
        choices: null,
        answer: String(L),
        traps: { [String(L - 1)]: "3-4-3:a", [String(L + 1)]: "3-4-3:a" },
        hints: ["괜찮아, 다시 들어 볼까? '약 몇 cm'는 가장 가까운 눈금으로 말해.", "조금 짧아도, 조금 길어도 가장 가까운 눈금은 같아."],
        reveal: `둘 다 가장 가까운 눈금이 ${L} cm라서 약 ${L} cm라고 해.`,
      };
    },
  ],
  // 두 가지 기준으로 나누기
  "3-5-1": [
    (r) => {
      const colors = shuffled(r, ["빨강", "파랑", "노랑"] as TokenColor[]).slice(0, int(r, 2, 3));
      const combos = colors.flatMap((color) => [true, false].map((big) => ({ color, big })));
      const used = shuffled(r, combos).slice(0, int(r, colors.length + 1, combos.length));
      const items = shuffled(
        r,
        used.flatMap((c) => Array.from({ length: int(r, 1, 2) }, () => ({ shape: pick(r, ["circle", "triangle", "square"] as ShapeKind[]), color: c.color, big: c.big }))),
      );
      return {
        format: "number",
        say: "조각들을 색깔과 크기, 두 가지 기준으로 함께 나누려고 해. '빨강이면서 큰 것'처럼 나누면 몇 무리로 나뉠까?",
        text: "색깔과 크기로 함께 나누면 몇 무리?",
        scene: { kind: "tokens", items },
        choices: null,
        answer: String(used.length),
        traps: { [String(new Set(used.map((c) => c.color)).size)]: "3-5-1:a" },
        hints: ["괜찮아, 다시 볼까? 색깔만 보는 게 아니라 크기도 함께 봐야 해.", "'무슨 색이면서 큰 것', '무슨 색이면서 작은 것'처럼 실제로 있는 짝을 하나씩 짚어 봐."],
        reveal: `색깔과 크기를 함께 보면 ${used.map((c) => `${c.color}·${c.big ? "큰 것" : "작은 것"}`).join(", ")}. 모두 ${used.length}무리야.`,
      };
    },
  ],
  // 가장 많은 것과 적은 것
  "3-5-2": [
    (r) => {
      const counts = shuffled(r, [int(r, 1, 2), int(r, 3, 4), int(r, 5, 7)]);
      const colors: TokenColor[] = ["빨강", "파랑", "노랑"];
      const items = shuffled(
        r,
        counts.flatMap((n, i) => Array.from({ length: n }, () => ({ shape: pick(r, ["circle", "triangle", "square"] as ShapeKind[]), color: colors[i], big: r() < 0.5 }))),
      );
      const most = Math.max(...counts);
      const least = Math.min(...counts);
      return {
        format: "number",
        say: "색깔별로 나누어 세어 봐. 가장 많은 색깔은 가장 적은 색깔보다 몇 개 더 많을까?",
        text: "가장 많은 색깔은 가장 적은 색깔보다 몇 개 더 많을까?",
        scene: { kind: "tokens", items },
        choices: null,
        answer: String(most - least),
        traps: { [String(most)]: "3-5-2:a" },
        hints: ["괜찮아, 다시 볼까? 먼저 색깔별로 표시하며 세어 봐.", "가장 많은 수와 가장 적은 수를 찾아 큰 수에서 작은 수를 빼."],
        reveal: `${colors.map((c, i) => `${c} ${counts[i]}개`).join(", ")}. ${most} ${MINUS} ${least} = ${most - least}개 더 많아.`,
      };
    },
  ],
  // 3·4씩 묶어 세기
  "3-6-1": [
    (r) => {
      const each = pick(r, [3, 4]);
      const groups = int(r, 3, 6);
      const thing = pick(r, THINGS);
      return {
        format: "number",
        say: `${josa(thing, "이", "가")} ${each}개씩 묶여 있어. ${each}씩 뛰어 세면 모두 몇 개일까?`,
        text: `${each}개씩 ${groups}묶음, 모두 몇 개?`,
        scene: { kind: "equal_groups", thing, groups, each },
        choices: null,
        answer: String(each * groups),
        traps: { [String(groups)]: "3-6-1:a" },
        hints: ["괜찮아, 다시 볼까? 묶음의 수가 아니라 모두 몇 개인지 물었어.", `묶음을 하나씩 짚으며 ${each}씩 커지게 말해 봐.`],
        reveal: `${[...Array(groups)].map((_, i) => each * (i + 1)).join(", ")}. 모두 ${each * groups}개야.`,
      };
    },
  ],
  // 한 그림을 여러 곱셈식으로
  "3-6-3": [
    (r) => {
      const n = pick(r, [12, 18, 24]);
      const ways = [2, 3, 4, 6].filter((e) => n % e === 0);
      const [shown, asked] = shuffled(r, ways);
      const thing = pick(r, THINGS);
      return {
        format: "number",
        say: `${thing} ${n}개를 ${shown}개씩 묶으면 ${shown} × ${josa(n / shown, "이야", "야")}. 같은 ${josa(thing, "을", "를")} ${asked}개씩 묶으면 ${asked} × □. □는 얼마일까?`,
        text: `${n}개 = ${shown} × ${n / shown} = ${asked} × □`,
        scene: { kind: "equal_groups", thing, groups: n / shown, each: shown },
        choices: null,
        answer: String(n / asked),
        traps: { [String(asked)]: "3-6-3:b" },
        hints: ["괜찮아, 다시 생각해 볼까? 모두 몇 개인지는 그대로야.", `${asked}씩 뛰어 세어 ${josa(n, "이", "가")} 될 때까지 몇 번 뛰는지 세어 봐.`],
        reveal: `${[...Array(n / asked)].map((_, i) => asked * (i + 1)).join(", ")}. ${asked}씩 ${n / asked}묶음이라서 ${asked} × ${n / asked} = ${n}.`,
      };
    },
  ],

  // ───────────── 4단계 (2학년 2학기) ─────────────

  // 돈으로 나타내기: 1000원짜리를 덜 쓰면 100원짜리가 몇 개?
  "4-1-2": [
    (r) => {
      const a = int(r, 2, 6);
      const b = int(r, 0, 8);
      const c = int(r, 1, 9);
      const n = a * 1000 + b * 100 + c * 10;
      return {
        format: "number",
        say: `${n}원을 1000원짜리 ${a - 1}장, 100원짜리 몇 개, 10원짜리 ${c}개로 내려고 해. 100원짜리는 몇 개 있어야 할까?`,
        text: `${n}원 = 1000원 ${a - 1}장 + 100원 □개 + 10원 ${c}개`,
        scene: null,
        choices: null,
        answer: String(10 + b),
        traps: { [String(b)]: "4-1-2:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 1000원짜리를 하나 덜 냈어.", "덜 낸 1000원을 100원짜리로 바꾸면 몇 개인지 생각하고, 원래 백의 자리 수와 합쳐."],
        reveal: `1000원은 100원짜리 10개야. 원래 ${b}개에 10개를 더하면 ${10 + b}개야.`,
      };
    },
  ],
  // 규칙 있게 뛰어 센 수에서 빈칸 찾기
  "4-1-3": [
    (r) => {
      const step = pick(r, [10, 100]);
      // 뛰어 세는 자리가 9를 넘어가게 시작한다
      const th = int(r, 1, 8) * 1000;
      const start = step === 100 ? th + int(r, 6, 7) * 100 + int(r, 0, 9) * 10 : th + int(r, 1, 8) * 100 + int(r, 6, 7) * 10 + int(r, 0, 9);
      const seq = [0, 1, 2, 3, 4].map((i) => start + step * i);
      const blank = int(r, 1, 3);
      const shown = seq.map((v, i) => (i === blank ? "□" : String(v)));
      return {
        format: "number",
        say: `규칙에 따라 뛰어 세었어. ${shown.join(", ")}에서 □에 알맞은 수는 무엇일까?`,
        text: shown.join(", "),
        scene: { kind: "number_sentence", text: shown.join(", ") },
        choices: null,
        answer: String(seq[blank]),
        traps: {},
        hints: ["괜찮아, 다시 볼까? 먼저 몇씩 뛰어 세었는지 이웃한 두 수로 알아봐.", "□ 앞의 수에서 그만큼 뛰고, □ 뒤의 수에서 거꾸로 뛰어 맞는지 확인해."],
        reveal: `${step}씩 뛰어 세었어. ${seq.join(", ")}. □는 ${josa(seq[blank], "이야", "야")}.`,
      };
    },
  ],
  // 숫자 카드로 조건에 맞는 수 만들기
  "4-1-4": [
    (r) => {
      const digits = [...shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3), 0];
      const cards = shuffled(r, digits);
      const big = r() < 0.5;
      const desc = [...digits].sort((x, y) => y - x);
      const asc = [...digits].sort((x, y) => x - y);
      [asc[0], asc[1]] = [asc[1], asc[0]]; // 0은 맨 앞에 올 수 없다
      const ans = Number((big ? desc : asc).join(""));
      return {
        format: "number",
        say: `숫자 카드 ${josa(cards.join(", "), "을", "를")} 한 번씩 써서 네 자리 수를 만들어. 가장 ${big ? "큰" : "작은"} 수는 무엇일까?`,
        text: `카드 ${cards.join(", ")} → 가장 ${big ? "큰" : "작은"} 네 자리 수`,
        scene: null,
        choices: null,
        answer: String(ans),
        traps: {},
        hints: ["괜찮아, 다시 생각해 볼까? 천의 자리 숫자가 수의 크기를 가장 크게 바꿔.", big ? "큰 숫자부터 천, 백, 십, 일의 자리에 차례로 놓아 봐." : "작은 숫자부터 놓되, 0은 천의 자리에 올 수 없어."],
        reveal: `가장 ${big ? "큰" : "작은"} 수는 ${josa(ans, "이야", "야")}.`,
      };
    },
  ],
  // 5단과 시계(5분씩) 잇기
  "4-2-1": [
    (r) => {
      const k = int(r, 3, 11);
      const h = int(r, 1, 11);
      return {
        format: "number",
        say: `시계의 긴바늘이 숫자 ${josa(k, "을", "를")} 가리키고 있어. 5단을 써서 몇 분인지 구해 봐.`,
        text: `긴바늘이 ${k} → 5 × ${k} = □분`,
        scene: { kind: "clock", hour: h, minute: k * 5 },
        choices: null,
        answer: String(5 * k),
        traps: { [String(k)]: "4-4-1:a", [String(5 * (k + 1))]: "4-2-1:a", [String(5 * (k - 1))]: "4-2-1:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 긴바늘이 숫자 하나를 갈 때마다 5분씩 지나.", `5분씩 ${k}번이니까 5단에서 5 × ${josa(k, "을", "를")} 찾아봐.`],
        reveal: `5 × ${k} = ${5 * k}. ${timeOf(h, 5 * k)}이야.`,
      };
    },
  ],
  // 9단의 규칙
  "4-2-4": [
    (r) => {
      const b = int(r, 2, 9);
      return {
        format: "number",
        say: `9단의 곱을 보면 십의 자리 숫자에 규칙이 있어. 9 × 2 = 18, 9 × 3 = 27. 9 × ${b}의 십의 자리 숫자는 무엇일까?`,
        text: `9 × ${b}의 십의 자리 숫자`,
        scene: { kind: "number_sentence", text: "9 × 2 = 18, 9 × 3 = 27, …" },
        choices: null,
        answer: String(b - 1),
        traps: { [String(b)]: "4-2-4:a" },
        hints: ["괜찮아, 다시 볼까? 앞의 두 곱셈식에서 곱의 십의 자리 숫자를 찾아봐.", "곱하는 수와 십의 자리 숫자를 비교해 봐. 하나씩 차이가 나."],
        reveal: `9단은 곱하는 수보다 1 작은 수가 십의 자리에 와. 9 × ${b} = ${9 * b}, 십의 자리는 ${josa(b - 1, "이야", "야")}.`,
      };
    },
  ],
  // 곱셈표에서 같은 곱 찾기
  "4-2-6": [
    (r) => {
      const n = pick(r, [6, 8, 12, 16, 18, 24, 36]);
      const pairs: [number, number][] = [];
      for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a * b === n) pairs.push([a, b]);
      const half = pairs.filter(([a, b]) => a <= b).length;
      return {
        format: "number",
        say: `1단부터 9단까지 곱셈표에서 곱이 ${josa(n, "인", "인")} 칸은 모두 몇 개일까?`,
        text: `곱셈표에서 곱이 ${n}인 칸은 몇 개?`,
        scene: null,
        choices: null,
        answer: String(pairs.length),
        traps: half !== pairs.length ? { [String(half)]: "4-2-6:a" } : {},
        hints: ["괜찮아, 다시 생각해 볼까? 1단부터 9단까지 차례로 그 곱이 나오는지 찾아봐.", "두 수의 순서를 바꾸어 곱한 칸도 곱셈표에서는 다른 칸이야. 빠짐없이 세어."],
        reveal: `${pairs.map(([a, b]) => `${a} × ${b}`).join(", ")}. 모두 ${pairs.length}칸이야.`,
      };
    },
  ],
  // 곱셈 이야기 만들기: 식에 맞는 이야기 고르기
  "4-2-7": [
    (r) => {
      const a = int(r, 2, 9);
      const b = int(r, 3, 9);
      const right = `한 봉지에 사탕이 ${a}개씩, ${b}봉지 있어요`;
      const add = `사탕 ${a}개와 ${b}개를 합해요`;
      const take = `사탕 ${Math.max(a, b) + 2}개 중 ${Math.min(a, b)}개를 먹어요`;
      return {
        format: "choose",
        say: `${a} × ${josa(b, "으로", "로")} 풀 수 있는 이야기는 무엇일까?`,
        text: `${a} × ${b}에 맞는 이야기는?`,
        scene: { kind: "number_sentence", text: `${a} × ${b}` },
        choices: shuffled(r, [right, add, take]),
        answer: right,
        traps: { [add]: "4-2-7:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 곱셈은 같은 수가 여러 번 있을 때 써.", `${a}개씩 묶음이 ${b}개 있는 이야기를 찾아봐.`],
        reveal: `${a}개씩 ${b}봉지는 ${a} × ${b} = ${a * b}. 합하는 이야기는 덧셈, 먹는 이야기는 뺄셈이야.`,
      };
    },
  ],
  // 교실 길이 어림하고 재기
  "4-3-2": [
    (r) => {
      const m = int(r, 5, 9);
      const cm = int(r, 1, 4) * 10;
      return {
        format: "number",
        say: `교실의 긴 쪽을 양팔로 어림했더니 약 ${m} m였어. 줄자로 재어 보니 ${mcm(m, cm)}였어. 어림한 길이와 잰 길이는 몇 cm 차이일까?`,
        text: `어림 약 ${m} m, 잰 길이 ${mcm(m, cm)}. 차이는 몇 cm?`,
        scene: null,
        choices: null,
        answer: String(cm),
        traps: {},
        hints: ["괜찮아, 다시 생각해 볼까? m 부분은 둘이 같아.", "다른 부분은 cm뿐이야. 그 cm가 차이야."],
        reveal: `${m} m는 같고 ${cm} cm만 달라. ${cm} cm 차이야. 어림을 꽤 잘했어!`,
      };
    },
  ],
  // 길이 이야기 문제
  "4-3-3": [
    (r) => {
      const a = int(r, 2, 4);
      const c = int(r, 5, 9) * 10;
      const b = int(r, 1, a - 1);
      const d = int(r, 1, c / 10 - 1) * 10;
      const left = (a - b) * 100 + (c - d);
      return {
        format: "number",
        say: `끈이 ${mcm(a, c)} 있었어. 선물을 묶는 데 ${mcm(b, d)}를 잘라 썼어. 남은 끈은 몇 cm일까?`,
        text: `${mcm(a, c)} − ${mcm(b, d)} = □ cm`,
        scene: { kind: "number_sentence", text: `${mcm(a, c)} − ${mcm(b, d)}` },
        choices: null,
        answer: String(left),
        traps: { [String(a + c - b - d)]: "4-3-3:a" },
        hints: ["괜찮아, 다시 생각해 볼까? m는 m끼리, cm는 cm끼리 빼.", "뺀 길이를 'm cm'로 쓴 다음 cm로 바꿔. 1 m는 100 cm야."],
        reveal: `${mcm(a, c)} − ${mcm(b, d)} = ${mcm(a - b, c - d)} = ${left} cm야.`,
      };
    },
  ],
  // 시각에 맞게 바늘 그리기
  "4-4-1": [
    (r) => {
      const h = int(r, 1, 11);
      const k = pick(r, [2, 3, 4, 6, 7, 8, 9, 10, 11]); // 5는 '5분씩' 힌트와 겹친다
      return {
        format: "number",
        say: `시계에 ${josa(timeOf(h, k * 5), "을", "를")} 나타내려고 해. 긴바늘은 숫자 몇을 가리키게 그려야 할까?`,
        text: `${timeOf(h, k * 5)}: 긴바늘은 숫자 몇?`,
        scene: null,
        choices: null,
        answer: String(k),
        traps: k * 5 >= 10 && Math.floor((k * 5) / 10) !== k ? { [String(Math.floor((k * 5) / 10))]: "4-4-1:a" } : {},
        hints: ["괜찮아, 다시 생각해 볼까? 긴바늘이 숫자 하나를 갈 때마다 5분씩이야.", `${k * 5}분이 되려면 5분씩 몇 번 가야 하는지 세어 봐.`],
        reveal: `5분씩 ${k}번이 ${k * 5}분이야. 긴바늘은 ${josa(k, "을", "를")} 가리켜.`,
      };
    },
  ],
  // 하루 일과로 걸린 시간 구하기
  "4-4-3": [
    (r) => {
      const h = int(r, 2, 5);
      const a = int(r, 8, 9) * 5; // 두 시간을 더하면 60분을 넘게
      const b = int(r, 5, 8) * 5;
      const total = a + b;
      const right = timeOf(h + 1, total - 60);
      const wrong = timeOf(h, total);
      return {
        format: "choose",
        say: `자룡이는 ${h}시에 수학 공부를 ${a}분 하고, 바로 이어서 책을 ${b}분 읽었어. 책 읽기가 끝난 시각은 몇 시 몇 분일까?`,
        text: `${h}시 + ${a}분 + ${b}분 = ?`,
        scene: null,
        choices: shuffled(r, [right, wrong, timeOf(h + 1, total - 50)]),
        answer: right,
        traps: { [wrong]: "4-4-3:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 두 활동에 걸린 시간을 먼저 더해 봐.", "60분은 1시간이야. 60분을 넘으면 1시간으로 바꾸고 남은 분을 써."],
        reveal: `${a} + ${b} = ${total}분 = 1시간 ${total - 60}분. ${h}시에서 1시간 ${total - 60}분 뒤는 ${josa(right, "이야", "야")}.`,
      };
    },
  ],
  // 생일까지 남은 날 세기
  "4-4-5": [
    (r) => {
      const m = pick(r, [1, 3, 5, 7, 8, 10]);
      const d = int(r, 20, 28);
      const e = int(r, 3, 15);
      const ans = 31 - d + e;
      return {
        format: "number",
        say: `오늘은 ${m}월 ${d}일이야. 자룡이 생일은 ${m + 1}월 ${e}일이야. ${m}월은 31일까지 있어. 생일까지 며칠 남았을까?`,
        text: `${m}월 ${d}일 → ${m + 1}월 ${e}일`,
        scene: null,
        choices: null,
        answer: String(ans),
        traps: { [String(30 - d + e)]: "4-4-5:a" },
        hints: ["괜찮아, 다시 생각해 볼까? 이번 달 남은 날과 다음 달 날을 나눠서 세어 봐.", `${m}월 마지막 날까지 며칠 남았는지 구하고, 다음 달 ${e}일까지를 더해.`],
        reveal: `${m}월이 끝날 때까지 ${31 - d}일, 그다음 ${e}일. ${31 - d} + ${e} = ${ans}일 남았어.`,
      };
    },
  ],
  // 우리 집 자료로 표 만들기
  "4-5-1": [
    (r) => {
      const people = shuffled(r, ["아빠", "엄마", "형", "누나", "동생", "할머니", "할아버지", "이모"]).slice(0, int(r, 6, 8));
      const fruits = ["사과", "귤", "포도"];
      const likes = people.map((p) => ({ p, f: pick(r, fruits) }));
      const ask = pick(r, fruits);
      const n = likes.filter((x) => x.f === ask).length;
      return {
        format: "number",
        say: `가족과 친척이 좋아하는 과일을 조사했어. ${likes.map((x) => `${josa(x.p, "은", "는")} ${x.f}`).join(", ")}. 표로 나타낼 때 ${ask} 칸에는 몇을 써야 할까?`,
        text: `${ask} 칸에 쓸 수는?`,
        scene: null,
        choices: null,
        answer: String(n),
        traps: {},
        hints: ["괜찮아, 다시 들어 볼까? 한 사람씩 차례로 짚으며 세어 봐.", `${josa(ask, "을", "를")} 좋아하는 사람에만 표시하며 빠뜨리지 않게 세어.`],
        reveal: `${josa(ask, "을", "를")} 좋아하는 사람은 ${likes.filter((x) => x.f === ask).map((x) => x.p).join(", ") || "없어"}${n ? `, ${n}명이야` : ""}.`,
      };
    },
  ],
  // 표와 그래프 중 무엇이 편할까
  "4-5-2": [
    (r) => {
      const askTotal = r() < 0.5;
      return {
        format: "choose",
        say: askTotal ? "조사한 사람이 모두 몇 명인지 바로 알고 싶어. 표와 ○ 그래프 중 무엇이 더 편할까?" : "어느 것을 가장 많이 좋아하는지 한눈에 보고 싶어. 표와 ○ 그래프 중 무엇이 더 편할까?",
        text: askTotal ? "모두 몇 명인지 바로 알기" : "가장 많은 것을 한눈에 보기",
        scene: null,
        choices: ["표", "○ 그래프"],
        answer: askTotal ? "표" : "○ 그래프",
        traps: {},
        hints: ["괜찮아, 다시 생각해 볼까? 표에는 합계 칸이 있고, 그래프는 높이로 보여 줘.", askTotal ? "모두의 수가 바로 적혀 있는 쪽을 떠올려 봐." : "세지 않고 높이만 봐도 알 수 있는 쪽을 떠올려 봐."],
        reveal: askTotal ? "표에는 합계가 있어서 모두 몇 명인지 바로 알 수 있어." : "○ 그래프는 높이를 비교하면 가장 많은 것을 한눈에 알 수 있어.",
      };
    },
  ],
  // 규칙으로 빈칸 채우기 (머리 칸이 없는 수 배열)
  "4-6-1": [
    (r) => {
      const p = int(r, 1, 5);
      const q = pick(r, [5, 10]);
      const a = int(r, 1, 9);
      const rows = [0, 1, 2].map((i) => [0, 1, 2].map((j) => String(a + i * q + j * p)));
      const ans = a + 2 * q + 2 * p;
      rows[2][2] = "?";
      rows[2][1] = "";
      rows[1][2] = "";
      return {
        format: "number",
        say: "가로와 세로에 규칙이 있는 수 배열이야. ? 칸에 들어갈 수는 무엇일까?",
        text: "? 칸은?",
        scene: { kind: "table", rows, rowHead: false },
        choices: null,
        answer: String(ans),
        traps: {},
        hints: ["괜찮아, 다시 볼까? 가로로 갈 때 얼마씩, 세로로 갈 때 얼마씩 커지는지 따로 알아봐.", "빈칸도 규칙으로 먼저 채운 다음 ? 칸까지 가 봐."],
        reveal: `가로로 ${p}씩, 세로로 ${q}씩 커져. ? 칸은 ${josa(ans, "이야", "야")}.`,
      };
    },
  ],
  // 늘어나는 수가 점점 커지는 규칙
  "4-6-2": [
    (r) => {
      const start = int(r, 1, 3);
      const seq = [start];
      for (let i = 1; i < 5; i++) seq.push(seq[i - 1] + i + 1);
      return {
        format: "number",
        say: `쌓기나무를 ${seq.slice(0, 4).join("개, ")}개로 쌓았어. 이 규칙대로 다음에는 몇 개를 쌓을까?`,
        text: `${seq.slice(0, 4).join(", ")}, ?`,
        scene: { kind: "number_sentence", text: `${seq.slice(0, 4).join(", ")}, ?` },
        choices: null,
        answer: String(seq[4]),
        traps: { [String(seq[3] + 4)]: "4-6-2:a" },
        hints: ["괜찮아, 다시 볼까? 이웃한 수의 차이를 차례로 적어 봐.", "늘어나는 수도 규칙이 있어. 차이가 어떻게 바뀌는지 봐."],
        reveal: `늘어나는 수가 2, 3, 4…로 하나씩 커져. 다음은 ${seq[3]} + 5 = ${josa(seq[4], "이야", "야")}.`,
      };
    },
  ],
  // 달력 규칙으로 요일 맞히기
  "4-6-3": [
    (r) => {
      const WEEKDAY = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
      const s = int(r, 0, 6);
      const d = int(r, 9, 28);
      const ans = WEEKDAY[(s + d - 1) % 7];
      const off = WEEKDAY[(s + d) % 7];
      return {
        format: "choose",
        say: `이번 달 1일은 ${WEEKDAY[s]}이야. 같은 달 ${d}일은 무슨 요일일까?`,
        text: `1일 ${WEEKDAY[s]} → ${d}일은?`,
        scene: null,
        choices: shuffled(r, [ans, off, WEEKDAY[(s + d + 1) % 7]]),
        answer: ans,
        traps: {},
        hints: ["괜찮아, 다시 생각해 볼까? 같은 요일은 7일마다 돌아와.", `1일에서 7씩 뛰어 ${d}일에 가까운 같은 요일을 찾고, 거기서 며칠 더 가는지 세어.`],
        reveal: `1일, 8일, 15일, 22일, 29일이 모두 ${WEEKDAY[s]}이야. 그래서 ${d}일은 ${josa(ans, "이야", "야")}.`,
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
