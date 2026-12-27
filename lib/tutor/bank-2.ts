/**
 * 수업 퀴즈 문제 틀: 2단계(1학년 2학기) 1~6단원 (9-5).
 * 규칙은 items.ts 머리말과 같다: 난이도 1 = 작은 수·보기 고르기, 2 = 숫자 누르기·넓은 범위, 3 = 헷갈리기 쉬운 모양.
 * 힌트 L1~L4는 정답을 말하지 않는다. 오개념 함정 id는 curriculum.ts의 오개념 순서(a, b …)를 따른다.
 * 짝수·홀수는 20까지만 쓴다 (커리큘럼 §11 설계 한계).
 */

import { josa, type Rand, type Scene, type ShapeKind } from "./diagnosis";
import { FAST_CHOOSE, FAST_MANIPULATE, FAST_STORY, FOOD, THINGS, byLevel, int, mistake, numChoices, pick, quoted, shuffled, strategy, type Bank, type Draft, type Hints } from "./item-kit";

const MINUS = "−";

// ───────────────────────── 2-1 100까지의 수 ─────────────────────────

/** 몇십 읽기: 고유어 (스물…아흔), 한자어 (이십…구십) */
const TENS_NATIVE = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];
const TENS_SINO = ["", "십", "이십", "삼십", "사십", "오십", "육십", "칠십", "팔십", "구십"];

/** lo~hi 중 낱개가 1~9인 두 자리 수 */
function twoDigit(r: Rand, lo: number, hi: number): { n: number; t: number; o: number } {
  let n = int(r, lo, hi);
  while (n % 10 === 0) n = int(r, lo, hi);
  return { n, t: Math.floor(n / 10), o: n % 10 };
}

const placeHints = (what: string): [string, string, string, string] => [
  `괜찮아, ${what} 다시 볼까? 묶음 하나에는 10개가 들어 있어.`,
  "10개씩 묶음을 10, 20, 30… 하고 먼저 세고, 낱개를 이어 세어 봐.",
  "묶음 수를 앞자리에, 낱개 수를 뒷자리에 써.",
  "두 자리 수로 써. 가운데에 0을 넣지 않아.",
];

// ───────────────────────── 2-2 세 수, 10 만들기 ─────────────────────────

/** 10이 되는 두 수 */
function tenPair(r: Rand): [number, number] {
  const a = int(r, 1, 9);
  return [a, 10 - a];
}

