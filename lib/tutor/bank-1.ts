/**
 * 수업 퀴즈 문제 틀: 1단계(1학년 1학기) 2~5단원 (9-4).
 * 규칙은 items.ts 머리말과 같다: 난이도 1 = 작은 수·보기 고르기, 2 = 숫자 누르기·넓은 범위, 3 = 헷갈리기 쉬운 모양.
 * 힌트 L1~L4는 정답을 말하지 않는다. 오개념 함정 id는 curriculum.ts의 오개념 순서(a, b …)를 따른다.
 */

import type { SolidKind } from "./diagnosis";
import { josa, type Rand } from "./diagnosis";
import { FAST_CHOOSE, FAST_MANIPULATE, FAST_STORY, FOOD, THINGS, byLevel, int, mistake, numChoices, pick, quoted, shuffled, strategy, type Bank, type Draft, type Hints } from "./item-kit";

// ───────────────────────── 1-2 입체 모양 ─────────────────────────

const SOLID_NAME: Record<SolidKind, string> = { box: "상자 모양", cylinder: "둥근기둥 모양", ball: "공 모양" };
const SOLID_THINGS: Record<SolidKind, { easy: string[]; hard: string[] }> = {
  box: { easy: ["선물 상자", "우유갑"], hard: ["주사위", "냉장고"] },
  cylinder: { easy: ["음료수 캔", "북"], hard: ["두루마리 휴지", "풀"] },
  ball: { easy: ["축구공", "농구공"], hard: ["구슬", "수박"] },
};
const SOLIDS: SolidKind[] = ["box", "cylinder", "ball"];
const SOLID_LOOK: Record<SolidKind, string> = {
  box: "평평한 면과 뾰족한 곳이 있어",
  cylinder: "위와 아래가 평평한 동그라미이고, 옆은 둥글어",
  ball: "어디를 봐도 둥글고 평평한 곳이 없어",
};

const solidHints = (thing: string): Hints => [
  `괜찮아, ${josa(thing, "을", "를")} 다시 떠올려 볼까?`,
  `${josa(thing, "이", "가")} 평평한 곳이 있는지, 둥근 곳이 있는지 생각해 봐.`,
  "평평한 면만 있으면 상자, 평평한 면과 둥근 옆이 있으면 둥근기둥, 모두 둥글면 공 모양이야.",
  "그림 세 개 중에서 생긴 모습이 똑같은 것을 골라.",
];

/** 기능으로 묻기: 쌓기·굴리기 */
const SOLID_FEATURE: Record<SolidKind, { say: string; why: string }> = {
  box: { say: "잘 쌓을 수 있고, 굴러가지 않는 모양", why: "평평한 면만 있어서 잘 쌓이고 굴러가지 않아" },
  cylinder: { say: "세우면 쌓을 수 있고, 눕히면 한쪽으로 굴러가는 모양", why: "위아래는 평평해서 쌓이고, 옆은 둥글어서 눕히면 굴러가" },
  ball: { say: "어느 쪽으로나 잘 굴러가지만, 쌓기는 어려운 모양", why: "평평한 곳이 없어서 어느 쪽으로나 굴러가고 쌓기 어려워" },
};

// ───────────────────────── 1-3 덧셈과 뺄셈 ─────────────────────────

/** 합이 lo~hi인 두 수 (둘 다 1 이상) */
function addPair(r: Rand, lo: number, hi: number): [number, number] {
  const sum = int(r, lo, hi);
  const a = int(r, 1, sum - 1);
  return [a, sum - a];
}

const MINUS = "−";

// ───────────────────────── 1-4 비교하기 ─────────────────────────

type Pos = "위" | "아래";
/** 연필 두 자루: 긴 쪽, 길이, 오른쪽 끝을 헷갈리게 밀지(tricky) */
function pencilPair(r: Rand, lv: number): { lengths: [number, number]; offsets: [number, number]; long: Pos; short: Pos } {
  const shortLen = int(r, 3, 6);
  const longLen = shortLen + (lv === 1 ? int(r, 2, 3) : 1);
  const longTop = r() < 0.5;
  const lengths: [number, number] = longTop ? [longLen, shortLen] : [shortLen, longLen];
  // 3단계: 짧은 연필을 오른쪽으로 밀어서 끝이 더 멀리 나오게 한다
  const push = lv === 3 ? longLen - shortLen + 1 : 0;
  const offsets: [number, number] = longTop ? [0, push] : [push, 0];
  return { lengths, offsets, long: longTop ? "위" : "아래", short: longTop ? "아래" : "위" };
}

type Weighed = { name: string; emoji: string };
const HEAVY_LIGHT: { heavy: Weighed; light: Weighed; tricky: boolean }[] = [
  { heavy: { name: "수박", emoji: "🍉" }, light: { name: "딸기", emoji: "🍓" }, tricky: false },
  { heavy: { name: "책", emoji: "📕" }, light: { name: "깃털", emoji: "🪶" }, tricky: false },
  { heavy: { name: "곰", emoji: "🐻" }, light: { name: "토끼", emoji: "🐰" }, tricky: false },
  { heavy: { name: "돌", emoji: "🪨" }, light: { name: "풍선", emoji: "🎈" }, tricky: true },
  { heavy: { name: "사과", emoji: "🍎" }, light: { name: "풍선", emoji: "🎈" }, tricky: true },
];

/** 넓이: [가로, 세로] 칸 */
type Size = [number, number];
const cells = (s: Size) => s[0] * s[1];

/** 그릇: 너비 1~3, 물 높이 1~5 */
type Jar = { width: number; level: number };

// ───────────────────────── 1-5 50까지의 수 ─────────────────────────

const TEEN_NATIVE = ["열", "열하나", "열둘", "열셋", "열넷", "열다섯", "열여섯", "열일곱", "열여덟", "열아홉"];
const TEEN_SINO = ["십", "십일", "십이", "십삼", "십사", "십오", "십육", "십칠", "십팔", "십구"];
/** 21~49 중 낱개가 1~9인 수 */
function twoDigit(r: Rand, lo = 21, hi = 49): { n: number; t: number; o: number } {
  let n = int(r, lo, hi);
  while (n % 10 === 0) n = int(r, lo, hi);
  return { n, t: Math.floor(n / 10), o: n % 10 };
}

