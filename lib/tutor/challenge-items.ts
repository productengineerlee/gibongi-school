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
        reveal: `1부터 세면 ${[...nums].sort((x, y) => x - y).join(", ")} 순서로 나와. 가장 ${big ? "큰" : "작은"} 수는 ${ans}야.`,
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
        reveal: `${seq.join(", ")} 다음은 ${start - 3}이야. 1씩 작아져.`,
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