export const BANK_2_A: Record<string, Bank> = {
  // ── 2-1-1 몇십(60~90) (오개념 a 일흔을 70과 연결하지 못함) ──
  "2-1-1": {
    calc: (r, lv): Draft => {
      const t = byLevel(lv, int(r, 2, 5), int(r, 6, 9), int(r, 6, 9));
      if (lv === 3) {
        const native = r() < 0.6;
        const word = native ? TENS_NATIVE[t] : TENS_SINO[t];
        return {
          format: "number",
          say: `${quoted(word, "을", "를")} 숫자로 눌러 볼까?`,
          text: `${quoted(word, "을", "를")} 숫자로`,
          scene: null,
          choices: null,
          answer: String(t * 10),
          traps: { [String(t)]: "2-1-1:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 들어 볼까? 이 말은 10개씩 묶음 몇 개를 뜻해.",
            "스물은 묶음 2개, 서른은 묶음 3개… 이렇게 하나씩 늘어나.",
            "스물, 서른, 마흔, 쉰… 하고 차례로 말하면서 손가락을 펴 봐.",
            "묶음 수를 앞자리에 쓰고, 낱개가 없으니 뒷자리는 0이야.",
          ],
          reveal: `${josa(word, "은", "는")} 10개씩 묶음 ${t}개라서 ${josa(t * 10, "이야", "야")}.`,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: "10개씩 묶음이 몇 개 있어. 모두 몇 개일까?",
        text: "10개씩 묶음, 모두 몇 개?",
        scene: { kind: "bundles", tens: t, ones: 0 },
        choices: lv === 1 ? shuffled(r, [String(t * 10), String((t + 1) * 10), String((t - 1) * 10)]) : null,
        answer: String(t * 10),
        traps: { [String(t)]: "2-1-1:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 그림을 다시 볼까? 묶음 하나에는 10개가 들어 있어.",
          "묶음을 하나씩 짚을 때마다 10씩 커지게 세어 봐.",
          "묶음마다 10씩 커져. 마지막 묶음까지 세어 봐.",
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `10개씩 묶음 ${t}개는 ${josa(t * 10, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const t = byLevel(lv, int(r, 2, 5), int(r, 6, 9), int(r, 6, 9));
      return {
        format: "story",
        say: `가게에 달걀이 한 판에 10개씩 ${t}판 있어. 달걀은 모두 몇 개일까?`,
        text: `달걀 10개씩 ${t}판. 모두 몇 개?`,
        scene: lv === 3 ? null : { kind: "bundles", tens: t, ones: 0 },
        choices: lv === 1 ? shuffled(r, [String(t * 10), String((t + 1) * 10), String((t - 1) * 10)]) : null,
        answer: String(t * 10),
        traps: { [String(t)]: "2-1-1:a", [String(t + 10)]: "2-1-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 한 판에 10개야.",
          "판을 하나씩 짚을 때마다 10씩 커지게 세어 봐.",
          "판마다 10씩 커져. 마지막 판까지 세어 봐.",
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `10개씩 ${t}판이면 ${t * 10}개야.`,
      };
    },
    think: [
      (r) => {
        const t = int(r, 6, 9);
        return strategy(r, {
          scene: { kind: "bundles", tens: t, ones: 0 },
          say: `${josa(t * 10, "을", "를")} 설명하는 말로 알맞은 것은 무엇일까?`,
          text: `${josa(t * 10, "을", "를")} 설명하면?`,
          good: `10개씩 묶음 ${t}개예요`,
          bad: `낱개 ${t}개예요`,
          trap: "2-1-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 그림에서 묶음 하나는 몇 개일까?",
            "몇십은 10개씩 묶음 몇 개인지로 말할 수 있어.",
            "앞자리는 묶음 수, 뒷자리 0은 낱개가 없다는 뜻이야.",
            "묶음으로 말하는 것을 골라.",
          ],
          reveal: `${josa(t * 10, "은", "는")} 10개씩 묶음 ${t}개, 낱개는 없어.`,
        });
      },
      (r) => {
        const t = int(r, 6, 9);
        return mistake(r, {
          scene: { kind: "bundles", tens: t, ones: 0 },
          intro: "자룡이가 그림을 보고 말했어.",
          right: `"10개씩 묶음 ${t}개니까 ${TENS_NATIVE[t]}, ${josa(t * 10, "이야", "야")}."`,
          wrong: `"묶음이 ${t}개니까 ${josa(t, "이야", "야")}."`,
          check: "묶음 하나에 몇 개가 들어 있는지 생각해 봐.",
          revealRight: `10개씩 ${t}묶음은 ${t * 10}. 자룡이 말이 맞아.`,
          revealWrong: `묶음 하나는 10개야. 그래서 ${t}묶음은 ${josa(t * 10, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-1-2 99까지 세고 읽고 쓴다 (오개념 a 묶음과 낱개 자리를 뒤바꿈, b 63을 '603'으로 씀) ──
  "2-1-2": {
    calc: (r, lv): Draft => {
      const { n, t, o } = twoDigit(r, lv === 1 ? 51 : 51, 99);
      if (lv === 3) {
        const askTens = r() < 0.5;
        return {
          format: "number",
          say: `${josa(n, "은", "는")} 10개씩 묶음 몇 개와 낱개 몇 개일까? ${askTens ? "묶음의 수" : "낱개의 수"}를 눌러 줘.`,
          text: `${n}: ${askTens ? "10개씩 묶음은" : "낱개는"} 몇 개?`,
          scene: null,
          choices: null,
          answer: String(askTens ? t : o),
          traps: t !== o ? { [String(askTens ? o : t)]: "2-1-2:a" } : {},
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
      const traps: Record<string, string> = { [`${t}0${o}`]: "2-1-2:b" };
      if (t !== o) traps[`${o}${t}`] = "2-1-2:a";
      return {
        format: lv === 1 ? "choose" : "number",
        say: "10개씩 묶음과 낱개가 있어. 모두 몇 개일까?",
        text: "10개씩 묶음과 낱개, 모두 몇 개?",
        scene: { kind: "bundles", tens: t, ones: o },
        choices: lv === 1 ? numChoices(r, n, t !== o ? [o * 10 + t, n + 10, n - 10] : [n + 10, n - 10], 11, 99) : null,
        answer: String(n),
        traps,
        fastSeconds: FAST_MANIPULATE,
        hints: placeHints("그림을"),
        reveal: `10개씩 ${t}묶음은 ${t * 10}, 낱개 ${o}개를 더 세면 ${josa(n, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const { n, t, o } = twoDigit(r, 51, 99);
      const thing = pick(r, ["귤", "밤", "사탕"]);
      const traps: Record<string, string> = { [`${t}0${o}`]: "2-1-2:b" };
      if (t !== o) traps[`${o}${t}`] = "2-1-2:a";
      return {
        format: "story",
        say: `${josa(thing, "을", "를")} 한 봉지에 10개씩 ${t}봉지 담고, ${o}개가 남았어. ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `${thing} 10개씩 ${t}봉지와 ${o}개. 모두 몇 개?`,
        scene: lv === 3 ? null : { kind: "bundles", tens: t, ones: o },
        choices: lv === 1 ? numChoices(r, n, [n + 10, n - 10, n + 1], 11, 99) : null,
        answer: String(n),
        traps,
        fastSeconds: FAST_STORY,
        hints: placeHints("이야기를"),
        reveal: `10개씩 ${t}봉지는 ${t * 10}개, 남은 ${o}개를 더하면 ${n}개야.`,
      };
    },
    think: [
      (r) => {
        const { n, t, o } = twoDigit(r, 51, 99);
        const good = `10개씩 묶음 ${t}개와 낱개 ${o}개예요`;
        const bad = t !== o ? `10개씩 묶음 ${o}개와 낱개 ${t}개예요` : `낱개 ${n}개뿐이에요`;
        return strategy(r, {
          scene: null,
          say: `${josa(n, "을", "를")} 묶음과 낱개로 바르게 설명한 것은 무엇일까?`,
          text: `${josa(n, "을", "를")} 묶음과 낱개로 설명하면?`,
          good,
          bad,
          trap: t !== o ? "2-1-2:a" : null,
          hints: [
            "괜찮아, 다시 생각해 보자. 앞자리와 뒷자리는 하는 일이 달라.",
            "앞자리는 10개씩 묶음, 뒷자리는 낱개야.",
            `${n}의 앞자리와 뒷자리를 따로 읽어 봐.`,
            "앞자리를 묶음으로 말한 것을 골라.",
          ],
          reveal: `${josa(n, "은", "는")} 앞자리 ${josa(t, "이", "가")} 묶음, 뒷자리 ${josa(o, "이", "가")} 낱개야.`,
        });
      },
      (r) => {
        const { n, t, o } = twoDigit(r, 51, 99);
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

  // ── 2-1-3 99까지 수의 순서 (오개념 a 59 다음을 '510'이라고 함) ──
  "2-1-3": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const t = int(r, 6, 9);
        const n = t * 10;
        return {
          format: "number",
          say: `${n} 바로 앞의 수는 무엇일까?`,
          text: `□, ${n}`,
          scene: { kind: "number_sentence", text: `□, ${n}` },
          choices: null,
          answer: String(n - 1),
          traps: { [`${t}9`]: "2-1-3:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 바로 앞의 수는 1 작은 수야.",
            "몇십에서 하나 작아지면 10개씩 묶음 하나를 풀어야 해.",
            "묶음이 하나 줄고, 낱개는 가장 큰 한 자리 수가 돼.",
            "묶음 수와 낱개 수를 차례로 써.",
          ],
          reveal: `${n}에서 1 작은 수는 묶음 하나를 풀어서 ${josa(n - 1, "이야", "야")}.`,
        };
      }
      const n = lv === 1 ? twoDigit(r, 51, 98).n : int(r, 5, 8) * 10 + 9;
      const t = Math.floor(n / 10);
      const traps: Record<string, string> = n % 10 === 9 ? { [`${t}10`]: "2-1-3:a" } : {};
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${n} 바로 다음 수는 무엇일까?`,
        text: `${n}, □`,
        scene: { kind: "number_sentence", text: `${n}, □` },
        choices: lv === 1 ? numChoices(r, n + 1, [n - 1, n + 2, n + 10], 10, 100) : null,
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
      const n = lv === 1 ? twoDigit(r, 51, 98).n : lv === 2 ? int(r, 5, 8) * 10 + 9 : int(r, 6, 9) * 10 + 1;
      const back = lv === 3;
      const t = Math.floor(n / 10);
      return {
        format: "story",
        say: back
          ? `동화책을 거꾸로 넘기고 있어. 지금 ${n}쪽을 봤어. 바로 앞 쪽은 몇 쪽일까?`
          : `동화책을 읽고 있어. 지금 ${n}쪽을 다 읽었어. 다음 쪽은 몇 쪽일까?`,
        text: back ? `지금 ${n}쪽, 바로 앞 쪽은?` : `지금 ${n}쪽, 다음 쪽은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, n + 1, [n - 1, n + 2], 10, 100) : null,
        answer: String(back ? n - 1 : n + 1),
        traps: !back && n % 10 === 9 ? { [`${t}10`]: "2-1-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          back ? "바로 앞 쪽은 1 작은 수야." : "다음 쪽은 1 큰 수야.",
          back ? "낱개가 하나 줄어. 낱개가 1이면 다음은 0이 돼." : "낱개가 9였다면, 다음은 묶음이 하나 늘고 낱개는 0이 돼.",
          "두 자리 수로 써.",
        ],
        reveal: back ? `${n}보다 1 작은 수는 ${n - 1}. ${n - 1}쪽이야.` : `${n}보다 1 큰 수는 ${n + 1}. ${n + 1}쪽이야.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 5, 8) * 10 + 9;
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${n}, □` },
          say: `${n} 다음 수를 찾는 방법으로 알맞은 것은 무엇일까?`,
          text: `${n} 다음 수, 어떻게 찾을까?`,
          good: "낱개가 10이 되면 묶음이 하나 늘어요",
          bad: "9 다음 10을 그대로 붙여 써요",
          trap: "2-1-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 10을 그대로 붙이면 세 자리 수가 돼.",
            "낱개 10개는 10개씩 묶음 하나와 같아.",
            "낱개가 10이 되면 묶어서 묶음 자리로 보내.",
            "묶음이 늘어나는 방법을 골라.",
          ],
          reveal: `${n}에서 낱개가 하나 늘면 10개가 되어 한 묶음이 돼. 그래서 다음 수는 ${josa(n + 1, "이야", "야")}.`,
        });
      },
      (r) => {
        const start = int(r, 5, 8) * 10 + int(r, 1, 5);
        const right = start + 10;
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${start} → ↓` },
          intro: `수 배열표에서 ${start} 바로 아래 칸의 수를 자룡이가 말했어.`,
          right: `"아래로 한 칸 가면 10 커지니까 ${josa(right, "이야", "야")}."`,
          wrong: `"아래로 한 칸 가면 1 커지니까 ${josa(start + 1, "이야", "야")}."`,
          check: "수 배열표는 한 줄에 10칸이라는 걸 떠올려 봐.",
          revealRight: `수 배열표는 한 줄에 10칸이라서 아래로 가면 10 커져. ${right}. 자룡이 말이 맞아.`,
          revealWrong: `오른쪽으로 가면 1 커지고, 아래로 가면 10 커져. 그래서 ${josa(right, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-1-4 99까지 수의 크기 비교 (오개념 a 낱개가 큰 쪽이 크다고 판단) ──
  "2-1-4": {
    calc: (r, lv): Draft => {
      let a: number;
      let b: number;
      if (lv === 1) {
        a = twoDigit(r, 21, 50).n;
        b = a + int(r, 20, 45);
      } else if (lv === 2) {
        const t = int(r, 5, 9);
        const [x, y] = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2);
        a = t * 10 + Math.min(x, y);
        b = t * 10 + Math.max(x, y);
      } else {
        const t = int(r, 5, 8);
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
        traps: lv === 3 ? { [String(askBig ? a : b)]: "2-1-4:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 두 수를 다시 볼까?",
          "10개씩 묶음 수(앞자리)를 먼저 비교해.",
          "앞자리가 같으면 그때 낱개(뒷자리)를 비교해.",
          `묶음이 더 ${askBig ? "많은" : "적은"} 수를 골라. 묶음이 같으면 낱개를 봐.`,
        ],
        reveal:
          Math.floor(a / 10) !== Math.floor(b / 10)
            ? `${josa(b, "은", "는")} 묶음이 ${Math.floor(b / 10)}개, ${josa(a, "은", "는")} ${Math.floor(a / 10)}개야. 묶음이 많은 ${josa(b, "이", "가")} 더 커.`
            : `묶음 수가 같으니 낱개를 비교해. ${josa(b, "이", "가")} ${a}보다 커.`,
      };
    },
    story: (r, lv): Draft => {
      const t = int(r, 5, 8);
      const [lo, hi] =
        lv === 3 ? [t * 10 + int(r, 6, 9), (t + 1) * 10 + int(r, 1, 4)] : lv === 2 ? [t * 10 + int(r, 1, 4), t * 10 + int(r, 5, 9)] : [twoDigit(r, 21, 49).n, twoDigit(r, 61, 99).n];
      const jWins = r() < 0.5;
      const jr = jWins ? hi : lo;
      const fr = jWins ? lo : hi;
      const askMore = lv === 1 || r() < 0.5;
      const answer = askMore === jWins ? "자룡이" : "친구";
      const other = answer === "자룡이" ? "친구" : "자룡이";
      return {
        format: "story",
        say: `딱지치기에서 자룡이는 ${jr}점, 친구는 ${fr}점을 얻었어. 누가 더 ${askMore ? "많이" : "적게"} 얻었을까?`,
        text: `자룡이 ${jr}점, 친구 ${fr}점. 누가 더 ${askMore ? "많이" : "적게"}?`,
        scene: null,
        choices: ["자룡이", "친구"],
        answer,
        traps: lv === 3 ? { [other]: "2-1-4:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "10개씩 묶음 수(앞자리)를 먼저 비교해.",
          "앞자리가 같으면 그때 뒷자리를 비교해.",
          `더 ${askMore ? "큰" : "작은"} 수를 얻은 사람을 골라.`,
        ],
        reveal: `${josa(hi, "이", "가")} ${lo}보다 커. 그래서 ${josa(answer, "이", "가")} 더 ${askMore ? "많이" : "적게"} 얻었어.`,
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
          trap: "2-1-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 59와 61 중 어느 쪽이 더 많을까?",
            "묶음 하나는 10개라서 낱개 9개보다 많아.",
            "묶음이 더 많으면 낱개와 상관없이 더 커.",
            "묶음을 먼저 보는 방법을 골라.",
          ],
          reveal: "묶음 하나가 10개라서, 묶음 수가 많은 쪽이 더 커. 묶음 수가 같을 때만 낱개를 비교해.",
        }),
      (r) => {
        const t = int(r, 5, 8);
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

  // ── 2-1-5 짝수와 홀수 (20까지) (오개념 a 끝자리를 보지 않고 큰 수는 짝수라고 함) ──
  "2-1-5": {
    calc: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 2, 10), int(r, 2, 20), int(r, 13, 19));
      const even = n % 2 === 0;
      const answer = even ? "짝수" : "홀수";
      return {
        format: "choose",
        say: `${josa(n, "은", "는")} 짝수일까, 홀수일까?`,
        text: `${josa(n, "은", "는")} 짝수? 홀수?`,
        scene: lv === 1 ? { kind: "objects", thing: pick(r, THINGS), count: n, layout: "row" } : { kind: "number_sentence", text: String(n) },
        choices: ["짝수", "홀수"],
        answer,
        traps: !even && n >= 11 ? { 짝수: "2-1-5:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 다시 생각해 볼까? 크다고 짝수인 건 아니야.",
          "둘씩 짝을 지었을 때 남는 것이 없으면 짝수, 하나 남으면 홀수야.",
          lv === 1 ? "그림을 둘씩 묶어 봐. 하나가 남을까?" : "끝자리(낱개 자리)만 봐도 알 수 있어. 0, 2, 4, 6, 8로 끝나면 짝수야.",
          "남는 것이 있는지에 맞게 골라.",
        ],
        reveal: even ? `${josa(n, "은", "는")} 둘씩 짝을 지으면 남는 것이 없어. 짝수야.` : `${josa(n, "은", "는")} 둘씩 짝을 지으면 하나가 남아. 홀수야.`,
      };
    },
    story: (r, lv): Draft => {
      const n = byLevel(lv, int(r, 4, 10), int(r, 6, 20), int(r, 13, 19));
      const even = n % 2 === 0;
      return {
        format: "story",
        say: `친구 ${n}명이 둘씩 짝을 지어 손을 잡으려고 해. 짝이 없는 친구가 남을까?`,
        text: `친구 ${n}명, 둘씩 짝. 짝 없는 친구가 남을까?`,
        scene: null,
        choices: ["남아요", "안 남아요"],
        answer: even ? "안 남아요" : "남아요",
        traps: !even && n >= 11 ? { "안 남아요": "2-1-5:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "둘씩 짝을 지었을 때 남는 것이 없는 수가 짝수야.",
          "끝자리가 0, 2, 4, 6, 8이면 짝수, 1, 3, 5, 7, 9면 홀수야.",
          "짝수면 남지 않고, 홀수면 한 명이 남아.",
        ],
        reveal: even ? `${josa(n, "은", "는")} 짝수라서 모두 짝을 지을 수 있어.` : `${josa(n, "은", "는")} 홀수라서 한 명이 남아.`,
      };
    },
    think: [
      (r) => {
        const n = pick(r, [13, 15, 17, 19]);
        return strategy(r, {
          scene: { kind: "number_sentence", text: String(n) },
          say: `${josa(n, "이", "가")} 짝수인지 홀수인지 어떻게 알 수 있을까?`,
          text: `${n}, 짝수인지 홀수인지 어떻게 알까?`,
          good: "둘씩 짝지어 남는지 봐요",
          bad: "큰 수는 짝수예요",
          trap: "2-1-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 3은 작은데 홀수지? 수가 크다고 짝수일까?",
            "짝수와 홀수는 크기가 아니라 둘씩 나누어지는지로 정해.",
            "물건을 둘씩 묶어 본다고 생각해 봐.",
            "둘씩 짝짓는 방법을 골라.",
          ],
          reveal: `${josa(n, "은", "는")} 둘씩 짝지으면 하나가 남아서 홀수야. 크기와는 상관없어.`,
        });
      },
      (r) => {
        const n = int(r, 6, 20);
        const even = n % 2 === 0;
        return mistake(r, {
          scene: { kind: "number_sentence", text: String(n) },
          intro: `자룡이가 ${josa(n, "을", "를")} 보고 말했어.`,
          right: even ? `"끝자리가 ${josa(n % 10, "이니까", "니까")} 짝수야."` : `"끝자리가 ${josa(n % 10, "이니까", "니까")} 홀수야."`,
          wrong: even ? `"끝자리가 ${josa(n % 10, "이니까", "니까")} 홀수야."` : `"${josa(n, "은", "는")} 크니까 짝수야."`,
          check: "끝자리가 짝수인지 홀수인지 봐.",
          revealRight: `${josa(n, "은", "는")} ${even ? "짝수" : "홀수"}야. 자룡이 말이 맞아.`,
          revealWrong: `${josa(n, "은", "는")} 끝자리를 보면 ${even ? "짝수" : "홀수"}야.`,
        });
      },
    ],
  },

  // ── 2-2-1 세 수의 덧셈·뺄셈 (오개념 a 뺄셈이 섞이면 순서를 바꿈) ──
  "2-2-1": {
    calc: (r, lv): Draft => {
      const form = byLevel(lv, "+++" as const, pick(r, ["+++", "+-", "--"] as const), "-+" as const);
      let a: number, b: number, c: number, text: string, ans: number;
      const traps: Record<string, string> = {};
      if (form === "+++") {
        a = int(r, 1, 4); b = int(r, 1, 4); c = int(r, 1, 9 - a - b);
        text = `${a} + ${b} + ${c}`; ans = a + b + c;
      } else if (form === "+-") {
        a = int(r, 2, 6); b = int(r, 1, 9 - a); c = int(r, 1, a + b - 1);
        text = `${a} + ${b} ${MINUS} ${c}`; ans = a + b - c;
      } else if (form === "--") {
        a = int(r, 6, 9); b = int(r, 1, 3); c = int(r, 1, a - b - 1);
        text = `${a} ${MINUS} ${b} ${MINUS} ${c}`; ans = a - b - c;
        if (a - (b - c) >= 0 && b !== c) traps[String(a - (b - c))] = "2-2-1:a";
      } else {
        a = int(r, 5, 9); b = int(r, 2, a - 1); c = int(r, 1, Math.min(9 - (a - b), b - 1));
        text = `${a} ${MINUS} ${b} + ${c}`; ans = a - b + c;
        traps[String(a - (b + c))] = "2-2-1:a";
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${josa(text.replace(/−/g, "빼기").replace(/\+/g, "더하기"), "은", "는")} 얼마일까?`,
        text: `${text} = □`,
        scene: { kind: "number_sentence", text },
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 0, 9) : null,
        answer: String(ans),
        traps,
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 해 볼까? 세 수는 한 번에 두 수씩 계산해.",
          "앞에서부터 차례로 계산해. 먼저 앞의 두 수를 계산해 봐.",
          "앞의 두 수를 계산한 답을 기억하고, 그 답과 마지막 수를 계산해.",
          "두 번째 계산의 답이 정답이야.",
        ],
        reveal: `앞에서부터 차례로 계산하면 ${josa(text, "은", "는")} ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const mixed = lv !== 1;
      const a = int(r, 3, 6);
      const b = int(r, 1, 9 - a);
      const c = mixed ? int(r, 1, a + b - 1) : int(r, 1, 9 - a - b > 0 ? 9 - a - b : 1);
      const ans = mixed ? a + b - c : a + b + c;
      const thing = pick(r, ["새", "참새", "비둘기"]);
      return {
        format: "story",
        say: mixed
          ? `나무에 ${josa(thing, "이", "가")} ${a}마리 있었는데, ${b}마리가 더 날아왔어. 그다음 ${c}마리가 날아갔어. 나무에 남은 ${josa(thing, "은", "는")} 몇 마리일까?`
          : `나무에 ${josa(thing, "이", "가")} ${a}마리 있었는데, ${b}마리가 날아오고, 또 ${c}마리가 날아왔어. ${josa(thing, "은", "는")} 모두 몇 마리일까?`,
        text: mixed ? `${thing} ${a}마리, ${b}마리 옴, ${c}마리 감. 남은 것은?` : `${thing} ${a}마리, ${b}마리 옴, ${c}마리 옴. 모두?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 0, 9) : null,
        answer: String(ans),
        traps: mixed && a + b + c <= 18 ? { [String(a + b + c)]: "2-4-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 일이 일어난 차례대로 생각해.",
          "처음 수에서 시작해서, 새로운 일이 생길 때마다 계산해.",
          `${a}마리에서 먼저 ${b}마리가 ${mixed ? "왔으니까 더해." : "왔어."} 그다음 일을 계산해.`,
          "두 번 계산한 답이 정답이야.",
        ],
        reveal: mixed ? `${a} + ${b} ${MINUS} ${c} = ${ans}. 남은 ${josa(thing, "은", "는")} ${ans}마리야.` : `${a} + ${b} + ${c} = ${ans}. 모두 ${ans}마리야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 6, 9);
        const b = int(r, 3, 5);
        const c = int(r, 1, b - 1);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b} + ${c}` },
          say: `${a} 빼기 ${b} 더하기 ${josa(c, "을", "를")} 어떤 차례로 계산할까?`,
          text: `${a} ${MINUS} ${b} + ${c}, 어떤 차례로?`,
          good: "앞에서부터 차례로 계산해요",
          bad: "더하기를 먼저 계산해요",
          trap: "2-2-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 이야기에서 일이 일어난 차례를 떠올려 봐.",
            "빼기와 더하기가 섞여 있으면 앞에서부터 계산해.",
            "더하기를 먼저 하면 답이 달라질 수 있어.",
            "차례를 지키는 방법을 골라.",
          ],
          reveal: `앞에서부터 계산하면 ${a} ${MINUS} ${b} = ${a - b}, 그다음 ${a - b} + ${c} = ${a - b + c}. 더하기를 먼저 하면 다른 답이 나와.`,
        });
      },
      (r) => {
        const b = int(r, 3, 5);
        const c = int(r, 1, b - 1);
        const a = int(r, b + c, 9); // 틀린 풀이(더하기 먼저)도 음수가 되지 않게
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b} + ${c}` },
          intro: `자룡이가 ${a} ${MINUS} ${b} + ${josa(c, "을", "를")} 풀었어.`,
          right: `"앞에서부터 ${a} ${MINUS} ${b} = ${josa(a - b, "이고", "고")}, 더하기 ${josa(c, "은", "는")} ${josa(a - b + c, "이야", "야")}."`,
          wrong: `"${b} + ${c} = ${josa(b + c, "이니까", "니까")} ${a} ${MINUS} ${b + c} = ${josa(a - b - c, "이야", "야")}."`,
          check: "앞에서부터 차례로 계산했는지 봐.",
          revealRight: `앞에서부터 계산하면 ${a - b + c}. 자룡이 말이 맞아.`,
          revealWrong: `더하기를 먼저 하면 안 돼. 앞에서부터 계산하면 ${josa(a - b + c, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-2-2 10이 되는 더하기, 10에서 빼기 (오개념 a 10에서 빼기를 거꾸로 세다 어긋남) ──
  "2-2-2": {
    calc: (r, lv): Draft => {
      const [a, b] = tenPair(r);
      const sub = lv === 3 || (lv === 2 && r() < 0.5);
      const text = sub ? `10 ${MINUS} ${a}` : `${a} + □ = 10`;
      return {
        format: lv === 1 ? "choose" : "number",
        say: sub ? `10 빼기 ${josa(a, "은", "는")} 얼마일까?` : `${a} 더하기 몇이 10일까?`,
        text: sub ? `${text} = □` : text,
        scene: lv === 1 ? { kind: "ten_frame", filled: a } : { kind: "number_sentence", text },
        choices: lv === 1 ? numChoices(r, b, [b + 1, b - 1], 1, 9) : null,
        answer: String(b),
        traps: sub && b + 1 <= 9 ? { [String(b + 1)]: "2-2-2:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 10칸 상자를 떠올려 볼까?",
          sub ? `10칸이 꽉 찬 상자에서 ${a}칸을 비운다고 생각해 봐.` : `10칸 상자에 ${a}칸이 차 있어. 빈칸이 몇 개일까?`,
          sub ? "비우고 남은 칸을 세어 봐." : "빈칸을 하나씩 짚으며 세어 봐.",
          `${josa(a, "과", "와")} 짝이 되어 10을 만드는 수가 답이야.`,
        ],
        reveal: `${josa(a, "과", "와")} ${josa(b, "은", "는")} 10 짝꿍이야. 그래서 ${sub ? `10 ${MINUS} ${a} = ${b}` : `${a} + ${b} = 10`}.`,
      };
    },
    story: (r, lv): Draft => {
      const [a, b] = tenPair(r);
      const sub = lv !== 1 && r() < 0.6;
      const thing = pick(r, FOOD);
      return {
        format: "story",
        say: sub
          ? `${thing} 10개가 있었는데, 자룡이가 ${a}개를 먹었어. 남은 ${josa(thing, "은", "는")} 몇 개일까?`
          : `${thing} 10개를 상자에 담으려고 해. 지금 ${a}개를 담았어. 몇 개를 더 담아야 할까?`,
        text: sub ? `${thing} 10개 중 ${a}개를 먹었어. 남은 것은?` : `${thing} 10개 담기, 지금 ${a}개. 몇 개 더?`,
        scene: lv === 3 ? null : { kind: "ten_frame", filled: sub ? b : a },
        choices: lv === 1 ? numChoices(r, b, [b + 1, b - 1], 1, 9) : null,
        answer: String(b),
        traps: sub && b + 1 <= 9 ? { [String(b + 1)]: "2-2-2:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "10이 되는 짝꿍을 떠올려 봐.",
          `${josa(a, "과", "와")} 짝이 되어 10을 만드는 수를 찾아봐.`,
          "10칸 상자에서 빈칸의 수가 답이야.",
        ],
        reveal: `${josa(a, "과", "와")} ${josa(b, "은", "는")} 10 짝꿍이야. 그래서 ${b}개야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 6, 8);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `10 ${MINUS} ${a}` },
          say: `10 빼기 ${josa(a, "을", "를")} 쉽게 구하는 방법은 무엇일까?`,
          text: `10 ${MINUS} ${a}, 쉽게 구하려면?`,
          good: `${josa(a, "과", "와")} 짝이 되어 10이 되는 수를 떠올려요`,
          bad: "10부터 하나씩 거꾸로 세요",
          trap: "2-2-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 거꾸로 많이 세면 하나씩 어긋나기 쉬워.",
            "10이 되는 짝꿍을 외워 두면 바로 알 수 있어.",
            `${a} 더하기 몇이 10이었는지 떠올려 봐.`,
            "짝꿍을 쓰는 방법을 골라.",
          ],
          reveal: `10이 되는 짝꿍을 알면 10 ${MINUS} ${josa(a, "을", "를")} 바로 알 수 있어. ${josa(a, "과", "와")} ${josa(10 - a, "이", "가")} 짝꿍이야.`,
        });
      },
      (r) => {
        const a = int(r, 4, 8);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `10 ${MINUS} ${a}` },
          intro: `자룡이가 10 ${MINUS} ${josa(a, "을", "를")} 풀었어.`,
          right: `"${a} + ${10 - a} = 10이니까 ${josa(10 - a, "이야", "야")}."`,
          wrong: `"10부터 거꾸로 ${a}번 세면… ${josa(11 - a, "이야", "야")}."`,
          check: `답에 ${josa(a, "을", "를")} 더하면 10이 되는지 봐.`,
          revealRight: `${a} + ${10 - a} = 10. 자룡이 말이 맞아.`,
          revealWrong: `${josa(`${11 - a} + ${a}`, "은", "는")} 11이야. 10 ${MINUS} ${josa(a, "은", "는")} ${josa(10 - a, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-2-3 10을 만들어 더하기 (오개념 a 늘 앞에서부터만 더함, b 10 넘으면 처음부터 셈) ──
  "2-2-3": {
    calc: (r, lv): Draft => {
      const [p, q] = tenPair(r);
      const c = int(r, 1, 9);
      // 10이 되는 두 수를 앞에 (1), 처음과 끝에 (2), 뒤에 (3)
      const nums = lv === 1 ? [p, q, c] : lv === 2 ? [p, c, q] : [c, p, q];
      const text = nums.join(" + ");
      const ans = 10 + c;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${josa(text.replace(/\+/g, "더하기"), "은", "는")} 얼마일까?`,
        text: `${text} = □`,
        scene: { kind: "number_sentence", text },
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 10, 19) : null,
        answer: String(ans),
        traps: { [String(ans - 1)]: "2-2-3:b" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 세 수를 다시 볼까?",
          "더해서 10이 되는 두 수가 있는지 찾아봐.",
          "10이 되는 두 수를 먼저 더하고, 남은 수를 10에 더해.",
          "10과 한 자리 수를 더하면 십몇이 돼.",
        ],
        reveal: `${josa(p, "과", "와")} ${josa(q, "을", "를")} 먼저 더하면 10. 10 + ${c} = ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const [p, q] = tenPair(r);
      const c = int(r, 1, 9);
      const order = lv === 1 ? [p, q, c] : [p, c, q];
      return {
        format: "story",
        say: `자룡이가 월요일에 딱지 ${order[0]}장, 화요일에 ${order[1]}장, 수요일에 ${order[2]}장을 모았어. 모두 몇 장일까?`,
        text: `딱지 ${order[0]}장, ${order[1]}장, ${order[2]}장. 모두 몇 장?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, 10 + c, [11 + c, 9 + c], 10, 19) : null,
        answer: String(10 + c),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 세 날 모은 것을 모두 더해.",
          "더해서 10이 되는 두 날을 찾아봐.",
          "그 두 날을 먼저 더해 10을 만들고, 남은 날을 더해.",
          "10과 한 자리 수를 더하면 십몇이 돼.",
        ],
        reveal: `${p} + ${q} = 10을 먼저 만들고, 10 + ${c} = ${10 + c}. 모두 ${10 + c}장이야.`,
      };
    },
    think: [
      (r) => {
        const [p, q] = tenPair(r);
        const c = pick(r, [2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== p && x !== q)); // 보기가 겹치지 않게
        const right = `${p} + ${q}`;
        return {
          format: "choose",
          say: `${p} + ${c} + ${josa(q, "을", "를")} 할 때, 어느 두 수를 먼저 더하면 편할까?`,
          text: `${p} + ${c} + ${q}, 먼저 더하면 편한 두 수는?`,
          scene: { kind: "number_sentence", text: `${p} + ${c} + ${q}` },
          choices: shuffled(r, [right, `${p} + ${c}`, `${c} + ${q}`]),
          answer: right,
          traps: { [`${p} + ${c}`]: "2-2-3:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 세 수를 다시 볼까? 꼭 앞에서부터 더하지 않아도 돼.",
            "더하기만 있으면 순서를 바꿔 더해도 답이 같아.",
            "더해서 10이 되는 두 수를 찾아봐.",
            "10이 되는 두 수를 골라.",
          ],
          reveal: `${p} + ${q} = 10이라서 먼저 더하면 편해. 10 + ${josa(c, "은", "는")} 바로 알 수 있어.`,
        };
      },
      (r) => {
        const [p, q] = tenPair(r);
        const c = int(r, 2, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${p} + ${c} + ${q}` },
          intro: `자룡이가 ${p} + ${c} + ${josa(q, "을", "를")} 풀었어.`,
          right: `"${josa(p, "과", "와")} ${josa(q, "을", "를")} 먼저 더해 10, 10 + ${josa(c, "은", "는")} ${josa(10 + c, "이야", "야")}."`,
          wrong: `"${josa(p, "과", "와")} ${josa(q, "을", "를")} 먼저 더해 10, 10 + ${josa(c, "은", "는")} ${josa(9 + c, "이야", "야")}."`,
          check: "10에 한 자리 수를 더하면 어떤 수가 되는지 봐.",
          revealRight: `10 + ${c} = ${10 + c}. 자룡이 말이 맞아.`,
          revealWrong: `10 + ${josa(c, "은", "는")} ${josa(10 + c, "이야", "야")}. 10 다음부터 ${c}번 세면 돼.`,
        });
      },
    ],
  },
};

// ───────────────────────── 2-3 모양과 시각 ─────────────────────────

const SHAPE_KO: Record<ShapeKind, string> = { circle: "○ 모양", triangle: "△ 모양", square: "□ 모양" };
const CORNERS: Record<ShapeKind, number> = { circle: 0, triangle: 3, square: 4 };
const SHAPES3: ShapeKind[] = ["circle", "triangle", "square"];
const shapesScene = (tilt: number): Scene => ({
  kind: "shapes",
  options: SHAPES3.map((shape) => ({ shape, rotation: shape === "circle" ? 0 : tilt })),
});

const clockHints = (thirty: boolean): [string, string, string, string] => [
  "괜찮아, 시계를 다시 볼까? 짧은바늘과 긴바늘을 따로 봐.",
  "짧은바늘은 '몇 시', 긴바늘은 '몇 분'을 알려 줘.",
  thirty ? "긴바늘이 6을 가리키면 30분이야. 짧은바늘은 두 숫자 사이에 있어." : "긴바늘이 12를 가리키면 딱 몇 시야. 짧은바늘이 가리키는 숫자를 봐.",
  thirty ? "짧은바늘이 지나온 숫자(두 숫자 중 작은 쪽)가 '몇 시'야." : "짧은바늘이 가리키는 숫자가 '몇 시'야.",
];

/** 하루 일과: 시각, 한 일, 묻는 말 */
const DAY: [number, string, string][] = [
  [7, "일어났어", "일어났을까"],
  [8, "아침을 먹었어", "아침을 먹었을까"],
  [9, "유치원에 갔어", "유치원에 갔을까"],
  [3, "간식을 먹었어", "간식을 먹었을까"],
  [6, "저녁을 먹었어", "저녁을 먹었을까"],
];

// ───────────────────────── 2-5 규칙 찾기 ─────────────────────────

const UNITS_AB: ShapeKind[][] = [["circle", "triangle"], ["square", "circle"], ["triangle", "square"]];
const UNITS_3: ShapeKind[][] = [["circle", "circle", "triangle"], ["square", "triangle", "triangle"], ["triangle", "square", "circle"], ["circle", "square", "square"]];
const SYMBOL: Record<ShapeKind, string> = { circle: "○", triangle: "△", square: "□" };
const symbols = (u: ShapeKind[]) => u.map((s) => SYMBOL[s]).join("");
/** 규칙 묶음을 소리로: 처음 나온 모양은 짝, 다른 모양은 쿵 (두 가지 모양만 쓰는 묶음) */
const sound = (u: ShapeKind[]) => u.map((s) => (s === u[0] ? "짝" : "쿵"));
const swapSound = (w: string[]) => w.map((x) => (x === "짝" ? "쿵" : "짝"));

/** 덧셈 받아올림 없는 두 자리 수 (start + b ≤ 99, b < start) */
function addNoCarry(r: Rand): { start: number; b: number } {
  const start = int(r, 2, 6) * 10 + int(r, 1, 5);
  const b = int(r, 1, Math.min(Math.floor(start / 10) - 1, 9 - Math.floor(start / 10))) * 10 + int(r, 0, 9 - (start % 10));
  return { start, b };
}
/** 뺄셈 받아내림 없는 두 자리 수 */
function subNoBorrow(r: Rand): { a: number; b: number } {
  const a = int(r, 4, 9) * 10 + int(r, 4, 9);
  const b = int(r, 1, Math.floor(a / 10) - 1) * 10 + int(r, 0, 3);
  return { a, b };
}

export const BANK_2_B: Record<string, Bank> = {
  // ── 2-3-1 □, △, ○ 모양 (오개념 a 기울어진 □를 다른 모양이라고 함) ──
  "2-3-1": {
    calc: (r, lv): Draft => {
      const shape = pick(r, SHAPES3);
      if (lv === 2) {
        const what = pick(r, ["꼭짓점", "변"] as const);
        return {
          format: "number",
          say: `${SHAPE_KO[shape]}의 ${josa(what, "은", "는")} 몇 개일까?`,
          text: `${SHAPE_KO[shape]}의 ${what}, 몇 개?`,
          scene: { kind: "figure", shape, rotation: shape === "circle" ? 0 : pick(r, [0, 20]) },
          choices: null,
          answer: String(CORNERS[shape]),
          traps: {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 모양을 다시 볼까?",
            what === "꼭짓점" ? "꼭짓점은 뾰족한 곳이야. 둥근 모양에는 뾰족한 곳이 없어." : "변은 곧은 선이야. 둥근 모양에는 곧은 선이 없어.",
            what === "꼭짓점" ? "뾰족한 곳을 하나씩 손가락으로 짚어 봐." : "곧은 선을 하나씩 손가락으로 따라가 봐.",
            "짚은 횟수가 답이야.",
          ],
          reveal: shape === "circle" ? `○ 모양은 둥글어서 ${what}이 없어.` : `${SHAPE_KO[shape]}의 ${josa(what, "은", "는")} ${CORNERS[shape]}개야.`,
        };
      }
      const tilt = lv === 3 ? pick(r, [30, 45]) : 0;
      const ask = lv === 1 ? `${SHAPE_KO[shape]}은` : shape === "circle" ? "뾰족한 곳이 없이 둥근 모양은" : `꼭짓점이 ${CORNERS[shape]}개인 모양은`;
      return {
        format: "choose",
        say: `${ask} 어느 것일까?`,
        text: `${ask}?`,
        scene: shapesScene(tilt),
        choices: shuffled(r, SHAPES3),
        answer: shape,
        traps: {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          lv === 3 ? "괜찮아, 다시 볼까? 기울어져 있어도 모양은 그대로야." : "괜찮아, 세 모양을 다시 볼까?",
          "꼭짓점(뾰족한 곳)과 변(곧은 선)의 수를 세어 봐.",
          "□는 꼭짓점 4개, △는 꼭짓점 3개, ○는 꼭짓점이 없어.",
          "세어 본 수에 맞는 모양을 골라.",
        ],
        reveal: shape === "circle" ? "○ 모양은 뾰족한 곳이 없이 둥글어." : `${SHAPE_KO[shape]}은 꼭짓점과 변이 ${CORNERS[shape]}개씩이야. 기울어져 있어도 같은 모양이야.`,
      };
    },
    story: (r, lv): Draft => {
      const shape = pick(r, ["triangle", "square"] as ShapeKind[]);
      const tilt = lv === 3 ? 45 : lv === 2 ? 20 : 0;
      return {
        format: "story",
        say: `자룡이가 색종이를 잘라서 곧은 선 ${CORNERS[shape]}개로 둘러싸인 모양을 만들었어. 어떤 모양일까?`,
        text: `곧은 선 ${CORNERS[shape]}개로 둘러싸인 모양은?`,
        scene: shapesScene(tilt),
        choices: shuffled(r, SHAPES3),
        answer: shape,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 곧은 선의 수가 중요해.",
          "곧은 선을 변이라고 해. 모양마다 변이 몇 개인지 세어 봐.",
          "기울어져 있어도 변의 수는 그대로야.",
          "변의 수가 이야기와 같은 모양을 골라.",
        ],
        reveal: `${SHAPE_KO[shape]}은 곧은 선(변)이 ${CORNERS[shape]}개야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "figure", shape: "square", rotation: pick(r, [30, 45]) },
          say: "기울어진 이 모양도 □ 모양일까?",
          text: "기울어진 이 모양도 □ 모양일까?",
          good: "꼭짓점과 변이 4개라서 □ 모양이에요",
          bad: "기울어지면 다른 모양이에요",
          trap: "2-3-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 공책을 돌려 놓으면 공책 모양이 바뀔까?",
            "모양은 놓인 방향이 아니라 꼭짓점과 변으로 정해져.",
            "꼭짓점과 변을 세어 봐.",
            "꼭짓점과 변으로 말하는 것을 골라.",
          ],
          reveal: "돌려 놓아도 꼭짓점 4개, 변 4개는 그대로야. 그래서 □ 모양이야.",
        }),
      (r) => {
        const shape = pick(r, ["triangle", "square"] as ShapeKind[]);
        return mistake(r, {
          scene: { kind: "figure", shape, rotation: 40 },
          intro: "자룡이가 기울어진 모양을 보고 말했어.",
          right: `"꼭짓점이 ${CORNERS[shape]}개니까 ${SHAPE_KO[shape]}이야."`,
          wrong: `"기울어져 있으니까 ${SHAPE_KO[shape]}이 아니야."`,
          check: "꼭짓점과 변의 수를 세어 봐.",
          revealRight: `기울어져도 꼭짓점이 ${CORNERS[shape]}개라서 ${SHAPE_KO[shape]}이야. 자룡이 말이 맞아.`,
          revealWrong: `기울어져도 꼭짓점과 변이 ${CORNERS[shape]}개라서 ${SHAPE_KO[shape]}이야.`,
        });
      },
    ],
  },

  // ── 2-3-2 몇 시 (오개념 a 두 바늘을 바꿔 읽음) ──
  "2-3-2": {
    calc: (r, lv): Draft => {
      const hour = int(r, 1, 11);
      const reveal = `짧은바늘이 ${josa(hour, "을", "를")} 가리키고 긴바늘이 12에 있으니 ${hour}시야.`;
      if (lv === 3) {
        return {
          format: "number",
          say: `시계의 짧은바늘이 ${josa(hour, "을", "를")} 가리키고, 긴바늘이 12를 가리켜. 몇 시일까? 숫자로 눌러 줘.`,
          text: `짧은바늘 ${hour}, 긴바늘 12. 몇 시?`,
          scene: null,
          choices: null,
          answer: String(hour),
          traps: { "12": "2-3-2:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: clockHints(false),
          reveal,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: "시계가 몇 시를 가리키고 있을까?",
        text: "몇 시일까?",
        scene: { kind: "clock", hour, minute: 0 },
        choices: lv === 1 ? shuffled(r, [String(hour), "12", String(hour === 1 ? 2 : hour - 1)]) : null,
        answer: String(hour),
        traps: { "12": "2-3-2:a" },
        fastSeconds: FAST_CHOOSE,
        hints: clockHints(false),
        reveal,
      };
    },
    story: (r, lv): Draft => {
      const [hour, did, ask] = pick(r, DAY);
      return {
        format: "story",
        say: `자룡이가 시계를 보고 ${did}. 몇 시에 ${ask}?`,
        text: `자룡이가 ${did}. 몇 시?`,
        scene: { kind: "clock", hour, minute: 0 },
        choices: lv === 1 ? shuffled(r, [String(hour), "12", String(hour + 1)]) : null,
        answer: String(hour),
        traps: { "12": "2-3-2:a" },
        fastSeconds: FAST_STORY,
        hints: clockHints(false),
        reveal: `짧은바늘이 ${josa(hour, "을", "를")} 가리키고 긴바늘이 12에 있어. ${hour}시에 ${did}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "clock", hour: int(r, 1, 11), minute: 0 },
          say: "시계에서 '몇 시'를 알려 주는 바늘은 어느 바늘일까?",
          text: "'몇 시'를 알려 주는 바늘은?",
          good: "짧은바늘이 가리키는 숫자를 봐요",
          bad: "긴바늘이 가리키는 숫자를 봐요",
          trap: "2-3-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 딱 몇 시일 때 긴바늘은 늘 같은 곳에 있지?",
            "딱 몇 시일 때 긴바늘은 늘 12를 가리켜.",
            "시간마다 바뀌는 바늘이 '몇 시'를 알려 줘.",
            "바늘이 하는 일에 맞게 골라.",
          ],
          reveal: "짧은바늘은 '몇 시', 긴바늘은 '몇 분'을 알려 줘. 몇 시는 짧은바늘로 읽어.",
        }),
      (r) => {
        const hour = int(r, 1, 11);
        return mistake(r, {
          scene: { kind: "clock", hour, minute: 0 },
          intro: "자룡이가 시계를 읽었어.",
          right: `"짧은바늘이 ${josa(hour, "이니까", "니까")} ${hour}시야."`,
          wrong: `"긴바늘이 12니까 12시야."`,
          check: "어느 바늘이 '몇 시'를 알려 주는지 생각해 봐.",
          revealRight: `짧은바늘이 ${josa(hour, "을", "를")} 가리키니까 ${hour}시. 자룡이 말이 맞아.`,
          revealWrong: `긴바늘은 '몇 분'을 알려 줘. 짧은바늘이 ${josa(hour, "을", "를")} 가리키니까 ${hour}시야.`,
        });
      },
    ],
  },

  // ── 2-3-3 몇 시 30분 (오개념 a 짧은바늘이 숫자 사이면 다음 숫자로 읽음) ──
  "2-3-3": {
    calc: (r, lv): Draft => {
      const hour = int(r, 1, 10);
      const right = `${hour}시 30분`;
      const next = `${hour + 1}시 30분`;
      return {
        format: "choose",
        say: "시계가 몇 시 몇 분을 가리키고 있을까?",
        text: "몇 시 몇 분일까?",
        scene: { kind: "clock", hour, minute: 30 },
        choices: shuffled(r, lv === 1 ? [right, `${hour}시`] : [right, next, lv === 3 ? `6시 ${hour}분` : `${hour}시`]),
        answer: right,
        traps: { [next]: "2-3-3:a", [`6시 ${hour}분`]: "2-3-2:a" },
        fastSeconds: FAST_STORY,
        hints: clockHints(true),
        reveal: `긴바늘이 6이라서 30분, 짧은바늘은 ${josa(hour, "과", "와")} ${hour + 1} 사이야. 지나온 숫자로 읽어서 ${right}.`,
      };
    },
    story: (r, lv): Draft => {
      const hour = int(r, 1, 10);
      const right = `${hour}시 30분`;
      const next = `${hour + 1}시 30분`;
      return {
        format: "story",
        say: "자룡이가 그림책을 다 읽고 시계를 봤어. 몇 시 몇 분일까?",
        text: "그림책을 다 읽은 시각은?",
        scene: { kind: "clock", hour, minute: 30 },
        choices: shuffled(r, lv === 1 ? [right, `${hour}시`] : [right, next, `${hour}시`]),
        answer: right,
        traps: { [next]: "2-3-3:a" },
        fastSeconds: FAST_STORY,
        hints: clockHints(true),
        reveal: `긴바늘이 6이라서 30분, 짧은바늘이 ${josa(hour, "을", "를")} 지났으니 ${right}.`,
      };
    },
    think: [
      (r) => {
        const hour = int(r, 1, 10);
        return strategy(r, {
          scene: { kind: "clock", hour, minute: 30 },
          say: `${hour}시 30분에 짧은바늘이 숫자 사이에 있는 까닭은 무엇일까?`,
          text: `${hour}시 30분, 짧은바늘이 숫자 사이에 있는 까닭은?`,
          good: `${hour}시에서 반 시간이 지나서예요`,
          bad: `곧 ${hour + 1}시라서 ${hour + 1}시로 읽어요`,
          trap: "2-3-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 짧은바늘은 천천히 다음 숫자로 움직여.",
            "한 시간이 지나야 짧은바늘이 다음 숫자에 닿아.",
            "30분은 한 시간의 반이야. 짧은바늘도 반쯤 갔겠지?",
            "지나온 시각으로 읽는 까닭을 골라.",
          ],
          reveal: `${hour}시에서 30분이 지나면 짧은바늘이 ${josa(hour, "과", "와")} ${hour + 1} 사이 반쯤에 와. 그래서 ${hour}시 30분이야.`,
        });
      },
      (r) => {
        const hour = int(r, 1, 10);
        return mistake(r, {
          scene: { kind: "clock", hour, minute: 30 },
          intro: "자룡이가 시계를 읽었어.",
          right: `"짧은바늘이 ${josa(hour, "을", "를")} 지났고 긴바늘이 6이니까 ${hour}시 30분이야."`,
          wrong: `"짧은바늘이 ${hour + 1} 쪽에 있으니까 ${hour + 1}시 30분이야."`,
          check: "짧은바늘이 어느 숫자를 지나왔는지 봐.",
          revealRight: `짧은바늘이 ${josa(hour, "을", "를")} 지나왔으니 ${hour}시 30분. 자룡이 말이 맞아.`,
          revealWrong: `아직 ${hour + 1}시가 안 됐어. 짧은바늘이 ${josa(hour, "을", "를")} 지나왔으니 ${hour}시 30분이야.`,
        });
      },
    ],
  },

  // ── 2-4-1 받아올림 있는 덧셈 (오개념 a 가르기를 잘못함, b 10 넘으면 처음부터 셈) ──
  "2-4-1": {
    calc: (r, lv): Draft => {
      const a = byLevel(lv, int(r, 7, 9), int(r, 5, 9), int(r, 3, 6));
      const b = int(r, Math.max(11 - a, 2), 9);
      const [x, y] = lv === 3 ? [a, b] : a >= b ? [a, b] : [b, a];
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      const need = 10 - big;
      const sum = a + b;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${x} 더하기 ${josa(y, "은", "는")} 얼마일까?`,
        text: `${x} + ${y} = □`,
        scene: { kind: "number_sentence", text: `${x} + ${y}` },
        choices: lv === 1 ? numChoices(r, sum, [sum - 1, sum + 1], 10, 18) : null,
        answer: String(sum),
        traps: { [String(sum - 1)]: "2-4-1:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 해 볼까? 10을 먼저 만들면 쉬워.",
          `${big}에 몇을 더하면 10이 되는지 생각해 봐.`,
          `${josa(small, "을", "를")} '10을 만드는 수'와 '남은 수'로 갈라 봐.`,
          "10과 남은 수를 더하면 십몇이 돼.",
        ],
        reveal: `${big} + ${need} = 10, 남은 ${josa(small - need, "을", "를")} 더해서 ${josa(sum, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 5, 9);
      const b = int(r, 11 - a, 9);
      const thing = pick(r, ["구슬", "딱지", "스티커"]);
      return {
        format: "story",
        say: `자룡이는 ${josa(thing, "을", "를")} ${a}개 가지고 있었는데, 친구에게 ${b}개를 더 받았어. 자룡이의 ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `${thing} ${a}개, ${b}개를 더 받았어. 모두 몇 개?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, a + b, [a + b - 1, a + b + 1], 10, 18) : null,
        answer: String(a + b),
        traps: { [String(a + b - 1)]: "2-4-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 받으면 많아지니까 더해.",
          "10을 먼저 만들면 쉬워.",
          `${a}에 몇을 더하면 10이 되는지 생각하고, ${josa(b, "을", "를")} 그 수와 남은 수로 갈라 봐.`,
          "10과 남은 수를 더하면 십몇이 돼.",
        ],
        reveal: `${a} + ${b} = ${a + b}. ${josa(thing, "은", "는")} 모두 ${a + b}개야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 7, 9);
        const b = int(r, 12 - a, 9);
        const need = 10 - a;
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          say: `${a} 더하기 ${josa(b, "을", "를")} 10을 만들어 더하려면 어떻게 할까?`,
          text: `${a} + ${b}, 10을 만들려면?`,
          good: `${josa(b, "을", "를")} ${josa(need, "과", "와")} ${josa(b - need, "으로", "로")} 갈라요`,
          bad: "1부터 모두 세요",
          trap: "2-4-1:b",
          hints: [
            "괜찮아, 다시 생각해 보자. 1부터 다 세면 오래 걸리고 틀리기 쉬워.",
            `${a}에 몇을 더하면 10이 될까?`,
            `${josa(b, "을", "를")} 그 수와 남은 수로 가르면 10을 만들 수 있어.`,
            "10을 만드는 방법을 골라.",
          ],
          reveal: `${a} + ${need} = 10이니까 ${josa(b, "을", "를")} ${josa(need, "과", "와")} ${josa(b - need, "으로", "로")} 갈라. 10 + ${b - need} = ${a + b}.`,
        });
      },
      (r) => {
        const a = int(r, 7, 9);
        const b = int(r, 12 - a, 9);
        const need = 10 - a;
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          intro: `자룡이가 ${a} + ${josa(b, "을", "를")} 10을 만들어 풀었어.`,
          right: `"${josa(b, "을", "를")} ${josa(need, "과", "와")} ${josa(b - need, "으로", "로")} 갈라서, 10 + ${b - need} = ${josa(a + b, "이야", "야")}."`,
          wrong: `"${josa(b, "을", "를")} ${josa(need, "과", "와")} ${josa(b - need - 1, "으로", "로")} 갈라서, 10 + ${b - need - 1} = ${josa(a + b - 1, "이야", "야")}."`,
          check: "가른 두 수를 다시 모으면 처음 수가 되는지 봐.",
          revealRight: `${need} + ${b - need} = ${b}. 바르게 갈랐어. 자룡이 말이 맞아.`,
          revealWrong: `${josa(need, "과", "와")} ${josa(b - need - 1, "을", "를")} 모으면 ${josa(b - 1, "이", "가")} 돼. ${josa(b, "은", "는")} ${josa(need, "과", "와")} ${josa(b - need, "으로", "로")} 갈라야 해. 답은 ${a + b}.`,
        });
      },
    ],
  },

  // ── 2-4-2 받아내림 있는 뺄셈 (오개념 a 일의 자리끼리 큰 수에서 작은 수를 뺌 (13−5=12)) ──
  "2-4-2": {
    calc: (r, lv): Draft => {
      const o = byLevel(lv, int(r, 1, 3), int(r, 0, 6), int(r, 1, 7));
      const n = 10 + o;
      const b = int(r, o + 1, 9);
      const wrong = 10 + (b - o);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${n} 빼기 ${josa(b, "은", "는")} 얼마일까?`,
        text: `${n} ${MINUS} ${b} = □`,
        scene: { kind: "number_sentence", text: `${n} ${MINUS} ${b}` },
        choices: lv === 1 ? numChoices(r, n - b, [wrong, n - b + 1], 1, 18) : null,
        answer: String(n - b),
        traps: { [String(wrong)]: "2-4-2:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 해 볼까? 낱개끼리 뺄 수 없으면 10을 써야 해.",
          o === 0 ? `10에서 ${josa(b, "을", "를")} 빼는 거야. 10 짝꿍을 떠올려 봐.` : `${n}에서 먼저 ${josa(o, "을", "를")} 빼서 10을 만들어 봐.`,
          o === 0 ? `${josa(b, "과", "와")} 짝이 되어 10이 되는 수를 찾아.` : "10에서 남은 만큼 더 빼면 돼.",
          "다 빼고 남은 수가 답이야.",
        ],
        reveal: o === 0 ? `10 ${MINUS} ${b} = ${n - b}.` : `${n} ${MINUS} ${o} = 10, 10 ${MINUS} ${b - o} = ${n - b}. 그래서 ${josa(n - b, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const o = int(r, 1, 6);
      const n = 10 + o;
      const b = int(r, o + 1, 9);
      const thing = pick(r, FOOD);
      return {
        format: "story",
        say: `${thing} ${n}개가 있었는데, 친구들과 ${b}개를 나눠 먹었어. 남은 ${josa(thing, "은", "는")} 몇 개일까?`,
        text: `${thing} ${n}개, ${b}개를 먹었어. 남은 것은?`,
        scene: lv === 1 ? { kind: "take_away", thing, total: n, removed: b } : null,
        choices: lv === 1 ? numChoices(r, n - b, [n - b + 1, n - b - 1], 1, 18) : null,
        answer: String(n - b),
        traps: { [String(10 + (b - o))]: "2-4-2:a", [String(n + b)]: "2-4-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 먹으면 줄어드니까 빼.",
          `${n}에서 먼저 ${josa(o, "을", "를")} 빼서 10을 만들어 봐.`,
          "10에서 남은 만큼 더 빼면 돼.",
          "다 빼고 남은 수가 답이야.",
        ],
        reveal: `${n} ${MINUS} ${b} = ${n - b}. 남은 ${josa(thing, "은", "는")} ${n - b}개야.`,
      };
    },
    think: [
      (r) => {
        const o = int(r, 1, 5);
        const n = 10 + o;
        const b = int(r, o + 1, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${n} ${MINUS} ${b}` },
          say: `${n} 빼기 ${josa(b, "을", "를")} 어떻게 계산하면 될까?`,
          text: `${n} ${MINUS} ${b}, 어떻게 할까?`,
          good: `${josa(o, "을", "를")} 먼저 빼서 10, 남은 ${josa(b - o, "을", "를")} 또 빼요`,
          bad: `${b}에서 ${josa(o, "을", "를")} 빼요`,
          trap: "2-4-2:a",
          hints: [
            `괜찮아, 다시 생각해 보자. 빼는 수는 ${josa(b, "이야", "야")}. 순서를 바꾸면 안 돼.`,
            `낱개 ${o}에서 ${josa(b, "을", "를")} 뺄 수 없으면 10을 써야 해.`,
            "먼저 10을 만들고, 남은 만큼 더 빼.",
            "10을 쓰는 방법을 골라.",
          ],
          reveal: `${n} ${MINUS} ${o} = 10, 10 ${MINUS} ${b - o} = ${n - b}. 빼는 순서를 바꾸면 안 돼.`,
        });
      },
      (r) => {
        const o = int(r, 1, 5);
        const n = 10 + o;
        const b = int(r, o + 1, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${n} ${MINUS} ${b}` },
          intro: `자룡이가 ${n} ${MINUS} ${josa(b, "을", "를")} 풀었어.`,
          right: `"${n}에서 ${josa(o, "을", "를")} 빼서 10, 또 ${josa(b - o, "을", "를")} 빼서 ${josa(n - b, "이야", "야")}."`,
          wrong: `"${b} ${MINUS} ${o} = ${josa(b - o, "이니까", "니까")} ${josa(10 + b - o, "이야", "야")}."`,
          check: "빼는 수와 빼지는 수의 순서를 바꾸지 않았는지 봐.",
          revealRight: `${n} ${MINUS} ${b} = ${n - b}. 자룡이 말이 맞아.`,
          revealWrong: `${b}에서 ${josa(o, "을", "를")} 빼면 순서가 바뀌어. ${n} ${MINUS} ${josa(b, "은", "는")} ${josa(n - b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-4-3 받아올림·받아내림 이야기 문제 (오개념 a 수만 보고 무조건 더함) ──
  "2-4-3": {
    calc: (r, lv): Draft => {
      const sub = r() < 0.5;
      const a = int(r, 5, 9);
      const b = int(r, 11 - a, 9);
      const total = a + b;
      const plus = sub ? `${total} + ${b}` : `${a} + ${b}`;
      const minus = sub ? `${total} ${MINUS} ${b}` : `${Math.max(a, b)} ${MINUS} ${Math.min(a, b)}`;
      const extra = lv === 3 ? ` 강아지도 ${int(r, 2, 4)}마리 있었어.` : "";
      return {
        format: "choose",
        say: sub
          ? `놀이터에 아이들이 ${total}명 있었는데, ${b}명이 집에 갔어.${extra} 남은 아이들은 몇 명일까? 알맞은 식을 골라 줘.`
          : `놀이터에 아이들이 ${a}명 있었는데, ${b}명이 더 왔어.${extra} 아이들은 모두 몇 명일까? 알맞은 식을 골라 줘.`,
        text: sub ? `아이들 ${total}명, ${b}명이 갔어. 남은 아이 수를 구하는 식은?` : `아이들 ${a}명, ${b}명이 더 왔어. 모두 몇 명인지 구하는 식은?`,
        scene: null,
        choices: shuffled(r, [plus, minus]),
        answer: sub ? minus : plus,
        traps: sub ? { [plus]: "2-4-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 마지막에 무엇을 묻는지 잘 들어.",
          "'모두'를 물으면 더하고, '남은'을 물으면 빼.",
          extra ? "강아지는 묻지 않았어. 아이들 수만 생각해." : "아이들이 많아졌는지 적어졌는지 생각해 봐.",
          "질문에 맞는 식을 골라.",
        ],
        reveal: sub ? `집에 가면 줄어드니까 빼. ${minus}.` : `더 오면 많아지니까 더해. ${plus}.`,
      };
    },
    story: (r, lv): Draft => {
      const sub = lv !== 1 && r() < 0.6;
      const a = int(r, 5, 9);
      const b = int(r, 11 - a, 9);
      const total = a + b;
      const ans = sub ? a : total;
      const extra = lv === 3 ? ` 연필은 ${int(r, 2, 5)}자루 있어.` : "";
      return {
        format: "story",
        say: sub
          ? `자룡이는 색종이 ${total}장을 가지고 있었는데, 종이접기에 ${b}장을 썼어.${extra} 남은 색종이는 몇 장일까?`
          : `자룡이는 색종이 ${a}장을 가지고 있었는데, 선생님이 ${b}장을 더 주셨어.${extra} 색종이는 모두 몇 장일까?`,
        text: sub ? `색종이 ${total}장, ${b}장을 썼어. 남은 것은?` : `색종이 ${a}장, ${b}장을 더 받았어. 모두 몇 장?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 1, 18) : null,
        answer: String(ans),
        traps: sub ? { [String(total + b)]: "2-4-3:a", [String(20 - a)]: "2-4-2:a" } : { [String(total - 1)]: "2-4-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 색종이가 많아졌어, 적어졌어?",
          sub ? "쓰면 줄어드니까 빼." : "받으면 많아지니까 더해.",
          sub ? "먼저 낱개만큼 빼서 10을 만들고, 남은 만큼 더 빼." : `${a}에 몇을 더하면 10이 되는지 생각하고, 10을 먼저 만들어.`,
          extra ? "연필은 색종이와 상관없어. 색종이 수만 계산해." : "계산한 답이 정답이야.",
        ],
        reveal: sub ? `${total} ${MINUS} ${b} = ${a}. 남은 색종이는 ${a}장이야.` : `${a} + ${b} = ${total}. 색종이는 모두 ${total}장이야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "이야기 문제에서 더할지 뺄지 어떻게 정할까?",
          text: "더할지 뺄지 어떻게 정할까?",
          good: "무엇을 묻는지 듣고 정해요",
          bad: "나온 수를 모두 더해요",
          trap: "2-4-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. '남은 것'을 묻는데 더하면 맞을까?",
            "질문이 '모두'인지, '남은'인지에 따라 식이 달라.",
            "이야기 마지막 질문을 다시 떠올려 봐.",
            "질문을 듣는 방법을 골라.",
          ],
          reveal: "무엇을 묻는지에 따라 더할지 뺄지가 정해져. 수만 보고 더하면 안 돼.",
        }),
      (r) => {
        const o = int(r, 1, 5);
        const n = 10 + o;
        const b = int(r, o + 1, 9);
        return mistake(r, {
          scene: null,
          intro: `"풍선 ${n}개 중 ${b}개가 터졌어. 남은 풍선은?" 자룡이가 풀었어.`,
          right: `"터지면 줄어드니까 ${n} ${MINUS} ${b}, ${josa(n - b, "이야", "야")}."`,
          wrong: `"수가 두 개니까 더해서 ${josa(n + b, "이야", "야")}."`,
          check: "풍선이 많아지는지 적어지는지 생각해 봐.",
          revealRight: `터지면 줄어들어. ${n} ${MINUS} ${b} = ${n - b}. 자룡이 말이 맞아.`,
          revealWrong: `터지면 줄어드니까 빼야 해. ${n} ${MINUS} ${b} = ${n - b}.`,
        });
      },
    ],
  },

  // ── 2-5-1 반복 규칙 (오개념 a 마지막 하나만 보고 다음을 정함) ──
  "2-5-1": {
    calc: (r, lv): Draft => {
      const unit = pick(r, lv === 1 ? UNITS_AB : UNITS_3);
      const shownLen = unit.length * 2 + (lv === 3 ? int(r, 0, unit.length - 1) : unit.length - 1);
      const shown = Array.from({ length: shownLen }, (_, i) => unit[i % unit.length]);
      const answer = unit[shownLen % unit.length];
      const last = shown[shown.length - 1];
      return {
        format: "choose",
        say: "규칙에 따라 늘어놓았어. 다음에 올 모양은 무엇일까?",
        text: "다음에 올 모양은?",
        scene: { kind: "pattern", seq: shown },
        choices: SHAPES3,
        answer,
        traps: last !== answer ? { [last]: "2-5-1:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 처음부터 다시 볼까? 마지막 모양만 보면 안 돼.",
          "되풀이되는 묶음을 찾아봐. 처음 몇 개가 다시 나오는지 봐.",
          "묶음을 손가락으로 끊어 가며 읽어 봐. 마지막 묶음은 어디까지 왔을까?",
          "마지막 묶음에서 빠진 모양을 골라.",
        ],
        reveal: `${symbols(unit)} 묶음이 되풀이돼. 그래서 다음은 ${SYMBOL[answer]}야.`,
      };
    },
    story: (r, lv): Draft => {
      const colors = shuffled(r, ["빨강", "파랑", "노랑"]);
      const [c0, c1, c2] = colors;
      const unit = lv === 1 ? [c0, c1] : pick(r, [[c0, c1, c1], [c0, c0, c1], [c0, c1, c2]]);
      const shownLen = unit.length * 2 + (lv === 3 ? int(r, 0, unit.length - 1) : unit.length - 1);
      const shown = Array.from({ length: shownLen }, (_, i) => unit[i % unit.length]);
      const answer = unit[shownLen % unit.length];
      const last = shown[shown.length - 1];
      return {
        format: "story",
        say: `자룡이가 규칙에 따라 구슬을 꿰고 있어. ${shown.join(", ")}. 다음에 꿸 구슬은 무슨 색일까?`,
        text: `${shown.join(", ")}, 다음은?`,
        scene: null,
        choices: colors,
        answer,
        traps: last !== answer ? { [last]: "2-5-1:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 처음부터 다시 들어 볼까? 마지막 색만 들으면 안 돼.",
          "되풀이되는 묶음을 찾아봐.",
          "묶음씩 끊어서 말해 봐. 마지막 묶음은 어디까지 왔을까?",
          "마지막 묶음에서 빠진 색을 골라.",
        ],
        reveal: `${unit.join(", ")} 묶음이 되풀이돼. 그래서 다음은 ${josa(answer, "이야", "야")}.`,
      };
    },
    think: [
      (r) => {
        const unit = pick(r, UNITS_3);
        return strategy(r, {
          scene: { kind: "pattern", seq: [...unit, ...unit, ...unit.slice(0, 2)] },
          say: "다음에 올 모양을 알려면 어떻게 해야 할까?",
          text: "다음 모양을 알려면?",
          good: "되풀이되는 묶음을 찾아요",
          bad: "마지막 모양만 봐요",
          trap: "2-5-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 마지막 모양이 같아도 다음은 다를 수 있어.",
            "규칙은 묶음이 되풀이되는 거야.",
            "처음 몇 개가 다시 나오는지 찾아봐.",
            "묶음을 찾는 방법을 골라.",
          ],
          reveal: `${symbols(unit)}처럼 되풀이되는 묶음을 찾으면 다음을 알 수 있어.`,
        });
      },
      (r) => {
        const unit = pick(r, UNITS_3.filter((u) => u[1] !== u[2]));
        const shown = [...unit, ...unit, unit[0], unit[1]];
        const answer = unit[2];
        return mistake(r, {
          scene: { kind: "pattern", seq: shown },
          intro: "자룡이가 다음 모양을 말했어.",
          right: `"${symbols(unit)} 묶음이 되풀이되니까 다음은 ${SYMBOL[answer]}야."`,
          wrong: `"마지막이 ${SYMBOL[unit[1]]}니까 다음도 ${SYMBOL[unit[1]]}야."`,
          check: "되풀이되는 묶음을 찾아서 확인해 봐.",
          revealRight: `${symbols(unit)} 묶음이 되풀이돼. 다음은 ${SYMBOL[answer]}. 자룡이 말이 맞아.`,
          revealWrong: `묶음은 ${symbols(unit)}야. 마지막 묶음에서 빠진 ${SYMBOL[answer]}가 다음이야.`,
        });
      },
    ],
  },

  // ── 2-5-2 규칙을 만들고 여러 방법으로 나타낸다 (오개념 없음) ──
  "2-5-2": {
    calc: (r, lv): Draft => {
      const unit = pick(r, lv === 1 ? UNITS_AB : UNITS_3.filter((u) => new Set(u).size === 2));
      const seq = [...unit, ...unit];
      const s = sound(unit);
      const right = [...s, ...s].join(" ");
      const swapped = [...swapSound(s), ...swapSound(s)].join(" ");
      const third = unit.length === 2 ? "짝 짝 쿵 쿵" : [...s.slice().reverse(), ...s.slice().reverse()].join(" ");
      return {
        format: "choose",
        say: "모양 규칙을 소리로 바꾸려고 해. 처음 나온 모양은 '짝', 다른 모양은 '쿵'이야. 어떻게 소리 낼까?",
        text: "처음 모양은 '짝', 다른 모양은 '쿵'. 어떻게 소리 낼까?",
        scene: { kind: "number_sentence", text: seq.map((x) => SYMBOL[x]).join(" ") }, // 소리 문제라 다음 칸(?)이 없는 기호 줄로
        choices: shuffled(r, [right, swapped, third]),
        answer: right,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 모양을 하나씩 다시 볼까?",
          "모양 하나에 소리 하나씩 짝지어 봐.",
          "처음 나온 모양이 나올 때마다 '짝', 다른 모양이 나올 때마다 '쿵'이야.",
          "모양 순서와 소리 순서가 똑같은 것을 골라.",
        ],
        reveal: `${symbols(seq)}를 소리로 바꾸면 '${right}'.`,
      };
    },
    story: (r, lv): Draft => {
      const unit = pick(r, lv === 1 ? [["손뼉", "발"]] : [["손뼉", "발", "발"], ["손뼉", "손뼉", "발"]]);
      const moves = [...unit, ...unit].join(", ");
      const sym = (u: string[]) => [...u, ...u].map((m) => (m === "손뼉" ? "○" : "△")).join("");
      const right = sym(unit);
      const swapped = sym(unit.map((m) => (m === "손뼉" ? "발" : "손뼉")));
      const third = unit.length === 2 ? "○○△△" : sym(unit.slice().reverse());
      return {
        format: "story",
        say: `자룡이가 몸으로 규칙을 만들었어. ${moves}. 손뼉은 ○, 발 구르기는 △로 나타내면 어떻게 될까?`,
        text: `${moves} → 손뼉 ○, 발 △. 어떻게 나타낼까?`,
        scene: null,
        choices: shuffled(r, [right, swapped, third]),
        answer: right,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 몸짓을 하나씩 다시 들어 볼까?",
          "몸짓 하나에 모양 하나씩 바꿔 봐.",
          "손뼉이 나올 때마다 ○, 발 구르기가 나올 때마다 △야.",
          "몸짓 순서와 모양 순서가 똑같은 것을 골라.",
        ],
        reveal: `손뼉을 ○, 발 구르기를 △로 바꾸면 ${right}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "number_sentence", text: "○ △ ○ △" },
          say: "○△○△ 규칙과 '짝 쿵 짝 쿵' 소리는 같은 규칙이야. 왜 그럴까?",
          text: "○△○△와 '짝 쿵 짝 쿵', 같은 규칙인 까닭은?",
          good: "두 개짜리 묶음이 되풀이되는 것이 같아요",
          bad: "둘 다 소리가 나서요",
          trap: null,
          hints: [
            "괜찮아, 다시 생각해 보자. 모양은 소리가 나지 않지?",
            "규칙이 같다는 건 되풀이되는 모습이 같다는 뜻이야.",
            "두 규칙에서 되풀이되는 묶음이 몇 개짜리인지 세어 봐.",
            "되풀이되는 모습으로 말하는 것을 골라.",
          ],
          reveal: "○△와 '짝 쿵'처럼 두 개짜리 묶음이 되풀이되는 모습이 같아서 같은 규칙이야.",
        }),
      (r) => {
        const unit = pick(r, [["circle", "circle", "triangle"], ["square", "triangle", "triangle"]] as ShapeKind[][]);
        const right = sound(unit).join(" ");
        const wrong = sound(unit).reverse().join(" ");
        return mistake(r, {
          scene: { kind: "number_sentence", text: [...unit, ...unit].map((x) => SYMBOL[x]).join(" ") },
          intro: "자룡이가 모양 규칙의 한 묶음을 소리로 바꿨어. 처음 나온 모양은 '짝', 다른 모양은 '쿵'이야.",
          right: `"${right}."`,
          wrong: `"${wrong}."`,
          check: "모양 하나에 소리 하나씩 차례대로 맞춰 봐.",
          revealRight: `${symbols(unit)} 묶음은 '${right}'. 자룡이 말이 맞아.`,
          revealWrong: `${symbols(unit)} 묶음을 차례대로 바꾸면 '${right}'야. 순서가 바뀌었어.`,
        });
      },
    ],
  },

  // ── 2-5-3 수 배열·수 배열표 규칙 (오개념 a 가로 규칙만 보고 세로를 못 봄) ──
  "2-5-3": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const n = int(r, 31, 79);
        const down = r() < 0.7;
        const ans = down ? n + 10 : n - 10;
        return {
          format: "number",
          say: `수 배열표에서 ${n} 바로 ${down ? "아래" : "위"} 칸의 수는 무엇일까?`,
          text: `수 배열표: ${n} 바로 ${down ? "아래" : "위"} 칸은?`,
          scene: { kind: "number_sentence", text: down ? `${n} ↓ □` : `□ ↑ ${n}` },
          choices: null,
          answer: String(ans),
          traps: { [String(down ? n + 1 : n - 1)]: "2-5-3:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 수 배열표를 떠올려 볼까? 한 줄에 10칸이야.",
            "옆으로 한 칸 가면 1씩, 위아래로 한 칸 가면 10씩 달라져.",
            `${down ? "아래로 가면 커지고" : "위로 가면 작아지고"}, 낱개 자리는 그대로야.`,
            "묶음 자리만 하나 바뀐 수를 써.",
          ],
          reveal: `위아래로 한 칸이면 10씩 달라져. ${n}의 ${down ? "아래" : "위"} 칸은 ${josa(ans, "이야", "야")}.`,
        };
      }
      const step = pick(r, lv === 1 ? [2, 5, 10] : [3, 4, 5, 10]);
      const desc = lv === 2 && r() < 0.4;
      const start = desc ? int(r, 50, 90) : int(r, 1, 40);
      const seq = [0, 1, 2, 3].map((i) => (desc ? start - step * i : start + step * i));
      const ans = desc ? start - step * 4 : start + step * 4;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `규칙에 따라 수를 늘어놓았어. ${seq.join(", ")}, 다음 수는 무엇일까?`,
        text: `${seq.join(", ")}, □`,
        scene: { kind: "number_sentence", text: `${seq.join(", ")}, □` },
        choices: lv === 1 ? numChoices(r, ans, [seq[3] + 1, ans + step], 0, 100) : null,
        answer: String(ans),
        traps: { [String(desc ? seq[3] - 1 : seq[3] + 1)]: "2-5-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 수를 다시 볼까? 이웃한 두 수가 얼마나 차이 나는지 봐.",
          `${josa(seq[0], "과", "와")} ${seq[1]}의 차이를 세어 봐. 다음 두 수도 같은지 봐.`,
          "늘 같은 만큼 커지거나 작아지는 게 규칙이야.",
          "마지막 수에서 그만큼 한 번 더 가면 돼.",
        ],
        reveal: `${step}씩 ${desc ? "작아지는" : "커지는"} 규칙이야. 그래서 다음은 ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const step = pick(r, lv === 1 ? [2, 5] : [3, 4, 5, 10]);
      const seq = [1, 2, 3, 4].map((i) => step * i);
      const ans = step * 5;
      return {
        format: "story",
        say: `자룡이가 날마다 동화책을 ${step}쪽씩 읽어. 읽은 쪽수를 모두 세면 ${seq.join(", ")}쪽이야. 다음 날까지 읽으면 모두 몇 쪽일까?`,
        text: `날마다 ${step}쪽: ${seq.join(", ")}, 다음 날은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [seq[3] + 1, ans + step], 0, 100) : null,
        answer: String(ans),
        traps: { [String(seq[3] + 1)]: "2-5-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 날마다 같은 쪽수만큼 늘어나.",
          "수가 얼마씩 커지는지 봐.",
          "마지막 수에서 그만큼 한 번 더 커지면 돼.",
          "커진 수가 답이야.",
        ],
        reveal: `${step}씩 커지는 규칙이야. ${seq[3]} 다음은 ${josa(ans, "이야", "야")}.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 21, 69);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${n} ↓ □` },
          say: "수 배열표에서 아래로 한 칸 내려가면 수가 어떻게 될까?",
          text: "수 배열표, 아래로 한 칸 가면?",
          good: "10 커져요",
          bad: "1 커져요",
          trap: "2-5-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 1 커지는 건 옆으로 갈 때야.",
            "수 배열표는 한 줄에 10칸이야.",
            "한 줄을 다 지나야 아래 칸에 닿아.",
            "한 줄의 칸 수만큼 커지는 것을 골라.",
          ],
          reveal: `수 배열표는 한 줄에 10칸이라서, 아래로 한 칸 가면 10 커져. ${n} 아래는 ${josa(n + 10, "이야", "야")}.`,
        });
      },
      (r) => {
        const step = pick(r, [3, 4, 5]);
        const seq = [1, 2, 3, 4].map((i) => step * i);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${seq.join(", ")}, □` },
          intro: "자룡이가 다음 수를 말했어.",
          right: `"${step}씩 커지니까 ${josa(step * 5, "이야", "야")}."`,
          wrong: `"1씩 커지니까 ${josa(seq[3] + 1, "이야", "야")}."`,
          check: "이웃한 두 수의 차이를 세어 봐.",
          revealRight: `${step}씩 커지는 규칙이야. ${seq[3]} 다음은 ${step * 5}. 자룡이 말이 맞아.`,
          revealWrong: `이웃한 수가 ${step}씩 차이 나. 그래서 다음은 ${josa(step * 5, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-6-1 두 자리 수 덧셈 (받아올림 없음) (오개념 a 자리를 무시하고 더함 (25+3=55)) ──
  "2-6-1": {
    calc: (r, lv): Draft => {
      const t1 = int(r, 1, 7);
      const o1 = int(r, 1, 7);
      const a = t1 * 10 + o1;
      const two = lv === 2;
      const b = two ? int(r, 1, 9 - t1) * 10 + int(r, 0, 9 - o1) : int(r, 1, 9 - o1);
      const [x, y] = lv === 3 ? [b, a] : [a, b];
      const sum = a + b;
      const slip = a + b * 10; // 25+3을 55로 (한 자리 수를 묶음에 더함)
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${x} 더하기 ${josa(y, "은", "는")} 얼마일까?`,
        text: `${x} + ${y} = □`,
        scene: lv === 1 ? { kind: "bundles", tens: t1, ones: o1 } : { kind: "number_sentence", text: `${x} + ${y}` },
        choices: lv === 1 ? numChoices(r, sum, [slip <= 99 ? slip : sum + 10, sum + 1], 10, 99) : null,
        answer: String(sum),
        traps: two ? {} : { [String(slip)]: "2-6-1:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 해 볼까? 묶음과 낱개를 나눠서 생각해.",
          "묶음은 묶음끼리, 낱개는 낱개끼리 더해.",
          two ? "앞자리끼리, 뒷자리끼리 따로 더해." : "한 자리 수는 낱개야. 두 자리 수의 낱개에만 더해.",
          "묶음 수는 앞자리, 낱개 수는 뒷자리에 써.",
        ],
        reveal: two
          ? `묶음끼리 ${t1} + ${Math.floor(b / 10)} = ${Math.floor(sum / 10)}, 낱개끼리 ${o1} + ${b % 10} = ${sum % 10}. 그래서 ${josa(sum, "이야", "야")}.`
          : `낱개끼리 ${o1} + ${b} = ${o1 + b}, 묶음은 ${t1}개 그대로야. 그래서 ${josa(sum, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 2, 6) * 10 + int(r, 1, 5);
      const b = lv === 1 ? int(r, 1, 9 - (a % 10)) : int(r, 1, 3) * 10 + int(r, 0, 9 - (a % 10));
      const thing = pick(r, ["밤", "도토리", "조개껍데기"]);
      return {
        format: "story",
        say: `자룡이는 ${josa(thing, "을", "를")} ${a}개 주웠고, 친구는 ${b}개 주웠어. 둘이 주운 ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `${thing} ${a}개와 ${b}개. 모두 몇 개?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, a + b, [a + b + 10, a + b + 1], 10, 99) : null,
        answer: String(a + b),
        traps: b < 10 ? { [String(a + b * 10)]: "2-6-1:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 모두 몇 개인지 물었으니 더해.",
          "묶음은 묶음끼리, 낱개는 낱개끼리 더해.",
          "앞자리끼리, 뒷자리끼리 따로 더해 봐.",
          "묶음 수는 앞자리, 낱개 수는 뒷자리에 써.",
        ],
        reveal: `${a} + ${b} = ${a + b}. ${josa(thing, "은", "는")} 모두 ${a + b}개야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 2, 5) * 10 + int(r, 1, 4);
        const b = int(r, 1, 3) * 10 + int(r, 1, 4);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          say: `${a} 더하기 ${josa(b, "을", "를")} 어떻게 계산할까?`,
          text: `${a} + ${b}, 어떻게 할까?`,
          good: "묶음은 묶음끼리, 낱개는 낱개끼리 더해요",
          bad: "보이는 숫자를 모두 더해요",
          trap: "2-6-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 앞자리 숫자는 묶음, 뒷자리 숫자는 낱개야.",
            "묶음과 낱개를 섞어서 더하면 안 돼.",
            "같은 자리끼리 더한다고 생각해 봐.",
            "자리를 지키는 방법을 골라.",
          ],
          reveal: `묶음끼리, 낱개끼리 더하면 ${a} + ${b} = ${a + b}. 숫자를 모두 더하면 자리가 섞여.`,
        });
      },
      (r) => {
        const a = int(r, 2, 6) * 10 + int(r, 1, 5);
        const b = int(r, 1, 9 - (a % 10));
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          intro: `자룡이가 ${a} + ${josa(b, "을", "를")} 풀었어.`,
          right: `"낱개끼리 ${a % 10} + ${b} = ${josa((a % 10) + b, "이니까", "니까")} ${josa(a + b, "이야", "야")}."`,
          wrong: `"앞자리에 ${josa(b, "을", "를")} 더해서 ${josa(a + b * 10, "이야", "야")}."`,
          check: `${josa(b, "이", "가")} 묶음인지 낱개인지 생각해 봐.`,
          revealRight: `${josa(b, "은", "는")} 낱개라서 낱개끼리 더해. ${a + b}. 자룡이 말이 맞아.`,
          revealWrong: `${josa(b, "은", "는")} 한 자리 수라서 낱개야. 낱개끼리 더하면 ${josa(a + b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-6-2 두 자리 수 뺄셈 (받아내림 없음) (오개념 a 자리를 맞추지 않고 뺌) ──
  "2-6-2": {
    calc: (r, lv): Draft => {
      const t1 = int(r, 3, 9);
      const o1 = int(r, 3, 9);
      const a = t1 * 10 + o1;
      const b = lv === 2 ? int(r, 1, t1 - 1) * 10 + int(r, 0, o1) : lv === 3 ? int(r, 1, t1 - 1) * 10 : int(r, 1, o1);
      const diff = a - b;
      const slip = lv === 3 ? a - b / 10 : a - b * 10; // 자리를 맞추지 않고 뺀 답
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${a} 빼기 ${josa(b, "은", "는")} 얼마일까?`,
        text: `${a} ${MINUS} ${b} = □`,
        scene: lv === 1 ? { kind: "bundles", tens: t1, ones: o1 } : { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
        choices: lv === 1 ? numChoices(r, diff, [slip >= 10 ? slip : diff - 10, diff + 1], 10, 99) : null,
        answer: String(diff),
        traps: lv !== 2 && slip >= 0 ? { [String(slip)]: "2-6-2:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 해 볼까? 묶음과 낱개를 나눠서 생각해.",
          "묶음은 묶음끼리, 낱개는 낱개끼리 빼.",
          lv === 3 ? "몇십은 낱개가 없어. 묶음끼리만 빼면 돼." : "빼는 수가 한 자리면 낱개에서만 빼.",
          "남은 묶음 수는 앞자리, 남은 낱개 수는 뒷자리에 써.",
        ],
        reveal: `묶음끼리, 낱개끼리 빼면 ${a} ${MINUS} ${b} = ${josa(diff, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const t1 = int(r, 3, 9);
      const o1 = int(r, 3, 9);
      const a = t1 * 10 + o1;
      const b = lv === 1 ? int(r, 1, o1) : int(r, 1, t1 - 1) * 10 + int(r, 0, o1);
      return {
        format: "story",
        say: `도서관에 동화책이 ${a}권 있었는데, ${b}권을 빌려 갔어. 남은 동화책은 몇 권일까?`,
        text: `동화책 ${a}권, ${b}권 빌려 감. 남은 것은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, a - b, [a - b + 1, a - b - 1], 10, 99) : null,
        answer: String(a - b),
        traps: { [String(a + b)]: "2-6-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 빌려 가면 줄어드니까 빼.",
          "묶음은 묶음끼리, 낱개는 낱개끼리 빼.",
          "앞자리끼리, 뒷자리끼리 따로 빼 봐.",
          "남은 묶음 수는 앞자리, 남은 낱개 수는 뒷자리에 써.",
        ],
        reveal: `${a} ${MINUS} ${b} = ${a - b}. 남은 동화책은 ${a - b}권이야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 5, 9) * 10 + int(r, 5, 9);
        const b = int(r, 1, 4);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
          say: `${a} 빼기 ${josa(b, "을", "를")} 할 때 ${josa(b, "은", "는")} 어느 자리에서 빼야 할까?`,
          text: `${a} ${MINUS} ${b}, ${josa(b, "은", "는")} 어느 자리에서 뺄까?`,
          good: "낱개 자리에서 빼요",
          bad: "묶음 자리에서 빼요",
          trap: "2-6-2:a",
          hints: [
            `괜찮아, 다시 생각해 보자. ${josa(b, "은", "는")} 한 자리 수야.`,
            "한 자리 수는 낱개만 있어.",
            "낱개는 낱개끼리 빼야 해.",
            "자리를 맞추는 방법을 골라.",
          ],
          reveal: `${josa(b, "은", "는")} 낱개라서 낱개 자리에서 빼. ${a} ${MINUS} ${b} = ${a - b}.`,
        });
      },
      (r) => {
        const a = int(r, 5, 9) * 10 + int(r, 5, 9);
        const b = int(r, 1, 4);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
          intro: `자룡이가 ${a} ${MINUS} ${josa(b, "을", "를")} 풀었어.`,
          right: `"낱개끼리 ${a % 10} ${MINUS} ${b} = ${josa((a % 10) - b, "이니까", "니까")} ${josa(a - b, "이야", "야")}."`,
          wrong: `"묶음에서 ${josa(b, "을", "를")} 빼서 ${josa(a - b * 10, "이야", "야")}."`,
          check: `${josa(b, "이", "가")} 묶음인지 낱개인지 생각해 봐.`,
          revealRight: `${josa(b, "은", "는")} 낱개라서 낱개끼리 빼. ${a - b}. 자룡이 말이 맞아.`,
          revealWrong: `${josa(b, "은", "는")} 한 자리 수라서 낱개야. 낱개끼리 빼면 ${josa(a - b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 2-6-3 두 자리 수 이야기 문제 (오개념 a 수만 보고 무조건 더함) ──
  "2-6-3": {
    calc: (r, lv): Draft => {
      const sub = r() < 0.5;
      const extra = lv === 3 ? ` 의자는 ${int(r, 2, 9)}개 있어.` : "";
      const hints: Hints = [
        "괜찮아, 이야기를 다시 들어 볼까? 마지막에 무엇을 묻는지 잘 들어.",
        "'모두'를 물으면 더하고, '남은'을 물으면 빼.",
        extra ? "의자는 묻지 않았어. 학생 수만 생각해." : "학생이 많아졌는지 적어졌는지 생각해 봐.",
        "질문에 맞는 식을 골라.",
      ];
      if (sub) {
        const { a, b } = subNoBorrow(r);
        const minus = `${a} ${MINUS} ${b}`;
        const plus = `${a} + ${b}`;
        return {
          format: "choose",
          say: `강당에 학생이 ${a}명 있었는데, ${b}명이 교실로 갔어.${extra} 강당에 남은 학생은 몇 명일까? 알맞은 식을 골라 줘.`,
          text: `학생 ${a}명, ${b}명이 갔어. 남은 학생 수를 구하는 식은?`,
          scene: null,
          choices: shuffled(r, [minus, plus]),
          answer: minus,
          traps: { [plus]: "2-6-3:a" },
          fastSeconds: FAST_STORY,
          hints,
          reveal: `교실로 가면 줄어드니까 빼. ${minus}.`,
        };
      }
      const { start, b } = addNoCarry(r);
      const plus = `${start} + ${b}`;
      const minus = `${start} ${MINUS} ${b}`;
      return {
        format: "choose",
        say: `강당에 학생이 ${start}명 있었는데, ${b}명이 더 왔어.${extra} 학생은 모두 몇 명일까? 알맞은 식을 골라 줘.`,
        text: `학생 ${start}명, ${b}명이 왔어. 모두 몇 명인지 구하는 식은?`,
        scene: null,
        choices: shuffled(r, [plus, minus]),
        answer: plus,
        traps: {},
        fastSeconds: FAST_STORY,
        hints,
        reveal: `더 오면 많아지니까 더해. ${plus}.`,
      };
    },
    story: (r, lv): Draft => {
      const sub = lv !== 1 && r() < 0.6;
      const extra = lv === 3 ? ` 지우개는 ${int(r, 2, 9)}개 있어.` : "";
      const { a, b: bs } = subNoBorrow(r);
      const { start, b: ba } = addNoCarry(r);
      const ans = sub ? a - bs : start + ba;
      return {
        format: "story",
        say: sub
          ? `문구점에 연필이 ${a}자루 있었는데, ${bs}자루가 팔렸어.${extra} 남은 연필은 몇 자루일까?`
          : `문구점에 연필이 ${start}자루 있었는데, ${ba}자루를 더 들여왔어.${extra} 연필은 모두 몇 자루일까?`,
        text: sub ? `연필 ${a}자루, ${bs}자루 팔림. 남은 것은?` : `연필 ${start}자루, ${ba}자루 더. 모두 몇 자루?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 10, ans + 1], 10, 99) : null,
        answer: String(ans),
        traps: sub ? { [String(a + bs)]: "2-6-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 연필이 많아졌어, 적어졌어?",
          sub ? "팔리면 줄어드니까 빼." : "들여오면 많아지니까 더해.",
          "묶음은 묶음끼리, 낱개는 낱개끼리 계산해.",
          extra ? "지우개는 연필과 상관없어. 연필 수만 계산해." : "계산한 답을 써.",
        ],
        reveal: sub ? `${a} ${MINUS} ${bs} = ${ans}. 남은 연필은 ${ans}자루야.` : `${start} + ${ba} = ${ans}. 연필은 모두 ${ans}자루야.`,
      };
    },
    think: [
      (r) => {
        // 틀린 답(더한 값)도 100을 넘지 않게
        const a = int(r, 4, 6) * 10 + int(r, 4, 9);
        const b = int(r, 1, 2) * 10 + int(r, 0, 3);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
          say: `${a} ${MINUS} ${josa(b, "을", "를")} 계산했더니 답이 ${josa(a + b, "이", "가")} 나왔어. 답이 맞는지 어떻게 알 수 있을까?`,
          text: `${a} ${MINUS} ${b}의 답이 ${a + b}? 맞을까?`,
          good: `빼면 ${a}보다 작아져야 해서 틀렸어요`,
          bad: "수가 크니까 맞아요",
          trap: "2-6-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 빼면 처음 수보다 커질까, 작아질까?",
            "빼기의 답은 처음 수보다 작아야 해.",
            `답이 ${a}보다 큰지 작은지 봐.`,
            "어림으로 확인하는 방법을 골라.",
          ],
          reveal: `빼면 처음 수보다 작아져. ${josa(a + b, "은", "는")} ${a}보다 커서 틀린 답이야. 바른 답은 ${josa(a - b, "이야", "야")}.`,
        });
      },
      (r) => {
        const { start, b } = addNoCarry(r);
        const fruit = int(r, 2, 9);
        return mistake(r, {
          scene: null,
          intro: `"줄넘기를 어제 ${start}번, 오늘 ${b}번 했어. 사과는 ${fruit}개 먹었어. 줄넘기를 모두 몇 번 했을까?" 자룡이가 풀었어.`,
          right: `"줄넘기만 더해서 ${start} + ${b} = ${josa(start + b, "이야", "야")}."`,
          wrong: `"나온 수를 모두 더해서 ${josa(start + b + fruit, "이야", "야")}."`,
          check: "질문이 무엇을 묻는지, 필요 없는 수는 없는지 봐.",
          revealRight: `사과는 줄넘기와 상관없어. ${start} + ${b} = ${start + b}. 자룡이 말이 맞아.`,
          revealWrong: `사과 수는 묻지 않았어. 줄넘기만 더하면 ${start} + ${b} = ${josa(start + b, "이야", "야")}.`,
        });
      },
    ],
  },
};