export const BANK_1: Record<string, Bank> = {
  // ── 1-2-1 상자·둥근기둥·공 모양 찾고 분류 (오개념 a 색이나 크기로 분류) ──
  "1-2-1": {
    calc: (r, lv): Draft => {
      const solid = pick(r, SOLIDS);
      const thing = pick(r, lv === 3 ? SOLID_THINGS[solid].hard : SOLID_THINGS[solid].easy);
      return {
        format: "choose",
        say: `${josa(thing, "은", "는")} 어떤 모양일까?`,
        text: `${josa(thing, "은", "는")} 어떤 모양?`,
        scene: { kind: "solids", options: SOLIDS },
        choices: lv === 1 ? shuffled(r, [solid, pick(r, SOLIDS.filter((s) => s !== solid))]) : shuffled(r, SOLIDS),
        answer: solid,
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: solidHints(thing),
        reveal: `${josa(thing, "은", "는")} ${SOLID_LOOK[solid].replace(/있어$/, "있지")}. 그래서 ${SOLID_NAME[solid]}이야.`,
      };
    },
    story: (r, lv): Draft => {
      const solid = pick(r, SOLIDS);
      const thing = pick(r, lv === 3 ? SOLID_THINGS[solid].hard : SOLID_THINGS[solid].easy);
      const color = pick(r, ["빨간", "파란", "노란"]);
      return {
        format: "story",
        say: `자룡이가 장난감을 정리해. 같은 모양끼리 바구니에 넣으려고 해. ${color} ${josa(thing, "은", "는")} 어느 모양 바구니에 넣어야 할까?`,
        text: `${color} ${thing}, 어느 모양 바구니?`,
        scene: { kind: "solids", options: SOLIDS },
        choices: shuffled(r, SOLIDS),
        answer: solid,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 색깔은 모양과 상관없어.",
          `${josa(thing, "이", "가")} 평평한 곳이 있는지, 둥근 곳이 있는지 생각해 봐.`,
          "평평한 면만 있으면 상자, 평평한 면과 둥근 옆이 있으면 둥근기둥, 모두 둥글면 공 모양이야.",
          "색은 빼고, 생긴 모습이 똑같은 바구니를 골라.",
        ],
        reveal: `${josa(thing, "은", "는")} ${SOLID_LOOK[solid].replace(/있어$/, "있지")}. 색깔이 달라도 ${SOLID_NAME[solid]} 바구니야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "solids", options: SOLIDS },
          say: "장난감을 같은 모양끼리 모으려고 해. 무엇을 보고 모아야 할까?",
          text: "같은 모양끼리 모으려면 무엇을 볼까?",
          good: "생긴 모습을 보고 모아요",
          bad: "색깔이 같은 것끼리 모아요",
          trap: "1-2-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 빨간 공과 빨간 상자는 같은 모양일까?",
            "모양은 평평한 곳, 둥근 곳, 뾰족한 곳으로 알 수 있어.",
            "색깔이 달라도 생긴 모습이 같으면 같은 모양이야.",
            "색깔이 아니라 모양을 보는 방법을 골라.",
          ],
          reveal: "같은 모양끼리 모을 때는 색깔이나 크기가 아니라 생긴 모습을 봐.",
        }),
      (r) => {
        const solid = pick(r, SOLIDS);
        const [a, b] = shuffled(r, [...SOLID_THINGS[solid].easy, ...SOLID_THINGS[solid].hard]).slice(0, 2);
        const otherSolid = pick(r, SOLIDS.filter((s) => s !== solid));
        const c = pick(r, SOLID_THINGS[otherSolid].easy);
        return mistake(r, {
          scene: null,
          intro: `자룡이가 ${josa(a, "과", "와")} ${josa(b, "과", "와")} ${josa(c, "을", "를")} 모았어.`,
          right: `"${josa(a, "과", "와")} ${josa(b, "은", "는")} 같은 모양이고, ${josa(c, "은", "는")} 다른 모양이야."`,
          wrong: `"셋 다 크기가 비슷하니까 모두 같은 모양이야."`,
          check: "물건마다 평평한 곳과 둥근 곳을 떠올려 봐.",
          revealRight: `${josa(a, "과", "와")} ${josa(b, "은", "는")} ${SOLID_NAME[solid]}, ${josa(c, "은", "는")} ${SOLID_NAME[otherSolid]}이야. 자룡이 말이 맞아.`,
          revealWrong: `크기가 비슷해도 모양은 달라. ${josa(a, "과", "와")} ${josa(b, "은", "는")} ${SOLID_NAME[solid]}, ${josa(c, "은", "는")} ${SOLID_NAME[otherSolid]}이야.`,
        });
      },
    ],
  },

  // ── 1-2-2 모양의 특징 (쌓기·굴리기) (오개념 a 일부만 보이면 모양을 못 알아봄) ──
  "1-2-2": {
    calc: (r, lv): Draft => {
      const solid = pick(r, SOLIDS);
      if (lv === 3) {
        return {
          format: "choose",
          say: `상자 속에 물건이 숨어 있어. 살짝 보니 ${SOLID_LOOK[solid].replace(/있어$/, "있었어")}. 어떤 모양일까?`,
          text: `살짝 보니 ${SOLID_LOOK[solid]}. 어떤 모양?`,
          scene: { kind: "solids", options: SOLIDS },
          choices: shuffled(r, SOLIDS),
          answer: solid,
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 들어 볼까? 일부만 보여도 알 수 있어.",
            "평평한 곳이 있는지, 둥근 곳이 있는지, 뾰족한 곳이 있는지 들은 대로 떠올려 봐.",
            "세 모양에 하나씩 들은 말을 맞춰 봐. 딱 맞는 모양이 하나 있어.",
            "들은 특징을 모두 가진 모양을 골라.",
          ],
          reveal: `${SOLID_LOOK[solid]}. 그건 ${SOLID_NAME[solid]}이야.`,
        };
      }
      return {
        format: "choose",
        say: `${SOLID_FEATURE[solid].say}은 어느 것일까?`,
        text: `${SOLID_FEATURE[solid].say}은?`,
        scene: { kind: "solids", options: SOLIDS },
        choices: lv === 1 ? shuffled(r, [solid, pick(r, SOLIDS.filter((s) => s !== solid))]) : shuffled(r, SOLIDS),
        answer: solid,
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 다시 들어 볼까?",
          "평평한 면이 있으면 쌓을 수 있고, 둥근 곳이 있으면 굴러가.",
          "모양마다 평평한 곳과 둥근 곳이 어디 있는지 떠올려 봐.",
          "쌓기와 굴리기가 들은 말과 똑같이 되는 모양을 골라.",
        ],
        reveal: `${SOLID_NAME[solid]}은 ${SOLID_FEATURE[solid].why}.`,
      };
    },
    story: (r, lv): Draft => {
      const want = lv === 1 ? pick(r, ["stack", "roll"] as const) : pick(r, ["stack", "roll", "both"] as const);
      const answer: SolidKind = want === "stack" ? "box" : want === "roll" ? "ball" : "cylinder";
      const say =
        want === "stack"
          ? "자룡이가 블록으로 높은 탑을 쌓으려고 해. 어떤 모양이 가장 잘 쌓일까?"
          : want === "roll"
            ? "자룡이가 비탈길에서 굴리기 놀이를 해. 어느 쪽으로 놓아도 잘 굴러가는 모양은 무엇일까?"
            : "자룡이가 세우면 탑을 쌓을 수 있고, 눕히면 굴러가는 장난감을 찾고 있어. 어떤 모양일까?";
      return {
        format: "story",
        say,
        text: want === "stack" ? "가장 잘 쌓이는 모양은?" : want === "roll" ? "어느 쪽으로도 잘 굴러가는 모양은?" : "세우면 쌓이고 눕히면 굴러가는 모양은?",
        scene: { kind: "solids", options: SOLIDS },
        choices: shuffled(r, SOLIDS),
        answer,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "평평한 면이 있으면 쌓을 수 있고, 둥근 곳이 있으면 굴러가.",
          "세 모양을 하나씩 쌓아 보고, 굴려 본다고 생각해 봐.",
          "이야기에서 바라는 대로 되는 모양을 골라.",
        ],
        reveal: `${SOLID_NAME[answer]}은 ${SOLID_FEATURE[answer].why}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "solids", options: SOLIDS },
          say: "공 모양은 왜 높이 쌓기 어려울까?",
          text: "공 모양은 왜 쌓기 어려울까?",
          good: "평평한 곳이 없어서요",
          bad: "색깔이 알록달록해서요",
          trap: null,
          hints: [
            "괜찮아, 다시 생각해 보자. 공 위에 공을 올리면 어떻게 될까?",
            "쌓으려면 물건끼리 닿는 곳이 평평해야 해.",
            "공을 만져 보면 어디가 평평한지 떠올려 봐.",
            "모양 때문에 생기는 까닭을 골라.",
          ],
          reveal: "공 모양은 평평한 곳이 없어서 위에 올려도 굴러떨어져. 그래서 쌓기 어려워.",
        }),
      (r) => {
        const solid = pick(r, ["box", "cylinder"] as const);
        return mistake(r, {
          scene: null,
          intro: `자룡이가 숨은 물건의 평평한 면 하나만 보고 말했어.`,
          right: `"평평한 면이 보이니까 공 모양은 아니야."`,
          wrong: `"평평한 면이 보이니까 무조건 ${SOLID_NAME[solid]}이야."`,
          check: "평평한 면이 있는 모양이 몇 가지인지 떠올려 봐.",
          revealRight: "공 모양에는 평평한 면이 없어. 그래서 공 모양은 아니라는 자룡이 말이 맞아.",
          revealWrong: "평평한 면은 상자 모양에도 둥근기둥 모양에도 있어. 더 보기 전에는 어느 쪽인지 몰라.",
        });
      },
    ],
  },

  // ── 1-3-1 9까지 모으기·가르기 (오개념 a 한 가지로만 가름, b 가르고 나서 합이 달라짐) ──
  "1-3-1": {
    calc: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 3, 5), int(r, 5, 9), int(r, 7, 9));
      const k = int(r, 1, n - 1);
      const thing = pick(r, THINGS);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${josa(n, "은", "는")} ${josa(k, "과", "와")} 몇으로 가를 수 있을까?`,
        text: `${josa(n, "은", "는")} ${josa(k, "과", "와")} □`,
        scene: lv === 3 ? { kind: "number_sentence", text: `${n} → ${k}, □` } : { kind: "split", thing, total: n, known: k },
        choices: lv === 1 ? numChoices(r, n - k, [n - k + 1, n - k - 1], 1, 9) : null,
        answer: String(n - k),
        traps: { [String(n + k)]: "1-3-1:b" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 두 묶음을 다시 모으면 처음 수가 돼야 해.",
          `${k}에서 ${n}까지 이어 세어 봐. 몇 번 세었는지가 답이야.`,
          `손가락을 ${k}개 접어 두고, ${josa(n, "이", "가")} 될 때까지 하나씩 더 펴 봐.`,
          `${k} 더하기 □가 ${josa(n, "이", "가")} 되는 □를 찾아.`,
        ],
        reveal: `${k}에서 ${n}까지 이어 세면 ${n - k}번이야. 그래서 ${josa(n, "은", "는")} ${josa(k, "과", "와")} ${n - k}.`,
      };
    },
    story: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 3, 5), int(r, 5, 9), int(r, 7, 9));
      const k = int(r, 1, n - 1);
      const thing = pick(r, FOOD);
      return {
        format: "story",
        say: `${thing} ${n}개를 두 접시에 나눠 담았어. 한 접시에 ${k}개를 담았다면, 다른 접시에는 몇 개를 담았을까?`,
        text: `${thing} ${n}개를 나눠 담기. 한 접시 ${k}개, 다른 접시는?`,
        scene: lv === 3 ? null : { kind: "split", thing, total: n, known: k },
        choices: lv === 1 ? numChoices(r, n - k, [n - k + 1, n - k - 1], 1, 9) : null,
        answer: String(n - k),
        traps: { [String(n + k)]: "1-3-1:b" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 두 접시를 합하면 처음 개수가 돼.",
          `${k}에서 ${n}까지 이어 세어 봐.`,
          `손가락을 ${k}개 접어 두고, ${josa(n, "이", "가")} 될 때까지 하나씩 더 펴 봐.`,
          `${k} 더하기 □가 ${josa(n, "이", "가")} 되는 □를 찾아.`,
        ],
        reveal: `${k}에서 ${n}까지 이어 세면 ${n - k}번. 다른 접시에는 ${thing} ${n - k}개야.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 6, 9);
        return strategy(r, {
          scene: { kind: "objects", thing: "구슬", count: n, layout: "row" },
          say: `구슬 ${n}개를 두 묶음으로 가르는 방법은 몇 가지일까?`,
          text: `${josa(n, "을", "를")} 가르는 방법은?`,
          good: "여러 가지 방법이 있어요",
          bad: "한 가지 방법뿐이에요",
          trap: "1-3-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 구슬 사이 어디에 선을 그을 수 있을까?",
            "선을 한 칸씩 옮기면 두 묶음의 수가 바뀌어.",
            "한쪽이 하나, 둘, 셋… 일 때를 차례로 떠올려 봐.",
            "선을 여러 곳에 그을 수 있는지 생각하고 골라.",
          ],
          reveal: `${josa(n, "은", "는")} 1과 ${n - 1}, 2와 ${n - 2}…처럼 여러 가지로 가를 수 있어.`,
        });
      },
      (r) => {
        const n = int(r, 5, 9);
        const a = int(r, 1, n - 2);
        return mistake(r, {
          scene: { kind: "objects", thing: "구슬", count: n, layout: "row" },
          intro: `자룡이가 구슬 ${n}개를 두 묶음으로 갈랐어.`,
          right: `"${josa(a, "과", "와")} ${josa(n - a, "으로", "로")} 갈랐어."`,
          wrong: `"${josa(a, "과", "와")} ${josa(n - a + 1, "으로", "로")} 갈랐어."`,
          check: `두 묶음을 다시 모아서 ${josa(n, "이", "가")} 되는지 세어 봐.`,
          revealRight: `${josa(a, "과", "와")} ${josa(n - a, "을", "를")} 모으면 ${n}. 자룡이 말이 맞아.`,
          revealWrong: `${josa(a, "과", "와")} ${josa(n - a + 1, "을", "를")} 모으면 ${josa(n + 1, "이", "가")} 돼. 갈라도 모두 ${n}개여야 하니까 ${josa(a, "과", "와")} ${josa(n - a, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 1-3-2 덧셈의 의미 (오개념 a '더'라는 말만 보고 덧셈을 고름) ──
  "1-3-2": {
    calc: (r, lv): Draft => {
      const [a, b] = addPair(r, byLevel(lv, 3, 5, 6), byLevel(lv, 5, 9, 9));
      const thing = pick(r, THINGS);
      const side = pick(r, ["left", "right"] as const);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `왼쪽 ${thing} ${a}개와 오른쪽 ${thing} ${b}개를 모으면 모두 몇 개일까?`,
        text: `${a}개와 ${b}개를 모으면?`,
        scene: lv === 3 ? { kind: "number_sentence", text: `${a} + ${b}` } : { kind: "groups", thing, left: a, right: b, spread: side },
        choices: lv === 1 ? numChoices(r, a + b, [a + b - 1, a + b + 1], 2, 9) : null,
        answer: String(a + b),
        traps: { [String(a + b - 1)]: "1-3-3:b" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 두 묶음을 하나로 모은다고 생각해 봐.",
          `${a}에서 시작해서 ${b}번 더 세어 봐.`,
          `${a} 다음 수부터 손가락을 하나씩 펴면서 ${b}개를 세어 봐.`,
          `${a} + ${b}에서 마지막으로 말한 수가 답이야.`,
        ],
        reveal: `${a} 다음부터 ${b}번 세면 ${a + b}. 그래서 모두 ${a + b}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const [a, b] = addPair(r, 4, 9);
      const plus = `${a} + ${b}`;
      const minus = `${a} ${MINUS} ${b}`;
      if (lv === 3) {
        // '더'가 들어 있지만 빼는 이야기
        const big = a + b;
        const plus2 = `${big} + ${b}`;
        const minus2 = `${big} ${MINUS} ${b}`;
        return {
          format: "story",
          say: `쿠키가 ${big}개 있었는데, 자룡이가 ${b}개를 더 먹었어. 남은 쿠키를 구하는 식은 무엇일까?`,
          text: `쿠키 ${big}개, ${b}개를 더 먹었어. 남은 쿠키 식은?`,
          scene: null,
          choices: shuffled(r, [plus2, minus2]),
          answer: minus2,
          traps: { [plus2]: "1-3-2:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까? '더'라는 말에 속지 마.",
            "먹으면 쿠키가 많아질까, 적어질까?",
            "쿠키가 줄어드는 이야기인지, 모이는 이야기인지 생각해 봐.",
            "줄어드는 이야기에 맞는 식을 골라.",
          ],
          reveal: `먹으면 쿠키가 줄어들어. '더'라는 말이 있어도 빼는 이야기라서 ${josa(minus2, "이야", "야")}.`,
        };
      }
      const bird = lv === 1;
      return {
        format: "story",
        say: bird
          ? `새가 ${a}마리 앉아 있었는데, ${b}마리가 더 날아왔어. 모두 몇 마리인지 구하는 식은 무엇일까?`
          : `자룡이는 구슬 ${a}개, 친구는 구슬 ${b}개를 가지고 있어. 둘의 구슬을 모두 합한 수를 구하는 식은 무엇일까?`,
        text: bird ? `새 ${a}마리, ${b}마리가 더 왔어. 모두 몇 마리 식은?` : `구슬 ${a}개와 ${b}개, 모두 합한 식은?`,
        scene: null,
        choices: shuffled(r, [plus, minus]),
        answer: plus,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "두 묶음이 하나로 모이는 이야기인지, 줄어드는 이야기인지 생각해 봐.",
          "모두 몇인지 물으면 두 수를 모아야 해.",
          "모으는 이야기에 맞는 식을 골라.",
        ],
        reveal: `두 묶음을 모으는 이야기라서 덧셈, ${josa(plus, "이야", "야")}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "이야기를 듣고 덧셈인지 어떻게 알 수 있을까?",
          text: "덧셈 이야기인지 어떻게 알까?",
          good: "두 묶음을 모으는지 들어요",
          bad: "'더'라는 말이 있으면 덧셈이에요",
          trap: "1-3-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. '더 먹었어'는 많아지는 이야기일까?",
            "덧셈은 모이거나 늘어나는 이야기야.",
            "말 하나만 듣지 말고, 이야기에서 수가 어떻게 바뀌는지 들어 봐.",
            "말 하나가 아니라 이야기 전체를 듣는 방법을 골라.",
          ],
          reveal: "'더 먹었어'처럼 '더'가 있어도 줄어드는 이야기가 있어. 두 묶음을 모으는지 들어야 해.",
        }),
      (r) => {
        const [a, b] = addPair(r, 4, 9);
        return mistake(r, {
          scene: null,
          intro: `"사과 ${a}개가 있었는데, ${b}개를 더 샀어." 자룡이가 이 이야기의 식을 썼어.`,
          right: `"모이는 이야기니까 ${a} + ${b}."`,
          wrong: `"사과를 샀으니까 ${a} ${MINUS} ${b}."`,
          check: "사과가 많아지는지 적어지는지 생각해 봐.",
          revealRight: `사과를 더 사면 많아져. 모이는 이야기라서 ${a} + ${b}. 자룡이 말이 맞아.`,
          revealWrong: `사과를 더 사면 많아져. 그러니까 빼기가 아니라 ${a} + ${josa(b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 1-3-3 9까지 덧셈 (오개념 a 처음부터 다시 셈, b 이어 셀 때 시작 수를 한 번 더 셈) ──
  "1-3-3": {
    calc: (r, lv): Draft => {
      let [a, b] = addPair(r, byLevel(lv, 3, 5, 7), byLevel(lv, 6, 9, 9));
      if (lv === 3 && a > b) [a, b] = [b, a]; // 작은 수 + 큰 수: 큰 수부터 이어 세면 편하다
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${a} 더하기 ${josa(b, "은", "는")} 얼마일까?`,
        text: `${a} + ${b} = □`,
        scene: { kind: "number_sentence", text: `${a} + ${b}` },
        choices: lv === 1 ? numChoices(r, a + b, [a + b - 1, a + b + 1], 2, 9) : null,
        answer: String(a + b),
        traps: { [String(a + b - 1)]: "1-3-3:b" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 해 볼까?",
          `큰 수 ${Math.max(a, b)}에서 시작해서 ${Math.min(a, b)}번 이어 세어 봐.`,
          `${josa(Math.max(a, b), "은", "는")} 마음속에 넣어 두고, 그 다음 수부터 손가락을 ${Math.min(a, b)}개 펴면서 세어 봐.`,
          "마지막 손가락을 펼 때 말한 수가 답이야.",
        ],
        reveal: `${Math.max(a, b)} 다음부터 ${Math.min(a, b)}번 세면 ${a + b}. 그래서 ${a} + ${b} = ${a + b}.`,
      };
    },
    story: (r, lv): Draft => {
      const [a, b] = addPair(r, byLevel(lv, 3, 5, 7), byLevel(lv, 6, 9, 9));
      const thing = pick(r, ["구슬", "스티커", "딱지"]);
      return {
        format: "story",
        say: `자룡이는 ${josa(thing, "을", "를")} ${a}개 가지고 있었는데, 친구가 ${b}개를 더 줬어. 자룡이의 ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `${thing} ${a}개, ${b}개를 더 받았어. 모두 몇 개?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, a + b, [a + b - 1, a + b + 1], 2, 9) : null,
        answer: String(a + b),
        traps: { [String(a + b - 1)]: "1-3-3:b" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 처음에 몇 개, 받은 게 몇 개였지?",
          `${a}에서 시작해서 ${b}번 이어 세어 봐.`,
          `${a} 다음 수부터 손가락을 ${b}개 펴면서 세어 봐.`,
          "마지막 손가락을 펼 때 말한 수가 답이야.",
        ],
        reveal: `${a} 다음부터 ${b}번 세면 ${a + b}. ${josa(thing, "은", "는")} 모두 ${a + b}개야.`,
      };
    },
    think: [
      (r) => {
        const [a, b] = addPair(r, 7, 9);
        const big = Math.max(a, b);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          say: `${a} 더하기 ${josa(b, "을", "를")} 할 때 어떤 방법이 더 빠를까?`,
          text: `${a} + ${b}, 어떻게 셀까?`,
          good: `${big}에서 이어 세요`,
          bad: "1부터 모두 세요",
          trap: "1-3-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 1부터 다 세면 오래 걸리지?",
            "이미 아는 수는 다시 세지 않아도 돼.",
            "큰 수를 마음속에 넣어 두고 나머지만 세면 어떨까?",
            "세는 횟수가 적은 방법을 골라.",
          ],
          reveal: `${big}에서 이어 세면 조금만 세도 돼. 1부터 모두 세는 것보다 빨라.`,
        });
      },
      (r) => {
        const [a, b] = addPair(r, 6, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          intro: `자룡이가 ${a} + ${josa(b, "을", "를")} 이어 세기로 풀었어.`,
          right: `"${a} 다음부터 ${b}번 세니까 ${josa(a + b, "이야", "야")}."`,
          wrong: `"${a}부터 ${b}번 세니까 ${josa(a + b - 1, "이야", "야")}."`,
          check: `${josa(a, "은", "는")} 이미 있는 수니까 다음 수부터 세는지 봐.`,
          revealRight: `${a} 다음 수부터 ${b}번 세면 ${a + b}. 자룡이 말이 맞아.`,
          revealWrong: `${a}부터 세면 ${josa(a, "을", "를")} 한 번 더 센 거야. 다음 수부터 세면 ${a + b}.`,
        });
      },
    ],
  },

  // ── 1-3-4 뺄셈의 의미 (오개념 a 뺄셈을 작은 수에서 큰 수로 씀) ──
  "1-3-4": {
    calc: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 3, 6), int(r, 5, 9), int(r, 6, 9));
      const k = int(r, 1, n - 1);
      const thing = pick(r, FOOD);
      const right = `${n} ${MINUS} ${k}`;
      const flipped = `${k} ${MINUS} ${n}`;
      const plus = `${n} + ${k}`;
      return {
        format: "choose",
        say: `${thing} ${n}개 중에서 ${k}개를 먹었어. 남은 ${josa(thing, "을", "를")} 구하는 식은 무엇일까?`,
        text: `${thing} ${n}개 중 ${k}개를 먹었어. 남은 것 식은?`,
        scene: { kind: "take_away", thing, total: n, removed: k },
        choices: lv === 1 ? shuffled(r, [right, plus]) : shuffled(r, [right, flipped, plus]),
        answer: right,
        traps: { [flipped]: "1-3-4:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 그림을 다시 볼까? 먹은 것은 흐리게 보여.",
          "먹으면 줄어드니까 빼기야.",
          "처음에 있던 수에서 먹은 수를 빼야 해. 처음 수가 앞에 와.",
          "처음 수 빼기 먹은 수, 그 순서대로 쓴 식을 골라.",
        ],
        reveal: `처음에 ${n}개, 먹은 것이 ${k}개야. 처음 수에서 빼니까 ${right}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 4, 9);
      const b = int(r, 1, a - 1);
      const right = `${a} ${MINUS} ${b}`;
      const flipped = `${b} ${MINUS} ${a}`;
      const plus = `${a} + ${b}`;
      return {
        format: "story",
        say: `자룡이는 딱지가 ${a}장, 친구는 ${b}장 있어. 자룡이가 친구보다 몇 장 더 많은지 구하는 식은 무엇일까?`,
        text: `자룡이 ${a}장, 친구 ${b}장. 몇 장 더 많은지 식은?`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [right, plus]) : shuffled(r, [right, flipped, plus]),
        answer: right,
        traps: { [flipped]: "1-3-4:a", [plus]: "1-3-7:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "몇 장 더 많은지는 두 수의 차이야. 차이는 빼기로 구해.",
          "큰 수에서 작은 수를 빼야 해.",
          "큰 수가 앞에 오는 빼기 식을 골라.",
        ],
        reveal: `차이를 구할 때는 큰 수에서 작은 수를 빼. 그래서 ${right}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "이야기를 듣고 뺄셈인지 어떻게 알 수 있을까?",
          text: "뺄셈 이야기인지 어떻게 알까?",
          good: "덜어 내거나 차이를 묻는지 들어요",
          bad: "수가 두 개 나오면 무조건 빼요",
          trap: null,
          hints: [
            "괜찮아, 다시 생각해 보자. 수가 두 개 나오는 덧셈 이야기도 있지?",
            "뺄셈은 줄어들거나, 두 수의 차이를 묻는 이야기야.",
            "이야기에서 수가 줄어드는지, 얼마나 더 많은지 묻는지 들어 봐.",
            "이야기 내용을 듣는 방법을 골라.",
          ],
          reveal: "먹었다, 주었다처럼 줄어들거나, 몇 개 더 많은지 물으면 뺄셈이야.",
        }),
      (r) => {
        const a = int(r, 5, 9);
        const b = int(r, 1, a - 2);
        return mistake(r, {
          scene: { kind: "take_away", thing: "사과", total: a, removed: b },
          intro: `사과 ${a}개 중 ${b}개를 먹었어. 자룡이가 식을 썼어.`,
          right: `"${a} ${MINUS} ${b}."`,
          wrong: `"${b} ${MINUS} ${a}."`,
          check: "처음에 있던 수가 앞에 오는지 봐.",
          revealRight: `처음에 ${a}개에서 ${b}개를 빼니까 ${a} ${MINUS} ${b}. 자룡이 말이 맞아.`,
          revealWrong: `빼기는 처음에 있던 수를 앞에 써. ${a} ${MINUS} ${josa(b, "이", "가")} 맞아.`,
        });
      },
    ],
  },

  // ── 1-3-5 9까지 뺄셈 (오개념 a 거꾸로 셀 때 하나씩 어긋남) ──
  "1-3-5": {
    calc: (r, lv): Draft => {
      const a = byLevel(lv, int(r, 3, 6), int(r, 5, 9), int(r, 7, 9));
      const b = int(r, 1, lv === 3 ? a - 1 : Math.min(4, a - 1));
      const thing = pick(r, FOOD);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${a} 빼기 ${josa(b, "은", "는")} 얼마일까?`,
        text: `${a} ${MINUS} ${b} = □`,
        scene: lv === 1 ? { kind: "take_away", thing, total: a, removed: b } : { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
        choices: lv === 1 ? numChoices(r, a - b, [a - b + 1, a - b - 1], 0, 9) : null,
        answer: String(a - b),
        traps: { [String(a - b + 1)]: "1-3-5:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 해 볼까?",
          `${a}에서 거꾸로 ${b}번 세어 봐. ${josa(a, "은", "는")} 세지 않고, 그 앞의 수부터 세어.`,
          `손가락 ${a}개를 펴고, ${b}개를 접어 봐. 남은 손가락을 세어 봐.`,
          "남은 손가락 수가 답이야.",
        ],
        reveal: `${a}에서 거꾸로 ${b}번 세면 ${a - b}. 그래서 ${a} ${MINUS} ${b} = ${a - b}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = byLevel(lv, int(r, 3, 6), int(r, 5, 9), int(r, 7, 9));
      const b = int(r, 1, a - 1);
      const thing = pick(r, FOOD);
      return {
        format: "story",
        say: `${thing} ${a}개가 있었는데, 자룡이가 ${b}개를 먹었어. 남은 ${josa(thing, "은", "는")} 몇 개일까?`,
        text: `${thing} ${a}개, ${b}개를 먹었어. 남은 것은?`,
        scene: lv === 3 ? null : { kind: "take_away", thing, total: a, removed: b },
        choices: lv === 1 ? numChoices(r, a - b, [a - b + 1, a - b - 1], 0, 9) : null,
        answer: String(a - b),
        traps: { [String(a - b + 1)]: "1-3-5:a", [String(a + b)]: "1-3-7:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 먹으면 줄어들지?",
          `${a}에서 거꾸로 ${b}번 세어 봐.`,
          `손가락 ${a}개를 펴고, 먹은 만큼 ${b}개를 접어 봐.`,
          "남은 손가락 수가 답이야.",
        ],
        reveal: `${a}에서 ${b}개를 빼면 ${a - b}. 남은 ${josa(thing, "은", "는")} ${a - b}개야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 6, 9);
        const b = int(r, 1, 3);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
          say: `${a} 빼기 ${josa(b, "을", "를")} 할 때 어떻게 하면 좋을까?`,
          text: `${a} ${MINUS} ${b}, 어떻게 할까?`,
          good: `${a}에서 거꾸로 ${b}번 세요`,
          bad: `${a}에서 앞으로 ${b}번 세요`,
          trap: null,
          hints: [
            "괜찮아, 다시 생각해 보자. 빼면 수가 커질까, 작아질까?",
            "작아지려면 수를 거꾸로 세야 해.",
            "앞으로 세면 수가 커져. 그건 더하기야.",
            "수가 작아지는 방법을 골라.",
          ],
          reveal: `빼기는 작아지는 거라서 ${a}에서 거꾸로 ${b}번 세면 돼.`,
        });
      },
      (r) => {
        const a = int(r, 6, 9);
        const b = int(r, 2, 4);
        const back = Array.from({ length: b }, (_, i) => a - i - 1).join(", ");
        const wrongBack = Array.from({ length: b }, (_, i) => a - i).join(", ");
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
          intro: `자룡이가 ${a} ${MINUS} ${josa(b, "을", "를")} 거꾸로 세어서 풀었어.`,
          right: `"${back}. 그래서 ${josa(a - b, "이야", "야")}."`,
          wrong: `"${wrongBack}. 그래서 ${josa(a - b + 1, "이야", "야")}."`,
          check: `${josa(a, "을", "를")} 세었는지, 그 앞의 수부터 세었는지 봐.`,
          revealRight: `${josa(a, "은", "는")} 세지 않고 그 앞의 수부터 ${b}번 세면 ${a - b}. 자룡이 말이 맞아.`,
          revealWrong: `${a}부터 세면 하나가 어긋나. 그 앞의 수부터 ${b}번 세면 ${josa(a - b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 1-3-6 0이 있는 덧셈·뺄셈 (오개념 a 0을 더하면 1 커진다고 생각) ──
  "1-3-6": {
    calc: (r, lv): Draft => {
      const n = int(r, 1, 9);
      const form = byLevel(lv, pick(r, ["n+0", "n-0"] as const), pick(r, ["n+0", "0+n", "n-0"] as const), pick(r, ["0+n", "n-n", "n-0"] as const));
      const text = form === "n+0" ? `${n} + 0` : form === "0+n" ? `0 + ${n}` : form === "n-0" ? `${n} ${MINUS} 0` : `${n} ${MINUS} ${n}`;
      const ans = form === "n-n" ? 0 : n;
      const sayText = form === "n+0" ? `${n} 더하기 0` : form === "0+n" ? `0 더하기 ${n}` : form === "n-0" ? `${n} 빼기 0` : `${n} 빼기 ${n}`;
      const traps: Record<string, string> = {};
      if (form === "n+0" || form === "0+n") {
        if (n + 1 <= 9) traps[String(n + 1)] = "1-3-6:a";
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${josa(sayText, "은", "는")} 얼마일까?`,
        text: `${text} = □`,
        scene: { kind: "number_sentence", text },
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 0, 9) : null,
        answer: String(ans),
        traps,
        fastSeconds: FAST_CHOOSE,
        hints: [
          form === "n-n" ? "괜찮아, 다시 볼까? 있는 것을 모두 빼는 거야." : "괜찮아, 다시 볼까? 0은 '아무것도 없음'이야.",
          form === "n-n" ? "있는 것을 모두 빼면 무엇이 남을까?" : "아무것도 더하거나 빼지 않으면 수가 바뀔까?",
          form === "n-n" ? "사탕을 모두 먹으면 접시에 몇 개가 남을까?" : "사탕 접시에 아무것도 넣거나 꺼내지 않았다고 생각해 봐.",
          form === "n-n" ? "모두 빼고 남은 것이 없을 때의 수를 써." : "처음 수가 그대로인지 생각하고 답을 써.",
        ],
        reveal: form === "n-n" ? `${n}에서 ${josa(n, "을", "를")} 모두 빼면 아무것도 없어. 그래서 0.` : `0은 아무것도 없다는 뜻이야. 그래서 ${text} = ${n}, 그대로야.`,
      };
    },
    story: (r, lv): Draft => {
      const n = int(r, 2, 9);
      const thing = pick(r, FOOD);
      const which = byLevel(lv, "none" as const, pick(r, ["none", "empty"] as const), pick(r, ["all", "empty"] as const));
      const say =
        which === "none"
          ? `접시에 ${thing} ${n}개가 있어. 아무도 먹지 않았어. 접시에 남은 ${josa(thing, "은", "는")} 몇 개일까?`
          : which === "empty"
            ? `빈 바구니에 ${thing} ${n}개를 넣었어. 바구니에는 ${josa(thing, "이", "가")} 몇 개 있을까?`
            : `접시에 ${thing} ${n}개가 있었는데, 친구들이 모두 먹었어. 접시에 남은 ${josa(thing, "은", "는")} 몇 개일까?`;
      const ans = which === "all" ? 0 : n;
      return {
        format: "story",
        say,
        text: which === "none" ? `${thing} ${n}개, 아무도 안 먹었어. 남은 것은?` : which === "empty" ? `빈 바구니에 ${n}개를 넣었어. 몇 개?` : `${thing} ${n}개를 모두 먹었어. 남은 것은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 0, 9) : null,
        answer: String(ans),
        traps: which === "all" ? {} : n + 1 <= 9 ? { [String(n + 1)]: "1-3-6:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          which === "all" ? "모두 먹으면 무엇이 남을까?" : "더 생기거나 없어진 것이 있었는지 들어 봐.",
          which === "empty" ? "빈 바구니에는 처음에 아무것도 없었어. 넣은 것만 있겠지?" : which === "all" ? "접시에 하나도 남지 않았을 때 어떤 수로 말하는지 떠올려 봐." : "아무도 먹지 않으면 처음 그대로야.",
          "이야기에 맞는 수를 써.",
        ],
        reveal: which === "all" ? "모두 먹으면 하나도 남지 않아. 그래서 0개야." : `0을 더하거나 빼도 그대로야. 그래서 ${n}개야.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 2, 8);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${n} + 0` },
          say: `${n} 더하기 0이 ${n}인 까닭은 무엇일까?`,
          text: `${n} + 0이 왜 ${n}일까?`,
          good: "더한 것이 없어서 그대로예요",
          bad: "0을 더하면 1 커져요",
          trap: "1-3-6:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 0은 몇 개를 뜻할까?",
            "0은 '하나도 없음'이야.",
            "아무것도 넣지 않은 바구니를 떠올려 봐. 바뀐 게 있을까?",
            "0의 뜻에 맞는 까닭을 골라.",
          ],
          reveal: "0은 아무것도 없다는 뜻이야. 아무것도 더하지 않았으니 수가 그대로야.",
        });
      },
      (r) => {
        const n = int(r, 2, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${n} ${MINUS} ${n}` },
          intro: `자룡이가 ${n} ${MINUS} ${josa(n, "을", "를")} 풀었어.`,
          right: `"모두 빼면 아무것도 없으니까 0이야."`,
          wrong: `"0을 빼는 거랑 같으니까 ${josa(n, "이야", "야")}."`,
          check: `${n}개에서 ${n}개를 모두 꺼낸다고 생각해 봐.`,
          revealRight: `${n}개에서 ${n}개를 모두 빼면 하나도 없어. 0이야. 자룡이 말이 맞아.`,
          revealWrong: `${n}개에서 ${n}개를 모두 빼면 하나도 남지 않아. 답은 0이야.`,
        });
      },
    ],
  },

  // ── 1-3-7 덧셈·뺄셈을 골라 식으로 쓴다 (오개념 a 수만 보고 무조건 더함, b '='를 '답을 써라'로 이해) ──
  "1-3-7": {
    calc: (r, lv): Draft => {
      const kind = pick(r, ["all", "left", "more"] as const);
      const [x, y] = addPair(r, 4, 9);
      // 모두: 두 수(합 9 이하). 남은·더 많은: 큰 수 x+y에서 y를 뺀다
      const big = kind === "all" ? x : x + y;
      const small = y;
      const plus = `${big} + ${small}`;
      const minus = `${big} ${MINUS} ${small}`;
      const answer = kind === "all" ? plus : minus;
      const extra = lv === 3 ? ` 강아지도 ${int(r, 1, 3)}마리 있었어.` : "";
      const say =
        kind === "all"
          ? `연못에 오리가 ${big}마리, 거위가 ${small}마리 있어.${extra} 오리와 거위는 모두 몇 마리일까? 알맞은 식을 골라 줘.`
          : kind === "left"
            ? `풍선이 ${big}개 있었는데, ${small}개가 터졌어.${extra} 남은 풍선은 몇 개일까? 알맞은 식을 골라 줘.`
            : `빨간 꽃이 ${big}송이, 노란 꽃이 ${small}송이 있어.${extra} 빨간 꽃이 몇 송이 더 많을까? 알맞은 식을 골라 줘.`;
      return {
        format: "choose",
        say,
        text: kind === "all" ? `오리 ${big}, 거위 ${small}. 모두 몇 마리 식은?` : kind === "left" ? `풍선 ${big}개, ${small}개 터짐. 남은 것 식은?` : `빨간 꽃 ${big}, 노란 꽃 ${small}. 몇 송이 더 많은지 식은?`,
        scene: null,
        choices: shuffled(r, [plus, minus]),
        answer,
        traps: kind === "all" ? {} : { [plus]: "1-3-7:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 마지막에 무엇을 묻는지 잘 들어.",
          "'모두'를 물으면 모으고, '남은'이나 '더 많은'을 물으면 빼.",
          extra ? "강아지는 묻지 않았어. 묻는 것과 상관없는 수는 빼고 생각해." : "수가 모이는 이야기인지, 줄어들거나 차이를 묻는 이야기인지 생각해 봐.",
          "질문에 맞는 식을 골라.",
        ],
        reveal: kind === "all" ? `'모두 몇'을 물으니 모아야 해. ${plus}.` : `${kind === "left" ? "'남은'" : "'더 많은'"} 것을 물으니 빼야 해. ${minus}.`,
      };
    },
    story: (r, lv): Draft => {
      const kind = pick(r, ["all", "left"] as const);
      const [a, b] = addPair(r, byLevel(lv, 4, 5, 6), 9);
      const total = a + b;
      const ans = kind === "all" ? total : a;
      const extra = lv === 3 ? ` 동생은 ${int(r, 1, 3)}살이야.` : "";
      return {
        format: "story",
        say:
          kind === "all"
            ? `자룡이는 사탕 ${a}개를 가지고 있었는데, 엄마가 ${b}개를 더 주셨어.${extra} 자룡이의 사탕은 모두 몇 개일까?`
            : `자룡이는 사탕 ${total}개를 가지고 있었는데, 동생에게 ${b}개를 주었어.${extra} 자룡이에게 남은 사탕은 몇 개일까?`,
        text: kind === "all" ? `사탕 ${a}개, ${b}개를 더 받았어. 모두 몇 개?` : `사탕 ${total}개, ${b}개를 주었어. 남은 것은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 0, 9) : null,
        answer: String(ans),
        traps: kind === "left" && total + b <= 9 ? { [String(total + b)]: "1-3-7:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 사탕이 많아졌어, 적어졌어?",
          kind === "all" ? "받으면 많아지니까 더해." : "주면 적어지니까 빼.",
          kind === "all" ? `${a}에서 ${b}번 이어 세어 봐.` : `${total}에서 거꾸로 ${b}번 세어 봐.`,
          extra ? "동생 나이는 사탕과 상관없어. 사탕 수만 계산해." : "마지막에 말한 수가 답이야.",
        ],
        reveal: kind === "all" ? `받으면 많아져. ${a} + ${b} = ${total}. 모두 ${total}개야.` : `주면 적어져. ${total} ${MINUS} ${b} = ${a}. 남은 사탕은 ${a}개야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "이야기 문제를 풀 때 무엇을 먼저 잘 들어야 할까?",
          text: "이야기 문제, 무엇을 먼저 들을까?",
          good: "무엇을 묻는지 들어요",
          bad: "나온 수를 모두 더해요",
          trap: "1-3-7:a",
          hints: [
            "괜찮아, 다시 생각해 보자. '남은 것'을 묻는데 더하면 맞을까?",
            "질문이 '모두'인지, '남은'인지, '더 많은'인지에 따라 식이 달라.",
            "이야기 마지막 질문을 다시 떠올려 봐.",
            "질문을 듣는 방법을 골라.",
          ],
          reveal: "무엇을 묻는지에 따라 더할지 뺄지가 정해져. 수만 보고 더하면 안 돼.",
        }),
      (r) => {
        const total = int(r, 4, 7);
        const b = int(r, 1, Math.min(9 - total, total - 1)); // 틀린 말(더한 수)도 9를 넘지 않게
        return mistake(r, {
          scene: null,
          intro: `"풍선 ${total}개 중에서 ${b}개가 날아갔어. 남은 풍선은?" 자룡이가 풀었어.`,
          right: `"날아가면 줄어드니까 ${total} ${MINUS} ${b}, ${josa(total - b, "이야", "야")}."`,
          wrong: `"수가 두 개니까 더해서 ${josa(total + b, "이야", "야")}."`,
          check: "풍선이 많아지는지 적어지는지 생각해 봐.",
          revealRight: `날아가면 줄어들어. ${total} ${MINUS} ${b} = ${total - b}. 자룡이 말이 맞아.`,
          revealWrong: `날아가면 줄어드니까 빼야 해. ${total} ${MINUS} ${b} = ${total - b}.`,
        });
      },
    ],
  },

  // ── 1-4-1 길이 비교 (오개념 a 끝을 맞추지 않고 비교) ──
  "1-4-1": {
    calc: (r, lv): Draft => {
      const p = pencilPair(r, lv);
      const askLong = lv === 1 || r() < 0.5;
      const answer = askLong ? p.long : p.short;
      return {
        format: "choose",
        say: `두 연필 중에서 더 ${askLong ? "긴" : "짧은"} 연필은 어느 것일까?`,
        text: `더 ${askLong ? "긴" : "짧은"} 연필은?`,
        scene: { kind: "pencils", lengths: p.lengths, offsets: p.offsets },
        choices: ["위", "아래"],
        answer,
        traps: lv === 3 ? { [askLong ? p.short : p.long]: "1-4-1:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 두 연필을 다시 볼까?",
          "길이를 비교할 때는 한쪽 끝을 똑같이 맞춰야 해.",
          "두 연필의 왼쪽 끝을 손가락으로 맞춘다고 생각해 봐. 그다음 오른쪽 끝을 비교해.",
          `끝을 맞췄을 때 더 ${askLong ? "많이 나오는" : "덜 나오는"} 연필을 골라.`,
        ],
        reveal: `왼쪽 끝을 맞추면 ${p.long} 연필이 더 길고, ${p.short} 연필이 더 짧아.`,
      };
    },
    story: (r, lv): Draft => {
      const p = pencilPair(r, lv);
      const owner: Record<Pos, string> = { 위: "자룡이", 아래: "친구" };
      return {
        format: "story",
        say: "자룡이와 친구가 연필 길이를 재 보기로 했어. 위 연필은 자룡이 것, 아래 연필은 친구 것이야. 누구 연필이 더 길까?",
        text: "위는 자룡이, 아래는 친구 연필. 누구 연필이 더 길까?",
        scene: { kind: "pencils", lengths: p.lengths, offsets: p.offsets },
        choices: ["자룡이", "친구"],
        answer: owner[p.long],
        traps: lv === 3 ? { [owner[p.short]]: "1-4-1:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 두 연필을 다시 볼까?",
          "길이를 비교할 때는 한쪽 끝을 똑같이 맞춰야 해.",
          "두 연필의 왼쪽 끝이 같은 곳에 있는지 먼저 봐. 다르면 맞춘다고 생각해.",
          "끝을 맞췄을 때 더 많이 나오는 연필의 주인을 골라.",
        ],
        reveal: `왼쪽 끝을 맞추면 ${p.long} 연필이 더 길어. 그래서 ${owner[p.long]}의 연필이 더 길어.`,
      };
    },
    think: [
      (r) => {
        const p = pencilPair(r, 3);
        return strategy(r, {
          scene: { kind: "pencils", lengths: p.lengths, offsets: p.offsets },
          say: "두 연필의 길이를 바르게 비교하려면 어떻게 해야 할까?",
          text: "길이를 바르게 비교하려면?",
          good: "한쪽 끝을 맞추고 비교해요",
          bad: "오른쪽 끝만 보고 비교해요",
          trap: "1-4-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 출발선이 다르면 달리기 시합이 공평할까?",
            "길이를 잴 때도 출발선, 즉 한쪽 끝이 같아야 해.",
            "한 연필을 옆으로 밀면 오른쪽 끝이 바뀌지만 길이는 그대로야.",
            "끝을 맞추는 방법을 골라.",
          ],
          reveal: "연필을 옆으로 밀어도 길이는 그대로야. 그래서 한쪽 끝을 맞추고 비교해야 해.",
        });
      },
      (r) => {
        const p = pencilPair(r, 3);
        return mistake(r, {
          scene: { kind: "pencils", lengths: p.lengths, offsets: p.offsets },
          intro: "자룡이가 두 연필을 보고 말했어.",
          right: `"왼쪽 끝을 맞춰 보면 ${p.long} 연필이 더 길어."`,
          wrong: `"오른쪽 끝이 더 멀리 나왔으니까 ${p.short} 연필이 더 길어."`,
          check: "두 연필의 왼쪽 끝을 맞춘다고 생각하고 비교해 봐.",
          revealRight: `왼쪽 끝을 맞추면 ${p.long} 연필이 더 길어. 자룡이 말이 맞아.`,
          revealWrong: `${p.short} 연필은 옆으로 밀려 있을 뿐이야. 끝을 맞추면 ${p.long} 연필이 더 길어.`,
        });
      },
    ],
  },

  // ── 1-4-2 무게 비교 (오개념 a 큰 것이 무조건 무겁다고 생각) ──
  "1-4-2": {
    calc: (r, lv): Draft => {
      const pair = pick(r, HEAVY_LIGHT.filter((x) => (lv === 3 ? x.tricky : !x.tricky)));
      const heavyLeft = r() < 0.5;
      const askHeavy = lv === 1 || r() < 0.5;
      const answer = askHeavy ? pair.heavy.name : pair.light.name;
      return {
        format: "choose",
        say: `시소에 ${josa(pair.heavy.name, "과", "와")} ${josa(pair.light.name, "을", "를")} 올렸어. 어느 것이 더 ${askHeavy ? "무거울까" : "가벼울까"}?`,
        text: `더 ${askHeavy ? "무거운" : "가벼운"} 것은?`,
        scene: { kind: "seesaw", left: heavyLeft ? pair.heavy.emoji : pair.light.emoji, right: heavyLeft ? pair.light.emoji : pair.heavy.emoji, down: heavyLeft ? "left" : "right" },
        choices: shuffled(r, [pair.heavy.name, pair.light.name]),
        answer,
        traps: lv === 3 ? { [askHeavy ? pair.light.name : pair.heavy.name]: "1-4-2:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 시소를 다시 볼까? 크기는 잠깐 잊어버려.",
          "시소는 무거운 쪽이 아래로 내려가.",
          "시소에서 아래로 내려간 쪽과 위로 올라간 쪽을 찾아봐.",
          `${askHeavy ? "아래로 내려간" : "위로 올라간"} 쪽에 있는 것을 골라.`,
        ],
        reveal: `시소는 무거운 쪽이 내려가. ${josa(pair.heavy.name, "이", "가")} 있는 쪽이 내려갔으니까 ${josa(pair.heavy.name, "이", "가")} 더 무겁고, ${josa(pair.light.name, "이", "가")} 더 가벼워.`,
      };
    },
    story: (r, lv): Draft => {
      if (lv === 3) {
        const [a, b, c] = shuffled(r, [["수박", "🍉"], ["사과", "🍎"], ["딸기", "🍓"]] as const).map((x) => x[0]);
        // a > b > c 순서로 말해 준다 (실제 무게와 상관없는 말놀이)
        const askHeavy = r() < 0.5;
        return {
          format: "story",
          say: `자룡이가 저울로 재 봤어. ${josa(a, "이", "가")} ${b}보다 무겁고, ${josa(b, "이", "가")} ${c}보다 무거웠어. 셋 중에서 가장 ${askHeavy ? "무거운" : "가벼운"} 것은 무엇일까?`,
          text: `${a} > ${b}, ${b} > ${c} (무게). 가장 ${askHeavy ? "무거운" : "가벼운"} 것은?`,
          scene: null,
          choices: shuffled(r, [a, b, c]),
          answer: askHeavy ? a : c,
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까?",
            "두 번 잰 것을 하나씩 떠올려 봐. 두 번 다 나온 것이 하나 있어.",
            "무거운 순서대로 한 줄로 세워 봐.",
            `줄의 ${askHeavy ? "맨 앞" : "맨 끝"}에 있는 것을 골라.`,
          ],
          reveal: `무거운 순서는 ${a}, ${b}, ${c}야. 가장 ${askHeavy ? "무거운" : "가벼운"} 것은 ${josa(askHeavy ? a : c, "이야", "야")}.`,
        };
      }
      const pair = pick(r, HEAVY_LIGHT.filter((x) => (lv === 2 ? true : !x.tricky)));
      const heavyLeft = r() < 0.5;
      return {
        format: "story",
        say: `자룡이가 놀이터 시소 양쪽에 ${josa(pair.heavy.name, "과", "와")} ${josa(pair.light.name, "을", "를")} 올려 봤어. 그림을 보고, 더 무거운 것을 골라 줘.`,
        text: "시소에서 더 무거운 것은?",
        scene: { kind: "seesaw", left: heavyLeft ? pair.heavy.emoji : pair.light.emoji, right: heavyLeft ? pair.light.emoji : pair.heavy.emoji, down: heavyLeft ? "left" : "right" },
        choices: shuffled(r, [pair.heavy.name, pair.light.name]),
        answer: pair.heavy.name,
        traps: pair.tricky ? { [pair.light.name]: "1-4-2:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 시소를 다시 볼까?",
          "시소는 무거운 쪽이 아래로 내려가.",
          "크기가 커 보이는 것이 꼭 무거운 건 아니야. 내려간 쪽을 봐.",
          "아래로 내려간 쪽에 있는 것을 골라.",
        ],
        reveal: `${josa(pair.heavy.name, "이", "가")} 있는 쪽이 내려갔어. 그래서 ${josa(pair.heavy.name, "이", "가")} 더 무거워.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "seesaw", left: "🪨", right: "🎈", down: "left" },
          say: "크기가 크면 꼭 더 무거울까?",
          text: "크면 꼭 더 무거울까?",
          good: "아니요, 들어 보거나 시소로 재 봐야 알아요",
          bad: "네, 큰 것이 항상 더 무거워요",
          trap: "1-4-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 커다란 풍선과 작은 돌을 떠올려 봐.",
            "풍선은 크지만 아주 가벼워.",
            "크기와 무게는 다를 수 있어. 무게는 어떻게 알 수 있을까?",
            "직접 재 보는 방법을 골라.",
          ],
          reveal: "풍선은 커도 가볍고, 돌은 작아도 무거워. 무게는 들어 보거나 시소·저울로 재 봐야 알아.",
        }),
      (r) => {
        const pair = pick(r, HEAVY_LIGHT.filter((x) => x.tricky));
        const heavyLeft = r() < 0.5;
        return mistake(r, {
          scene: { kind: "seesaw", left: heavyLeft ? pair.heavy.emoji : pair.light.emoji, right: heavyLeft ? pair.light.emoji : pair.heavy.emoji, down: heavyLeft ? "left" : "right" },
          intro: "자룡이가 시소를 보고 말했어.",
          right: `"${josa(pair.heavy.name, "이", "가")} 있는 쪽이 내려갔으니까 ${josa(pair.heavy.name, "이", "가")} 더 무거워."`,
          wrong: `"${josa(pair.light.name, "이", "가")} 더 크니까 ${josa(pair.light.name, "이", "가")} 더 무거워."`,
          check: "시소에서 어느 쪽이 내려갔는지 봐.",
          revealRight: `${josa(pair.heavy.name, "이", "가")} 있는 쪽이 내려갔어. 자룡이 말이 맞아.`,
          revealWrong: `${josa(pair.light.name, "은", "는")} 커도 가벼워. 내려간 쪽의 ${josa(pair.heavy.name, "이", "가")} 더 무거워.`,
        });
      },
    ],
  },

  // ── 1-4-3 넓이 비교 (오개념 a 길쭉한 쪽이 넓다고 판단) ──
  "1-4-3": {
    calc: (r, lv): Draft => {
      let a: Size;
      let b: Size;
      if (lv === 1) {
        const s = int(r, 2, 3);
        a = [s + 1, s + 1];
        b = [s, s - 1];
      } else if (lv === 2) {
        a = [int(r, 2, 4), int(r, 2, 3)];
        do b = [int(r, 2, 4), int(r, 2, 3)];
        while (cells(b) === cells(a));
      } else {
        // 길쭉한 판(좁다) vs 네모난 판(넓다)
        a = [int(r, 6, 7), 1];
        b = [3, 3];
      }
      const swap = r() < 0.5;
      const [ga, na] = swap ? [b, a] : [a, b];
      const askWide = lv === 1 || r() < 0.5;
      const wide = cells(ga) > cells(na) ? "가" : "나";
      const narrow = wide === "가" ? "나" : "가";
      const long = Math.max(...ga) > Math.max(...na) ? "가" : "나";
      return {
        format: "choose",
        say: `가와 나 중에서 더 ${askWide ? "넓은" : "좁은"} 것은 어느 것일까?`,
        text: `더 ${askWide ? "넓은" : "좁은"} 것은?`,
        scene: { kind: "areas", a: ga, b: na, grid: lv !== 1 },
        choices: ["가", "나"],
        answer: askWide ? wide : narrow,
        traps: lv === 3 ? { [askWide ? long : long === "가" ? "나" : "가"]: "1-4-3:a" } : {},
        fastSeconds: lv === 1 ? FAST_CHOOSE : FAST_MANIPULATE,
        hints: [
          "괜찮아, 두 판을 다시 볼까? 길이만 보면 안 돼.",
          "넓이는 겹쳐 보거나, 같은 크기 칸이 몇 개인지 세어서 비교해.",
          lv === 1 ? "작은 판을 큰 판 위에 올린다고 생각해 봐. 어느 쪽이 남을까?" : "가와 나의 칸을 하나씩 세어 봐.",
          `${lv === 1 ? "겹쳤을 때" : "칸 수를 비교했을 때"} 더 ${askWide ? "큰" : "작은"} 쪽을 골라.`,
        ],
        reveal: lv === 1 ? `겹쳐 보면 ${wide} 판이 남아. 그래서 ${wide} 판이 더 넓어.` : `칸을 세면 가 판은 ${cells(ga)}칸, 나 판은 ${cells(na)}칸이야. 그래서 ${wide} 판이 더 넓어.`,
      };
    },
    story: (r, lv): Draft => {
      const a: Size = lv === 3 ? [int(r, 6, 7), 1] : [int(r, 2, 3), int(r, 2, 3)];
      let b: Size = lv === 3 ? [3, 3] : [int(r, 2, 4), int(r, 2, 3)];
      while (cells(b) === cells(a)) b = [b[0] + 1, b[1]];
      const swap = r() < 0.5;
      const [ga, na] = swap ? [b, a] : [a, b];
      const owner = { 가: "자룡이", 나: "친구" } as const;
      const wide = cells(ga) > cells(na) ? "가" : "나";
      const long = Math.max(...ga) > Math.max(...na) ? "가" : "나";
      return {
        format: "story",
        say: "자룡이와 친구가 손수건을 펼쳤어. 가 손수건은 자룡이 것, 나 손수건은 친구 것이야. 누구 손수건이 더 넓을까?",
        text: "가: 자룡이, 나: 친구 손수건. 누구 것이 더 넓을까?",
        scene: { kind: "areas", a: ga, b: na, grid: true },
        choices: ["자룡이", "친구"],
        answer: owner[wide],
        traps: lv === 3 && long !== wide ? { [owner[long]]: "1-4-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 두 손수건을 다시 볼까?",
          "넓이는 같은 크기 칸이 몇 개인지 세어서 비교할 수 있어.",
          "가와 나의 칸을 하나씩 세어 봐. 길쭉하다고 넓은 건 아니야.",
          "칸이 더 많은 손수건의 주인을 골라.",
        ],
        reveal: `가 손수건은 ${cells(ga)}칸, 나 손수건은 ${cells(na)}칸이야. 그래서 ${owner[wide]}의 손수건이 더 넓어.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "areas", a: [6, 1], b: [3, 3], grid: false },
          say: "두 종이 중 어느 것이 더 넓은지 알아보려면 어떻게 할까?",
          text: "더 넓은 것을 알아보려면?",
          good: "겹쳐 보거나 같은 칸이 몇 개인지 세요",
          bad: "더 긴 쪽이 넓다고 해요",
          trap: "1-4-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 길쭉한 종이는 길지만 폭이 좁지?",
            "넓이는 길이 하나만으로 알 수 없어.",
            "두 종이를 겹쳐 보면 어느 쪽이 남는지 알 수 있어.",
            "겹치거나 칸을 세는 방법을 골라.",
          ],
          reveal: "길쭉하면 길어도 좁을 수 있어. 넓이는 겹쳐 보거나 같은 칸이 몇 개인지 세어서 비교해.",
        }),
      (r) => {
        const long: Size = [int(r, 6, 7), 1];
        const sq: Size = [3, 3];
        const longFirst = r() < 0.5;
        const [ga, na] = longFirst ? [long, sq] : [sq, long];
        const lname = longFirst ? "가" : "나";
        const sname = longFirst ? "나" : "가";
        return mistake(r, {
          scene: { kind: "areas", a: ga, b: na, grid: true },
          intro: "자룡이가 두 판을 보고 말했어.",
          right: `"칸을 세어 보니 ${sname} 판이 더 넓어."`,
          wrong: `"${lname} 판이 더 기니까 더 넓어."`,
          check: "가와 나의 칸 수를 세어 봐.",
          revealRight: `${lname} 판은 ${cells(long)}칸, ${sname} 판은 9칸이야. ${sname} 판이 더 넓어. 자룡이 말이 맞아.`,
          revealWrong: `${lname} 판은 길지만 ${cells(long)}칸뿐이야. ${sname} 판은 9칸이라서 더 넓어.`,
        });
      },
    ],
  },

  // ── 1-4-4 담을 수 있는 양 비교 (오개념 a 물 높이만 보고 판단) ──
  "1-4-4": {
    calc: (r, lv): Draft => {
      let more: Jar;
      let less: Jar;
      if (lv === 1) {
        const w = int(r, 1, 3);
        const lo = int(r, 1, 3);
        more = { width: w, level: lo + 2 };
        less = { width: w, level: lo };
      } else if (lv === 2) {
        const lvl = int(r, 2, 4);
        more = { width: 3, level: lvl };
        less = { width: 1, level: lvl };
      } else {
        // 높이는 낮지만 넓은 그릇에 더 많이
        more = { width: 3, level: 4 };
        less = { width: 1, level: 5 };
      }
      const moreFirst = r() < 0.5;
      const askMore = lv === 1 || r() < 0.5;
      const moreName = moreFirst ? "가" : "나";
      const lessName = moreFirst ? "나" : "가";
      return {
        format: "choose",
        say: `가와 나 중에서 물이 더 ${askMore ? "많이" : "적게"} 들어 있는 그릇은 어느 것일까?`,
        text: `물이 더 ${askMore ? "많은" : "적은"} 그릇은?`,
        scene: { kind: "cups", a: moreFirst ? more : less, b: moreFirst ? less : more },
        choices: ["가", "나"],
        answer: askMore ? moreName : lessName,
        traps: lv === 3 ? { [askMore ? lessName : moreName]: "1-4-4:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 두 그릇을 다시 볼까?",
          lv === 1 ? "두 그릇의 크기가 같아. 이럴 때는 물 높이를 비교하면 돼." : "그릇의 굵기가 달라. 물 높이만 보면 안 돼.",
          lv === 1 ? "물이 어디까지 차 있는지 손가락으로 짚어 봐." : "넓은 그릇은 물이 낮아도 많이 들어 있을 수 있어. 물이 차지한 자리 전체를 봐.",
          `물이 차지한 자리가 더 ${askMore ? "큰" : "작은"} 그릇을 골라.`,
        ],
        reveal: lv === 1 ? `두 그릇의 크기가 같으니까 물이 더 높은 ${moreName} 그릇에 더 많아.` : `${moreName} 그릇은 넓어서 물이 차지한 자리가 더 커. 그래서 ${moreName} 그릇에 물이 더 많아.`,
      };
    },
    story: (r, lv): Draft => {
      const more: Jar = lv === 1 ? { width: 2, level: 4 } : lv === 2 ? { width: 3, level: 3 } : { width: 3, level: 4 };
      const less: Jar = lv === 1 ? { width: 2, level: 2 } : lv === 2 ? { width: 1, level: 3 } : { width: 1, level: 5 };
      const moreFirst = r() < 0.5;
      const owner = { 가: "자룡이", 나: "친구" } as const;
      const moreName = moreFirst ? "가" : "나";
      const lessName = moreFirst ? "나" : "가";
      return {
        format: "story",
        say: "자룡이와 친구가 컵에 주스를 따랐어. 가 컵은 자룡이 것, 나 컵은 친구 것이야. 누구 주스가 더 많을까?",
        text: "가: 자룡이, 나: 친구 컵. 누구 주스가 더 많을까?",
        scene: { kind: "cups", a: moreFirst ? more : less, b: moreFirst ? less : more },
        choices: ["자룡이", "친구"],
        answer: owner[moreName],
        traps: lv === 3 ? { [owner[lessName]]: "1-4-4:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 두 컵을 다시 볼까?",
          "컵의 굵기가 같은지 먼저 봐.",
          "굵기가 다르면 높이만 보면 안 돼. 주스가 차지한 자리 전체를 봐.",
          "주스가 차지한 자리가 더 큰 컵의 주인을 골라.",
        ],
        reveal: `${moreName} 컵의 주스가 차지한 자리가 더 커. 그래서 ${owner[moreName]}의 주스가 더 많아.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "cups", a: { width: 1, level: 5 }, b: { width: 3, level: 4 } },
          say: "굵기가 다른 두 그릇에 든 물의 양을 비교하려면 어떻게 할까?",
          text: "굵기가 다른 그릇, 물의 양을 비교하려면?",
          good: "똑같은 그릇에 옮겨 부어 봐요",
          bad: "물 높이만 봐요",
          trap: "1-4-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 가는 그릇은 물이 조금만 있어도 높이 차.",
            "그릇의 굵기가 다르면 높이만으로는 알 수 없어.",
            "두 물을 똑같은 그릇에 옮기면 어떻게 될까?",
            "같은 그릇으로 맞추는 방법을 골라.",
          ],
          reveal: "그릇 굵기가 다르면 높이만으로 알 수 없어. 똑같은 그릇에 옮겨 부어 보면 알 수 있어.",
        }),
      (r) => {
        const tallFirst = r() < 0.5;
        const tall: Jar = { width: 1, level: 5 };
        const wide: Jar = { width: 3, level: 4 };
        const tname = tallFirst ? "가" : "나";
        const wname = tallFirst ? "나" : "가";
        return mistake(r, {
          scene: { kind: "cups", a: tallFirst ? tall : wide, b: tallFirst ? wide : tall },
          intro: "자룡이가 두 그릇을 보고 말했어.",
          right: `"${wname} 그릇은 넓어서 물이 더 많아."`,
          wrong: `"${tname} 그릇이 물이 더 높으니까 더 많아."`,
          check: "그릇의 굵기도 함께 보고, 물이 차지한 자리 전체를 비교해 봐.",
          revealRight: `${wname} 그릇은 물이 조금 낮아도 훨씬 넓어. 물이 더 많아. 자룡이 말이 맞아.`,
          revealWrong: `${tname} 그릇은 가늘어서 높이만 높아. 넓은 ${wname} 그릇에 물이 더 많아.`,
        });
      },
    ],
  },

  // ── 1-5-1 10을 안다 (오개념 a 10을 '1과 0' 두 수로 봄) ──
  "1-5-1": {
    calc: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 5, 9), int(r, 1, 9), int(r, 1, 9));
      return {
        format: lv === 1 ? "choose" : "number",
        say: lv === 3 ? `10은 ${josa(n, "과", "와")} 몇으로 가를 수 있을까?` : `${josa(n, "과", "와")} 몇을 모으면 10이 될까?`,
        text: lv === 3 ? `10은 ${josa(n, "과", "와")} □` : `${josa(n, "과", "와")} □를 모으면 10`,
        scene: lv === 3 ? { kind: "number_sentence", text: `10 → ${n}, □` } : { kind: "ten_frame", filled: n },
        choices: lv === 1 ? numChoices(r, 10 - n, [11 - n, 9 - n], 1, 9) : null,
        answer: String(10 - n),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 10칸 상자를 떠올려 봐.",
          lv === 3 ? `10칸 상자에 ${n}칸이 차 있다고 생각해 봐.` : `10칸 상자에 ${n}칸이 차 있어. 빈칸이 몇 개인지 봐.`,
          "빈칸을 하나씩 손가락으로 짚으며 세어 봐.",
          "빈칸의 수가 답이야.",
        ],
        reveal: `10칸 중 ${n}칸이 차 있으면 빈칸은 ${10 - n}칸. ${josa(n, "과", "와")} ${josa(10 - n, "을", "를")} 모으면 10이야.`,
      };
    },
    story: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 6, 9), int(r, 2, 8), int(r, 1, 9));
      return {
        format: "story",
        say: `달걀판에는 달걀이 10개 들어가. 지금 ${n}개가 들어 있어. 몇 개를 더 넣어야 달걀판이 꽉 찰까?`,
        text: `달걀판 10칸, 지금 ${n}개. 몇 개 더?`,
        scene: lv === 3 ? null : { kind: "ten_frame", filled: n },
        choices: lv === 1 ? numChoices(r, 10 - n, [11 - n, 9 - n], 1, 9) : null,
        answer: String(10 - n),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 달걀판은 10칸이야.",
          "꽉 차려면 빈칸을 모두 채워야 해.",
          `${n}에서 10까지 이어 세어 봐.`,
          "이어 센 횟수가 답이야.",
        ],
        reveal: `${n}에서 10까지 이어 세면 ${10 - n}번. 달걀 ${10 - n}개를 더 넣으면 꽉 차.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 3, 7);
        return strategy(r, {
          scene: { kind: "ten_frame", filled: n },
          say: "10이 되는 짝을 빨리 찾으려면 어떻게 하면 좋을까?",
          text: "10이 되는 짝, 빨리 찾으려면?",
          good: "10칸 상자에서 빈칸을 세요",
          bad: "1과 0을 더해요",
          trap: "1-5-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 1과 0을 더하면 10이 될까?",
            "10은 9보다 하나 큰 수야. 1과 0 두 수가 아니야.",
            "10칸 상자에 차 있는 칸과 빈칸을 모으면 언제나 10이야.",
            "10칸 상자를 쓰는 방법을 골라.",
          ],
          reveal: `10칸 상자에서 찬 칸 ${n}개와 빈칸 ${10 - n}개를 모으면 10이야. 빈칸을 세면 짝을 빨리 찾아.`,
        });
      },
      (r) => {
        const k = int(r, 2, 8);
        return mistake(r, {
          scene: { kind: "ten_frame", filled: 10 },
          intro: "자룡이가 10에 대해 말했어.",
          right: `"10은 ${josa(k, "과", "와")} ${josa(10 - k, "을", "를")} 모은 수야."`,
          wrong: `"10은 1과 0을 모은 수야."`,
          check: "두 수를 모으면 정말 10이 되는지 세어 봐.",
          revealRight: `${k} 다음부터 ${10 - k}번 세면 10. 자룡이 말이 맞아.`,
          revealWrong: "1과 0을 모으면 1이야. 10은 9보다 하나 큰 수이고, 10칸 상자를 꽉 채운 수야.",
        });
      },
    ],
  },

  // ── 1-5-2 십몇 (오개념 a 열셋을 '103'으로 씀, b 십삼·열셋 읽기 혼동) ──
  "1-5-2": {
    calc: (r, lv): Draft => {
      const o = int(r, 1, 9);
      const n = 10 + o;
      if (lv === 3) {
        const native = r() < 0.5;
        const word = native ? TEEN_NATIVE[o] : TEEN_SINO[o];
        return {
          format: "number",
          say: `${quoted(word, "을", "를")} 숫자로 눌러 볼까?`,
          text: `${quoted(word, "을", "를")} 숫자로`,
          scene: null,
          choices: null,
          answer: String(n),
          traps: { [`10${o}`]: "1-5-2:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 들어 볼까?",
            `${native ? "'열'" : "'십'"}은 10개 한 묶음이야. 뒤에 붙은 말은 낱개야.`,
            "10개 한 묶음과 낱개 몇 개인지 나눠서 생각해 봐.",
            "묶음은 앞자리에 1, 낱개는 뒷자리에 써. 두 자리로 써.",
          ],
          reveal: `${josa(word, "은", "는")} 10개 한 묶음과 낱개 ${o}개야. 그래서 ${n}. 10과 ${josa(o, "을", "를")} 붙여 쓰면 안 돼.`,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: "10개씩 한 묶음과 낱개가 있어. 모두 몇 개일까?",
        text: "10개 한 묶음과 낱개, 모두 몇 개?",
        scene: { kind: "bundles", tens: 1, ones: o },
        choices: lv === 1 ? numChoices(r, n, [n + 1, n - 1], 11, 20) : null,
        answer: String(n),
        traps: { [`10${o}`]: "1-5-2:a", [String(1 + o)]: "1-5-3:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 그림을 다시 볼까? 묶음 하나에는 10개가 들어 있어.",
          "10에서 시작해서 낱개를 하나씩 이어 세어 봐.",
          "열, 그다음 열하나, 열둘… 하고 낱개만큼 세어 봐.",
          "마지막에 말한 수를 숫자로 써.",
        ],
        reveal: `10개 한 묶음과 낱개 ${o}개면 ${n}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const o = int(r, lv === 1 ? 1 : 3, 9);
      const n = 10 + o;
      return {
        format: "story",
        say: `연필이 10자루씩 한 상자에 들어 있어. 한 상자와 낱개 연필 ${o}자루가 있으면, 연필은 모두 몇 자루일까?`,
        text: `연필 10자루 한 상자와 낱개 ${o}자루. 모두 몇 자루?`,
        scene: lv === 3 ? null : { kind: "bundles", tens: 1, ones: o },
        choices: lv === 1 ? numChoices(r, n, [n + 1, n - 1], 11, 20) : null,
        answer: String(n),
        traps: { [`10${o}`]: "1-5-2:a", [String(1 + o)]: "1-5-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 한 상자에는 10자루야.",
          "10에서 시작해서 낱개 연필을 이어 세어 봐.",
          "열, 열하나, 열둘… 하고 낱개만큼 세어 봐.",
          "마지막에 말한 수를 숫자로 써.",
        ],
        reveal: `10자루와 ${o}자루를 모으면 ${n}자루야.`,
      };
    },
    think: [
      (r) => {
        const o = int(r, 2, 9);
        const n = 10 + o;
        return strategy(r, {
          scene: { kind: "bundles", tens: 1, ones: o },
          say: `${josa(n, "을", "를")} 설명하는 말로 알맞은 것은 무엇일까?`,
          text: `${josa(n, "을", "를")} 설명하면?`,
          good: `10개 한 묶음과 낱개 ${o}개예요`,
          bad: `1개와 ${o}개예요`,
          trap: "1-5-3:a",
          hints: [
            `괜찮아, 다시 생각해 보자. ${n}에서 앞의 1은 몇 개를 뜻할까?`,
            "두 자리 수의 앞자리는 10개씩 묶음의 수야.",
            "그림에서 묶음 하나에 몇 개가 들어 있는지 봐.",
            "묶음과 낱개로 말하는 것을 골라.",
          ],
          reveal: `${n}의 1은 10개 한 묶음, ${josa(o, "은", "는")} 낱개 ${o}개야.`,
        });
      },
      (r) => {
        const o = int(r, 1, 9);
        return mistake(r, {
          scene: null,
          intro: `자룡이가 ${quoted(TEEN_NATIVE[o], "을", "를")} 숫자로 썼어.`,
          right: `"${10 + o}."`,
          wrong: `"10${o}."`,
          check: "10개 한 묶음과 낱개를 두 자리 수로 쓰는지 봐.",
          revealRight: `${josa(TEEN_NATIVE[o], "은", "는")} 10개 한 묶음과 낱개 ${o}개라서 ${10 + o}. 자룡이 말이 맞아.`,
          revealWrong: `10과 ${josa(o, "을", "를")} 붙여 쓰면 세 자리 수가 돼. ${josa(TEEN_NATIVE[o], "은", "는")} ${josa(10 + o, "이라고", "라고")} 써.`,
        });
      },
    ],
  },

  // ── 1-5-3 10개씩 묶어 센다 (오개념 a 낱개 13개를 묶음 1개와 낱개 3개로 못 바꿈) ──
  "1-5-3": {
    calc: (r, lv): Draft => {
      const { n, t, o } = lv === 1 ? { n: 10 + int(r, 1, 5), t: 1, o: 0 } : twoDigit(r, lv === 2 ? 21 : 31, lv === 2 ? 39 : 49);
      const tens = lv === 1 ? 1 : t;
      const ones = lv === 1 ? n - 10 : o;
      const right = `${tens}묶음과 낱개 ${ones}개`;
      const flipped = `${ones}묶음과 낱개 ${tens}개`;
      const none = `0묶음과 낱개 ${n}개`;
      return {
        format: "choose",
        say: `낱개 ${n}개를 10개씩 묶으면 몇 묶음과 낱개 몇 개가 될까?`,
        text: `낱개 ${n}개를 10개씩 묶으면?`,
        scene: null,
        choices: shuffled(r, ones === tens ? [right, none, `${tens}묶음과 낱개 ${ones + 1}개`] : [right, flipped, none]),
        answer: right,
        traps: { [none]: "1-5-3:a", ...(ones !== tens ? { [flipped]: "1-5-4:b" } : {}) },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 생각해 볼까? 10개가 모이면 한 묶음이야.",
          "두 자리 수의 앞자리는 묶음 수, 뒷자리는 낱개 수야.",
          `${n}에서 앞자리와 뒷자리를 따로 읽어 봐.`,
          "앞자리만큼 묶음, 뒷자리만큼 낱개인 것을 골라.",
        ],
        reveal: `${josa(n, "은", "는")} 10개씩 ${tens}묶음과 낱개 ${ones}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const { n, t, o } = twoDigit(r, lv === 1 ? 11 : 21, lv === 3 ? 49 : lv === 1 ? 19 : 39);
      const askBags = lv === 3 && r() < 0.5;
      return {
        format: "story",
        say: `구슬 ${n}개를 한 봉지에 10개씩 담으려고 해. ${askBags ? "10개씩 담은 봉지는 몇 봉지가 될까?" : "봉지에 담고 남는 구슬은 몇 개일까?"}`,
        text: `구슬 ${n}개, 10개씩 봉지에. ${askBags ? "몇 봉지?" : "남는 구슬은?"}`,
        scene: null,
        choices: lv === 1 ? numChoices(r, askBags ? t : o, askBags ? [o] : [t, o + 1], 0, 9) : null,
        answer: String(askBags ? t : o),
        traps: askBags ? (o !== t ? { [String(o)]: "1-5-4:b" } : {}) : o !== t ? { [String(t)]: "1-5-4:b" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 10개가 모이면 한 봉지야.",
          "두 자리 수의 앞자리는 10개씩 묶음 수, 뒷자리는 낱개 수야.",
          `${n}에서 앞자리와 뒷자리를 따로 읽어 봐.`,
          askBags ? "봉지 수는 앞자리야." : "남는 구슬은 뒷자리야.",
        ],
        reveal: `${josa(n, "은", "는")} 10개씩 ${t}묶음과 낱개 ${o}개야. 그래서 ${t}봉지에 담고 ${o}개가 남아.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "bundles", tens: int(r, 2, 4), ones: int(r, 1, 9) },
          say: "많은 물건을 셀 때 10개씩 묶어 세면 왜 좋을까?",
          text: "10개씩 묶어 세면 왜 좋을까?",
          good: "빠르고 틀리지 않게 셀 수 있어요",
          bad: "묶으면 개수가 늘어나요",
          trap: null,
          hints: [
            "괜찮아, 다시 생각해 보자. 묶어도 물건 개수가 바뀔까?",
            "묶으면 개수는 그대로야. 세는 방법만 달라져.",
            "하나씩 서른 번 세는 것과 열씩 세 번 세는 것을 떠올려 봐.",
            "세기가 쉬워지는 까닭을 골라.",
          ],
          reveal: "10개씩 묶으면 개수는 그대로지만, 묶음만 세면 되니까 빠르고 틀리지 않아.",
        }),
      (r) => {
        const { n, t, o } = twoDigit(r);
        return mistake(r, {
          scene: { kind: "bundles", tens: t, ones: o },
          intro: "자룡이가 그림의 구슬을 셌어.",
          right: `"10개씩 ${t}묶음과 낱개 ${o}개니까 ${n}개야."`,
          wrong: `"묶음 ${t}개와 낱개 ${o}개니까 ${t + o}개야."`,
          check: "묶음 하나가 몇 개인지 생각해 봐.",
          revealRight: `묶음 하나는 10개야. ${t}묶음과 ${o}개는 ${n}개. 자룡이 말이 맞아.`,
          revealWrong: `묶음 하나는 1개가 아니라 10개야. 10개씩 ${t}묶음과 낱개 ${o}개는 ${n}개야.`,
        });
      },
    ],
  },

  // ── 1-5-4 50까지 세고 읽고 쓴다 (오개념 a 23을 '203'으로 씀, b 묶음과 낱개 자리를 뒤바꿈) ──
  "1-5-4": {
    calc: (r, lv): Draft => {
      const { n, t, o } = twoDigit(r);
      if (lv === 3) {
        const askTens = r() < 0.5;
        return {
          format: "number",
          say: `${josa(n, "은", "는")} 10개씩 묶음 몇 개와 낱개 몇 개일까? ${askTens ? "10개씩 묶음의 수" : "낱개의 수"}를 눌러 줘.`,
          text: `${n}: ${askTens ? "10개씩 묶음은" : "낱개는"} 몇 개?`,
          scene: null,
          choices: null,
          answer: String(askTens ? t : o),
          traps: t !== o ? { [String(askTens ? o : t)]: "1-5-4:b" } : {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 볼까? 두 자리 수는 앞자리와 뒷자리로 나뉘어.",
            "앞자리는 10개씩 묶음의 수, 뒷자리는 낱개의 수야.",
            `${n}에서 ${askTens ? "앞자리" : "뒷자리"}를 손가락으로 가리켜 봐.`,
            `가리킨 숫자가 ${askTens ? "묶음" : "낱개"}의 수야.`,
          ],
          reveal: `${josa(n, "은", "는")} 10개씩 ${t}묶음과 낱개 ${o}개야.`,
        };
      }
      const traps: Record<string, string> = { [`${t}0${o}`]: "1-5-4:a" };
      if (t !== o) traps[`${o}${t}`] = "1-5-4:b";
      return {
        format: lv === 1 ? "choose" : "number",
        say: "10개씩 묶음과 낱개가 있어. 모두 몇 개일까?",
        text: "10개씩 묶음과 낱개, 모두 몇 개?",
        scene: { kind: "bundles", tens: t, ones: o },
        choices: lv === 1 ? numChoices(r, n, [n + 10, n - 10, n + 1], 11, 50) : null,
        answer: String(n),
        traps,
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 그림을 다시 볼까? 묶음 하나에는 10개가 들어 있어.",
          "묶음을 10, 20, 30… 하고 먼저 세고, 낱개를 이어 세어 봐.",
          "묶음 수를 앞자리에, 낱개 수를 뒷자리에 써.",
          "두 자리 수로 써. 가운데에 0을 넣지 않아.",
        ],
        reveal: `10개씩 ${t}묶음은 ${t * 10}, 낱개 ${o}개를 더 세면 ${n}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const { n, t, o } = twoDigit(r, lv === 1 ? 21 : 21, lv === 1 ? 29 : 49);
      const traps: Record<string, string> = { [`${t}0${o}`]: "1-5-4:a" };
      if (t !== o) traps[`${o}${t}`] = "1-5-4:b";
      return {
        format: "story",
        say: `빵집에서 빵을 10개씩 ${t}상자에 담고, 낱개 빵 ${o}개가 남았어. 빵은 모두 몇 개일까?`,
        text: `빵 10개씩 ${t}상자와 낱개 ${o}개. 모두 몇 개?`,
        scene: lv === 3 ? null : { kind: "bundles", tens: t, ones: o },
        choices: lv === 1 ? numChoices(r, n, [n + 10, n - 10, n + 1], 11, 50) : null,
        answer: String(n),
        traps,
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 한 상자에는 10개야.",
          "상자를 10, 20, 30… 하고 먼저 세고, 낱개를 이어 세어 봐.",
          "상자 수를 앞자리에, 낱개 수를 뒷자리에 써.",
          "두 자리 수로 써.",
        ],
        reveal: `10개씩 ${t}상자는 ${t * 10}개, 낱개 ${o}개를 더하면 ${n}개야.`,
      };
    },
    think: [
      (r) => {
        const { n, t, o } = twoDigit(r);
        const tWord = `10개씩 묶음 ${t}개예요`;
        const oWord = `낱개 ${t}개예요`;
        return strategy(r, {
          scene: { kind: "bundles", tens: t, ones: o },
          say: `${n}에서 앞에 있는 ${josa(t, "은", "는")} 무엇을 뜻할까?`,
          text: `${n}의 앞자리 ${josa(t, "은", "는")}?`,
          good: tWord,
          bad: oWord,
          trap: "1-5-4:b",
          hints: [
            "괜찮아, 다시 생각해 보자. 두 자리 수는 앞자리와 뒷자리가 하는 일이 달라.",
            "앞자리는 10개씩 묶음, 뒷자리는 낱개야.",
            "그림에서 묶음이 몇 개인지 세어 봐.",
            "묶음의 수를 말하는 것을 골라.",
          ],
          reveal: `${n}의 앞자리 ${josa(t, "은", "는")} 10개씩 묶음 ${t}개, 뒷자리 ${josa(o, "은", "는")} 낱개 ${o}개야.`,
        });
      },
      (r) => {
        const { n, t, o } = twoDigit(r);
        return mistake(r, {
          scene: { kind: "bundles", tens: t, ones: o },
          intro: "자룡이가 그림의 수를 숫자로 썼어.",
          right: `"${n}."`,
          wrong: `"${t}0${o}."`,
          check: "묶음 수와 낱개 수를 두 자리로 쓰는지 봐.",
          revealRight: `10개씩 ${t}묶음과 낱개 ${o}개는 ${n}. 자룡이 말이 맞아.`,
          revealWrong: `${josa(t * 10, "과", "와")} ${josa(o, "을", "를")} 붙여 쓰면 세 자리 수가 돼. 두 자리로 ${josa(n, "이라고", "라고")} 써.`,
        });
      },
    ],
  },

  // ── 1-5-5 50까지 수의 순서 (오개념 a 29 다음을 '210'이라고 함) ──
  "1-5-5": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const t = int(r, 2, 5);
        const n = t * 10;
        return {
          format: "number",
          say: `${n} 바로 앞의 수는 무엇일까?`,
          text: `□, ${n}`,
          scene: { kind: "number_sentence", text: `□, ${n}` },
          choices: null,
          answer: String(n - 1),
          traps: { [`${t}${-1}`]: "1-5-5:a", [`${t}9`]: "1-5-5:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 바로 앞의 수는 1 작은 수야.",
            "몇십에서 하나 작아지면 10개씩 묶음 하나를 풀어야 해.",
            `묶음이 하나 줄고, 낱개는 가장 큰 한 자리 수가 돼.`,
            "묶음 수와 낱개 수를 차례로 써.",
          ],
          reveal: `${n}에서 1 작은 수는 묶음 하나를 풀어서 ${josa(n - 1, "이야", "야")}.`,
        };
      }
      const n = lv === 1 ? twoDigit(r, 11, 48).n : int(r, 1, 4) * 10 + 9;
      const t = Math.floor(n / 10);
      const traps: Record<string, string> = n % 10 === 9 ? { [`${t}10`]: "1-5-5:a" } : {};
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${n} 바로 다음 수는 무엇일까?`,
        text: `${n}, □`,
        scene: { kind: "number_sentence", text: `${n}, □` },
        choices: lv === 1 ? numChoices(r, n + 1, [n - 1, n + 2], 10, 50) : null,
        answer: String(n + 1),
        traps,
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 생각해 볼까? 바로 다음 수는 1 큰 수야.",
          "낱개가 하나 늘어나. 낱개가 10이 되면 묶음이 하나 늘어나.",
          "낱개 자리가 9였다면, 다음은 묶음이 하나 늘고 낱개는 0이 돼.",
          "묶음 수와 낱개 수를 두 자리로 써.",
        ],
        reveal: `${n}보다 1 큰 수는 ${josa(n + 1, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const n = lv === 1 ? twoDigit(r, 11, 48).n : int(r, 1, 4) * 10 + 9;
      const t = Math.floor(n / 10);
      return {
        format: "story",
        say: `은행에서 번호표를 뽑았어. 앞 사람은 ${n}번이었어. 자룡이 번호표는 그다음 번호야. 자룡이는 몇 번일까?`,
        text: `앞 사람 ${n}번, 자룡이는 그다음. 몇 번?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, n + 1, [n - 1, n + 2], 10, 50) : null,
        answer: String(n + 1),
        traps: n % 10 === 9 ? { [`${t}10`]: "1-5-5:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 그다음 번호는 1 큰 수야.",
          "낱개가 하나 늘어나. 낱개가 10이 되면 묶음이 하나 늘어나.",
          "낱개 자리가 9였다면, 다음은 묶음이 하나 늘고 낱개는 0이 돼.",
          "두 자리 수로 써.",
        ],
        reveal: `${n} 다음 수는 ${n + 1}. 자룡이는 ${n + 1}번이야.`,
      };
    },
    think: [
      (r) => {
        const t = int(r, 1, 4);
        const n = t * 10 + 9;
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${n}, □` },
          say: `${n} 다음 수를 찾는 방법으로 알맞은 것은 무엇일까?`,
          text: `${n} 다음 수, 어떻게 찾을까?`,
          good: "낱개가 10이 되면 묶음이 하나 늘어요",
          bad: "9 다음 10을 그대로 붙여 써요",
          trap: "1-5-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 10을 그대로 붙이면 세 자리 수가 돼.",
            "낱개 10개는 10개씩 묶음 하나와 같아.",
            "낱개가 10이 되면 묶어서 묶음 자리로 보내.",
            "묶음이 늘어나는 방법을 골라.",
          ],
          reveal: `${n}에서 낱개가 하나 늘면 10개가 되어 한 묶음이 돼. 그래서 다음 수는 ${n + 1}.`,
        });
      },
      (r) => {
        const t = int(r, 1, 4);
        const n = t * 10 + 9;
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${n}, □` },
          intro: `자룡이가 ${n} 다음 수를 말했어.`,
          right: `"${josa(n + 1, "이야", "야")}."`,
          wrong: `"${t}10이야."`,
          check: "낱개가 10이 되면 어떻게 되는지 생각해 봐.",
          revealRight: `낱개가 10이 되면 묶음이 하나 늘어. ${n} 다음은 ${n + 1}. 자룡이 말이 맞아.`,
          revealWrong: `낱개 10개는 묶음 하나가 돼. ${n} 다음은 ${josa(n + 1, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 1-5-6 50까지 수의 크기 비교 (오개념 a 낱개가 큰 쪽이 크다고 판단 (19 > 21)) ──
  "1-5-6": {
    calc: (r, lv): Draft => {
      let a: number;
      let b: number;
      if (lv === 1) {
        a = int(r, 11, 25);
        b = a + int(r, 11, 20);
      } else if (lv === 2) {
        const t = int(r, 1, 4);
        const [x, y] = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2);
        a = t * 10 + Math.min(x, y);
        b = t * 10 + Math.max(x, y);
      } else {
        // 묶음이 작은 쪽의 낱개가 더 크다 (예: 19와 21)
        const t = int(r, 1, 3);
        a = t * 10 + int(r, 6, 9);
        b = (t + 1) * 10 + int(r, 1, 4);
      }
      const askBig = lv === 1 || r() < 0.5;
      const [p, q] = shuffled(r, [a, b]);
      return {
        format: "choose",
        say: `${josa(p, "과", "와")} ${q} 중에서 더 ${askBig ? "큰" : "작은"} 수는 무엇일까?`,
        text: `${p}, ${q} 중 더 ${askBig ? "큰" : "작은"} 수는?`,
        scene: null,
        choices: [String(p), String(q)],
        answer: String(askBig ? b : a),
        traps: lv === 3 ? { [String(askBig ? a : b)]: "1-5-6:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 두 수를 다시 볼까?",
          "10개씩 묶음 수(앞자리)를 먼저 비교해.",
          "앞자리가 같으면 그때 낱개(뒷자리)를 비교해.",
          `묶음이 더 ${askBig ? "많은" : "적은"} 수를 골라. 묶음이 같으면 낱개를 봐.`,
        ],
        reveal:
          Math.floor(a / 10) !== Math.floor(b / 10)
            ? `${josa(b, "은", "는")} 10개씩 묶음이 ${Math.floor(b / 10)}개, ${josa(a, "은", "는")} ${Math.floor(a / 10)}개야. 묶음이 많은 ${josa(b, "이", "가")} 더 커.`
            : `묶음 수가 같으니 낱개를 비교해. ${josa(b, "이", "가")} ${a}보다 커.`,
      };
    },
    story: (r, lv): Draft => {
      const t = int(r, 1, 3);
      const [a, b] = lv === 3 ? [t * 10 + int(r, 6, 9), (t + 1) * 10 + int(r, 1, 4)] : lv === 2 ? [t * 10 + int(r, 1, 4), t * 10 + int(r, 5, 9)] : [t * 10 + int(r, 1, 9), (t + 2) * 10 + int(r, 0, 9 - (t === 3 ? 9 : 0))];
      const jFirst = r() < 0.5;
      const jr = jFirst ? b : a;
      const fr = jFirst ? a : b;
      const winner = jFirst ? "자룡이" : "친구";
      const loser = jFirst ? "친구" : "자룡이";
      return {
        format: "story",
        say: `줄넘기를 자룡이는 ${jr}번, 친구는 ${fr}번 했어. 누가 더 많이 했을까?`,
        text: `자룡이 ${jr}번, 친구 ${fr}번. 누가 더 많이?`,
        scene: null,
        choices: ["자룡이", "친구"],
        answer: winner,
        traps: lv === 3 ? { [loser]: "1-5-6:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "10개씩 묶음 수(앞자리)를 먼저 비교해.",
          "앞자리가 같으면 그때 뒷자리를 비교해.",
          "더 큰 수를 말한 사람을 골라.",
        ],
        reveal: `${josa(b, "이", "가")} ${a}보다 커. 그래서 ${josa(winner, "이", "가")} 더 많이 했어.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "두 자리 수의 크기를 비교할 때 무엇을 먼저 봐야 할까?",
          text: "두 자리 수 비교, 무엇을 먼저 볼까?",
          good: "10개씩 묶음 수를 먼저 봐요",
          bad: "낱개 수를 먼저 봐요",
          trap: "1-5-6:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 19와 21 중 어느 쪽이 더 많을까?",
            "묶음 하나는 10개라서 낱개 9개보다 많아.",
            "묶음이 더 많으면 낱개와 상관없이 더 커.",
            "묶음을 먼저 보는 방법을 골라.",
          ],
          reveal: "묶음 하나가 10개라서, 묶음 수가 많은 쪽이 더 커. 묶음 수가 같을 때만 낱개를 비교해.",
        }),
      (r) => {
        const t = int(r, 1, 3);
        const a = t * 10 + int(r, 6, 9);
        const b = (t + 1) * 10 + int(r, 1, 4);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a}  ${b}` },
          intro: `자룡이가 ${josa(a, "과", "와")} ${josa(b, "을", "를")} 비교했어.`,
          right: `"${josa(b, "이", "가")} 묶음이 더 많으니까 더 커."`,
          wrong: `"${josa(a % 10, "이", "가")} ${b % 10}보다 크니까 ${josa(a, "이", "가")} 더 커."`,
          check: "10개씩 묶음 수를 먼저 비교해 봐.",
          revealRight: `${josa(b, "은", "는")} 묶음이 ${t + 1}개, ${josa(a, "은", "는")} ${t}개야. ${josa(b, "이", "가")} 더 커. 자룡이 말이 맞아.`,
          revealWrong: `묶음을 먼저 봐야 해. ${josa(b, "은", "는")} 묶음이 ${t + 1}개라서 ${a}보다 커.`,
        });
      },
    ],
  },
};
