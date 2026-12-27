/**
 * 수업 퀴즈 문제 틀: 3단계(2학년 1학기) 3단원 (9-6). 받아올림·받아내림 있는 덧셈과 뺄셈.
 * 규칙은 items.ts 머리말과 같다. 수 한계는 200 (합이 세 자리인 덧셈까지).
 */

import { josa, type Rand } from "./diagnosis";
import { FAST_MANIPULATE, FAST_STORY, byLevel, int, mistake, numChoices, pick, shuffled, strategy, type Bank, type Draft, type Hints } from "./item-kit";

const MINUS = "−";
const T = (n: number) => Math.floor(n / 10) % 10;
const O = (n: number) => n % 10;

/** 받아올림 있는 덧셈 (합 < 100). two = 두 자리 + 두 자리 */
function carryAdd(r: Rand, two: boolean): [number, number] {
  const oa = int(r, 3, 9);
  const ob = int(r, 10 - oa, 9);
  const ta = int(r, 1, two ? 6 : 8);
  const tb = two ? int(r, 1, 8 - ta) : 0;
  return [ta * 10 + oa, tb * 10 + ob];
}
/** 받아내림 있는 뺄셈. two = 두 자리 − 두 자리 */
function borrowSub(r: Rand, two: boolean): [number, number] {
  const oa = int(r, 0, 7);
  const ob = int(r, oa + 1, 9);
  const ta = int(r, two ? 3 : 2, 9);
  const tb = two ? int(r, 1, ta - 2) : 0; // 답이 두 자리가 되게
  return [ta * 10 + oa, tb * 10 + ob];
}
/** 받아올린 1을 빠뜨린 답, 낱개 합을 그대로 붙인 답 */
const addSlips = (a: number, b: number) => ({ drop: a + b - 10, glue: Number(`${T(a) + T(b)}${O(a) + O(b)}`) });
/** 일의 자리에서 큰 수에서 작은 수를 뺀 답, 십의 자리를 줄이지 않은 답 */
const subSlips = (a: number, b: number) => ({ flip: (T(a) - T(b)) * 10 + (O(b) - O(a)), keep: a - b + 10 });

/** 십의 자리에서 받아올려 합이 세 자리. ones = 일의 자리에서도 받아올림 */
function hundredAdd(r: Rand, ones: boolean): [number, number] {
  const ta = int(r, 5, 9);
  const tb = int(r, ones ? 9 - ta : 10 - ta, 9);
  const oa = ones ? int(r, 3, 9) : int(r, 0, 4);
  const ob = ones ? int(r, 10 - oa, 9) : int(r, 0, 9 - oa);
  return [ta * 10 + oa, Math.max(tb, 1) * 10 + ob];
}

const addHints = (what: string): Hints => [
  `괜찮아, ${what} 다시 해 볼까? 일의 자리부터 더해.`,
  "일의 자리끼리 더해서 10이 넘으면, 10은 십의 자리로 받아올려.",
  "받아올린 1을 십의 자리 숫자들과 함께 더해.",
  "일의 자리에는 10을 빼고 남은 수만 써.",
];
const subHints = (what: string): Hints => [
  `괜찮아, ${what} 다시 해 볼까? 일의 자리부터 빼.`,
  "일의 자리에서 뺄 수 없으면 십의 자리에서 10을 받아내려.",
  "받아내린 10과 일의 자리 수를 합친 수에서 빼.",
  "받아내렸으니 십의 자리 숫자도 하나 작아져.",
];

export const BANK_3B: Record<string, Bank> = {
  // ── 3-3-1 받아올림 있는 두 자리 수 덧셈 (오개념 a 받아올린 1을 빠뜨림, b 낱개 합을 그대로 붙여 씀) ──
  "3-3-1": {
    calc: (r, lv): Draft => {
      const [a, b] = carryAdd(r, lv !== 1);
      const [x, y] = lv === 3 && r() < 0.5 ? [b, a] : [a, b];
      const sum = a + b;
      const { drop, glue } = addSlips(a, b);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${x} 더하기 ${josa(y, "은", "는")} 얼마일까?`,
        text: `${x} + ${y} = □`,
        scene: { kind: "number_sentence", text: `${x} + ${y}` },
        choices: lv === 1 ? numChoices(r, sum, [drop, sum + 1], 10, 99) : null,
        answer: String(sum),
        traps: { [String(drop)]: "3-3-1:a", [String(glue)]: "3-3-1:b" },
        fastSeconds: FAST_MANIPULATE,
        hints: addHints("일의 자리부터"),
        reveal: `일의 자리 ${O(a)} + ${O(b)} = ${O(a) + O(b)}, 1을 받아올려. 십의 자리 ${T(a)} + ${T(b)} + 1 = ${T(a) + T(b) + 1}. 그래서 ${josa(sum, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const [a, b] = carryAdd(r, lv !== 1);
      const thing = pick(r, ["구슬", "딱지", "스티커"]);
      const { drop, glue } = addSlips(a, b);
      return {
        format: "story",
        say: `자룡이는 ${josa(thing, "을", "를")} ${a}개 가지고 있었는데, ${b}개를 더 받았어. 자룡이의 ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `${thing} ${a}개, ${b}개 더. 모두?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, a + b, [drop, a + b + 1], 10, 99) : null,
        answer: String(a + b),
        traps: { [String(drop)]: "3-3-1:a", [String(glue)]: "3-3-1:b" },
        fastSeconds: FAST_STORY,
        hints: addHints("이야기를 듣고"),
        reveal: `${a} + ${b} = ${a + b}. 모두 ${a + b}개야.`,
      };
    },
    think: [
      (r) => {
        const [a, b] = carryAdd(r, true);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          say: `${a} + ${josa(b, "을", "를")} 할 때 일의 자리 합이 10을 넘으면 어떻게 할까?`,
          text: "일의 자리 합이 10을 넘으면?",
          good: "10을 십의 자리로 받아올려요",
          bad: "일의 자리 합을 그대로 써요",
          trap: "3-3-1:b",
          hints: [
            "괜찮아, 다시 생각해 보자. 한 자리에는 숫자를 하나만 쓸 수 있어.",
            "낱개 10개는 묶음 1개와 같아.",
            "묶음이 된 10은 십의 자리로 보내.",
            "받아올리는 방법을 골라.",
          ],
          reveal: `일의 자리 ${O(a)} + ${O(b)} = ${O(a) + O(b)}에서 10은 십의 자리로 받아올리고 ${O(a + b)}만 써. 답은 ${josa(a + b, "이야", "야")}.`,
        });
      },
      (r) => {
        const [a, b] = carryAdd(r, true);
        const { drop } = addSlips(a, b);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          intro: `자룡이가 ${a} + ${josa(b, "을", "를")} 풀었어.`,
          right: `"받아올린 1까지 더해서 ${josa(a + b, "이야", "야")}."`,
          wrong: `"일의 자리 ${O(a + b)}, 십의 자리 ${josa(T(a) + T(b), "이니까", "니까")} ${josa(drop, "이야", "야")}."`,
          check: "받아올린 1을 십의 자리에 더했는지 봐.",
          revealRight: `${a} + ${b} = ${a + b}. 자룡이 말이 맞아.`,
          revealWrong: `받아올린 1을 빠뜨렸어. 십의 자리는 ${T(a)} + ${T(b)} + 1 = ${josa(T(a) + T(b) + 1, "이라서", "라서")} ${josa(a + b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-3-2 합이 세 자리 수인 덧셈 (오개념 a 백의 자리를 쓰지 않음 (85+47=32)) ──
  "3-3-2": {
    calc: (r, lv): Draft => {
      const [a, b] = hundredAdd(r, lv !== 1);
      const sum = a + b;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${a} 더하기 ${josa(b, "은", "는")} 얼마일까?`,
        text: `${a} + ${b} = □`,
        scene: { kind: "number_sentence", text: `${a} + ${b}` },
        choices: lv === 1 ? numChoices(r, sum, [sum - 100 >= 10 ? sum - 100 : sum + 10, sum + 1], 10, 200) : null,
        answer: String(sum),
        traps: sum - 100 >= 0 ? { [String(sum - 100)]: "3-3-2:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 해 볼까? 일의 자리부터 차례로 더해.",
          "일의 자리 합이 10을 넘으면 십의 자리로 받아올려.",
          "십의 자리 합이 10을 넘으면 백의 자리로 받아올려.",
          "받아올린 수는 백의 자리에 써서 세 자리 수로 나타내.",
        ],
        reveal: `십의 자리 합이 10을 넘어서 백의 자리에 1을 써. ${a} + ${b} = ${josa(sum, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const [a, b] = hundredAdd(r, lv !== 1);
      const sum = a + b;
      return {
        format: "story",
        say: `자룡이가 줄넘기를 어제 ${a}번, 오늘 ${b}번 했어. 이틀 동안 모두 몇 번 했을까?`,
        text: `어제 ${a}번, 오늘 ${b}번. 모두?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, sum, [sum - 100 >= 10 ? sum - 100 : sum + 10, sum + 1], 10, 200) : null,
        answer: String(sum),
        traps: { [String(sum - 100)]: "3-3-2:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 모두 몇 번인지 물었으니 더해.",
          "일의 자리부터 차례로 더해.",
          "십의 자리 합이 10을 넘으면 백의 자리로 받아올려.",
          "세 자리 수로 써.",
        ],
        reveal: `${a} + ${b} = ${sum}. 모두 ${sum}번이야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "number_sentence", text: "85 + 47" },
          say: "십의 자리끼리 더했더니 10이 넘었어. 어떻게 할까?",
          text: "십의 자리 합이 10을 넘으면?",
          good: "백의 자리로 받아올려 1을 써요",
          bad: "넘는 것은 버리고 써요",
          trap: "3-3-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 버리면 수가 작아지지 않을까?",
            "십 모형 10개는 백 모형 1개와 같아.",
            "백 모형이 생기면 백의 자리에 써야 해.",
            "받아올리는 방법을 골라.",
          ],
          reveal: "십 모형 10개는 백 모형 1개야. 그래서 백의 자리에 1을 써. 85 + 47 = 132.",
        }),
      (r) => {
        const [a, b] = hundredAdd(r, true);
        const sum = a + b;
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b}` },
          intro: `자룡이가 ${a} + ${josa(b, "을", "를")} 풀었어.`,
          right: `"백의 자리까지 써서 ${josa(sum, "이야", "야")}."`,
          wrong: `"${josa(sum - 100, "이야", "야")}."`,
          check: "두 자리 수 두 개를 더했는데 처음 수보다 작아졌는지 봐.",
          revealRight: `${a} + ${b} = ${sum}. 자룡이 말이 맞아.`,
          revealWrong: `더했는데 ${a}보다 작아질 수는 없어. 백의 자리 1을 빠뜨렸어. 답은 ${josa(sum, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-3-3 받아내림 있는 두 자리 수 뺄셈 (오개념 a 일의 자리에서 큰 수에서 작은 수를 뺌, b 받아내린 뒤 십의 자리를 줄이지 않음) ──
  "3-3-3": {
    calc: (r, lv): Draft => {
      const [a, b] = borrowSub(r, lv !== 1);
      const { flip, keep } = subSlips(a, b);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${a} 빼기 ${josa(b, "은", "는")} 얼마일까?`,
        text: `${a} ${MINUS} ${b} = □`,
        scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
        choices: lv === 1 ? numChoices(r, a - b, [keep, flip], 1, 99) : null,
        answer: String(a - b),
        traps: { [String(flip)]: "3-3-3:a", [String(keep)]: "3-3-3:b" },
        fastSeconds: FAST_MANIPULATE,
        hints: subHints("일의 자리부터"),
        reveal: `일의 자리에서 10을 받아내려 ${10 + O(a)} ${MINUS} ${O(b)} = ${10 + O(a) - O(b)}. 십의 자리 ${T(a) - 1} ${MINUS} ${T(b)} = ${T(a) - 1 - T(b)}. 그래서 ${josa(a - b, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const [a, b] = borrowSub(r, lv !== 1);
      const { flip, keep } = subSlips(a, b);
      const thing = pick(r, ["사탕", "구슬", "딱지"]);
      return {
        format: "story",
        say: `${josa(thing, "이", "가")} ${a}개 있었는데, 친구들에게 ${b}개를 나눠 줬어. 남은 ${josa(thing, "은", "는")} 몇 개일까?`,
        text: `${thing} ${a}개, ${b}개를 줬어. 남은 것은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, a - b, [keep, flip], 1, 99) : null,
        answer: String(a - b),
        traps: { [String(flip)]: "3-3-3:a", [String(keep)]: "3-3-3:b" },
        fastSeconds: FAST_STORY,
        hints: subHints("이야기를 듣고"),
        reveal: `${a} ${MINUS} ${b} = ${a - b}. 남은 ${josa(thing, "은", "는")} ${a - b}개야.`,
      };
    },
    think: [
      (r) => {
        const [a, b] = borrowSub(r, true);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
          say: `${a} ${MINUS} ${josa(b, "을", "를")} 할 때 일의 자리 ${O(a)}에서 ${josa(O(b), "을", "를")} 뺄 수 없어. 어떻게 할까?`,
          text: `${O(a)}에서 ${josa(O(b), "을", "를")} 뺄 수 없으면?`,
          good: `십의 자리에서 10을 받아내려 ${10 + O(a)}에서 빼요`,
          bad: `${O(b)}에서 ${josa(O(a), "을", "를")} 빼요`,
          trap: "3-3-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 빼는 수와 빼지는 수를 바꾸면 안 돼.",
            "묶음 1개를 풀면 낱개 10개가 돼.",
            "십의 자리에서 10을 받아내리면 일의 자리가 커져.",
            "받아내리는 방법을 골라.",
          ],
          reveal: `십의 자리에서 10을 받아내려 ${10 + O(a)} ${MINUS} ${O(b)} = ${10 + O(a) - O(b)}. 십의 자리는 1 줄어. 답은 ${josa(a - b, "이야", "야")}.`,
        });
      },
      (r) => {
        const [a, b] = borrowSub(r, true);
        const { keep } = subSlips(a, b);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b}` },
          intro: `자룡이가 ${a} ${MINUS} ${josa(b, "을", "를")} 받아내림해서 풀었어.`,
          right: `"${10 + O(a)} ${MINUS} ${O(b)} = ${josa(10 + O(a) - O(b), "이고", "고")}, 십의 자리는 ${T(a) - 1} ${MINUS} ${josa(T(b), "이니까", "니까")} ${josa(a - b, "이야", "야")}."`,
          wrong: `"${10 + O(a)} ${MINUS} ${O(b)} = ${josa(10 + O(a) - O(b), "이고", "고")}, 십의 자리는 ${T(a)} ${MINUS} ${josa(T(b), "이니까", "니까")} ${josa(keep, "이야", "야")}."`,
          check: "받아내린 뒤 십의 자리 숫자를 1 줄였는지 봐.",
          revealRight: `${a} ${MINUS} ${b} = ${a - b}. 자룡이 말이 맞아.`,
          revealWrong: `10을 받아내렸으니 십의 자리는 ${josa(T(a) - 1, "이", "가")} 돼. 답은 ${josa(a - b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-3-4 여러 가지 방법 (오개념 a 늘 한 가지 방법(하나씩 세기)만 씀) ──
  "3-3-4": {
    calc: (r, lv): Draft => {
      const t = int(r, 1, 6);
      const near = t * 10 + pick(r, [8, 9]);
      const round = (t + 1) * 10;
      const gap = round - near;
      if (lv === 3) {
        const c = int(r, round + 11, 99);
        return {
          format: "number",
          say: `${c} ${MINUS} ${josa(near, "을", "를")} ${c} ${MINUS} ${josa(round, "으로", "로")} 바꿔 계산했어. ${c} ${MINUS} ${round} = ${c - round}. 바른 답을 구하려면 얼마를 더해야 할까?`,
          text: `${c} ${MINUS} ${near} = ${c} ${MINUS} ${round} + □`,
          scene: { kind: "number_sentence", text: `${c} ${MINUS} ${near} = ${c} ${MINUS} ${round} + □` },
          choices: null,
          answer: String(gap),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            `괜찮아, 다시 생각해 보자. ${josa(near, "을", "를")} 빼야 하는데 ${josa(round, "을", "를")} 뺐어.`,
            "더 많이 뺐으면 많이 뺀 만큼 되돌려 줘야 해.",
            `${josa(round, "과", "와")} ${near}의 차이를 생각해 봐.`,
            "그 차이만큼 더하면 돼.",
          ],
          reveal: `${josa(round, "은", "는")} ${near}보다 ${gap} 커. ${gap}만큼 더 뺐으니 ${josa(gap, "을", "를")} 더해. ${c - round} + ${gap} = ${c - near}.`,
        };
      }
      const b = int(r, 11, 89 - round);
      if (lv === 2) {
        return {
          format: "number",
          say: `${near} + ${josa(b, "을", "를")} ${round} + ${josa(b, "으로", "로")} 바꿔 계산했어. ${round} + ${b} = ${round + b}. 바른 답을 구하려면 얼마를 빼야 할까?`,
          text: `${near} + ${b} = ${round} + ${b} ${MINUS} □`,
          scene: { kind: "number_sentence", text: `${near} + ${b} = ${round} + ${b} ${MINUS} □` },
          choices: null,
          answer: String(gap),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            `괜찮아, 다시 생각해 보자. ${near} 대신 ${josa(round, "을", "를")} 더했어.`,
            "더 많이 더했으면 많이 더한 만큼 빼야 해.",
            `${josa(round, "과", "와")} ${near}의 차이를 생각해 봐.`,
            "그 차이만큼 빼면 돼.",
          ],
          reveal: `${josa(round, "은", "는")} ${near}보다 ${gap} 커. 그래서 ${josa(gap, "을", "를")} 빼. ${round + b} ${MINUS} ${gap} = ${near + b}.`,
        };
      }
      const sum = near + b;
      return {
        format: "choose",
        say: `${near} 더하기 ${josa(b, "은", "는")} 얼마일까? ${josa(near, "을", "를")} 몇십으로 바꿔 생각하면 편해.`,
        text: `${near} + ${b} = □`,
        scene: { kind: "number_sentence", text: `${near} + ${b}` },
        choices: numChoices(r, sum, [sum + gap, sum + 1, sum - 10], 10, 99),
        answer: String(sum),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          `괜찮아, 다시 해 볼까? ${josa(near, "은", "는")} 몇십에 아주 가까워.`,
          `${josa(near, "을", "를")} ${josa(round, "으로", "로")} 바꿔 더해 봐.`,
          `${josa(round, "은", "는")} ${near}보다 크니까, 더한 뒤에 그만큼 빼.`,
          "뺀 수가 답이야.",
        ],
        reveal: `${round} + ${b} = ${round + b}, 더 더한 ${josa(gap, "을", "를")} 빼면 ${josa(sum, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const t = int(r, 1, 5);
      const near = t * 10 + 9;
      const b = int(r, 11, 89 - (t + 1) * 10);
      return {
        format: "story",
        say: `${near}원짜리 지우개와 ${b}원짜리 사탕을 샀어. 모두 얼마일까? ${near}원을 ${(t + 1) * 10}원으로 생각하면 편해.`,
        text: `${near}원 + ${b}원, 모두 얼마?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, near + b, [near + b + 1, near + b + 10], 10, 99) : null,
        answer: String(near + b),
        traps: { [String(near + b + 2)]: "3-3-4:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 모두 얼마인지 물었으니 더해.",
          `${near}원을 ${(t + 1) * 10}원으로 바꿔 더해 봐.`,
          "바꾸면서 더 더한 만큼 빼야 해.",
          "뺀 값이 답이야.",
        ],
        reveal: `${(t + 1) * 10} + ${b} = ${(t + 1) * 10 + b}, 1을 빼면 ${near + b}. 모두 ${near + b}원이야.`,
      };
    },
    think: [
      (r) => {
        const t = int(r, 1, 6);
        const near = t * 10 + 9;
        const b = int(r, 12, 29);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${near} + ${b}` },
          say: `${near} + ${josa(b, "을", "를")} 편하게 계산하는 방법은 무엇일까?`,
          text: `${near} + ${b}, 편한 방법은?`,
          good: `${josa(near, "을", "를")} ${josa((t + 1) * 10, "으로", "로")} 생각해 더하고 1을 빼요`,
          bad: `${b}부터 하나씩 ${near}번 세요`,
          trap: "3-3-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 하나씩 세면 아주 오래 걸려.",
            `${josa(near, "은", "는")} 몇십에 아주 가까운 수야.`,
            "몇십으로 바꿔 계산하고 차이만큼 고치면 쉬워.",
            "몇십을 쓰는 방법을 골라.",
          ],
          reveal: `${(t + 1) * 10} + ${b} = ${(t + 1) * 10 + b}, 1을 빼면 ${near + b}. 수에 따라 편한 방법을 고르면 빨라.`,
        });
      },
      (r) => {
        const t = int(r, 1, 6);
        const near = t * 10 + 9;
        const round = (t + 1) * 10;
        const b = int(r, 11, 29);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${near} + ${b}` },
          intro: `자룡이가 ${near} + ${josa(b, "을", "를")} ${josa(round, "을", "를")} 써서 풀었어.`,
          right: `"${round} + ${b} = ${josa(round + b, "이니까", "니까")} 1을 빼서 ${josa(near + b, "이야", "야")}."`,
          wrong: `"${round} + ${b} = ${josa(round + b, "이니까", "니까")} 1을 더해서 ${josa(round + b + 1, "이야", "야")}."`,
          check: `${josa(round, "이", "가")} ${near}보다 큰지 작은지 생각해 봐.`,
          revealRight: `${josa(round, "은", "는")} ${near}보다 1 커서 1을 빼야 해. 자룡이 말이 맞아.`,
          revealWrong: `${josa(round, "은", "는")} ${near}보다 1 커. 더 더했으니 1을 빼야 해. 답은 ${josa(near + b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-3-5 덧셈과 뺄셈의 관계 (오개념 a 뺄셈식으로 바꿀 때 수의 자리를 뒤섞음) ──
  "3-3-5": {
    calc: (r, lv): Draft => {
      const a = int(r, 12, 59);
      const b = int(r, 11, 39);
      const c = a + b;
      if (lv === 1) {
        const right = `${c} ${MINUS} ${a} = ${b}`;
        const mixed = `${a} ${MINUS} ${b} = ${c}`;
        return {
          format: "choose",
          say: `${a} + ${b} = ${josa(c, "을", "를")} 뺄셈식으로 바르게 바꾼 것은 무엇일까?`,
          text: `${a} + ${b} = ${c}, 뺄셈식은?`,
          scene: { kind: "number_sentence", text: `${a} + ${b} = ${c}` },
          choices: shuffled(r, [right, mixed, `${b} ${MINUS} ${c} = ${a}`]),
          answer: right,
          traps: { [mixed]: "3-3-5:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 볼까? 덧셈식에서 가장 큰 수는 전체야.",
            "뺄셈식은 전체에서 한 부분을 빼서 다른 부분을 구하는 식이야.",
            "맨 앞에 전체가 오는 식을 찾아봐.",
            "전체 − 부분 = 다른 부분인 것을 골라.",
          ],
          reveal: `전체 ${josa(c, "에서", "에서")} 부분 ${josa(a, "을", "를")} 빼면 다른 부분 ${josa(b, "이야", "야")}. ${right}.`,
        };
      }
      const toSub = lv === 2;
      return {
        format: "number",
        say: toSub
          ? `${a} + ${b} = ${josa(c, "이야", "야")}. 그러면 ${c} ${MINUS} ${josa(a, "은", "는")} 얼마일까? 계산하지 않고 알아봐.`
          : `${c} ${MINUS} ${a} = ${josa(b, "이야", "야")}. 그러면 ${b} + □ = ${c}에서 □는 얼마일까?`,
        text: toSub ? `${a} + ${b} = ${c} → ${c} ${MINUS} ${a} = □` : `${c} ${MINUS} ${a} = ${b} → ${b} + □ = ${c}`,
        scene: { kind: "number_sentence", text: toSub ? `${c} ${MINUS} ${a} = □` : `${b} + □ = ${c}` },
        choices: null,
        answer: String(toSub ? b : a),
        traps: toSub ? { [String(c + a)]: "3-3-5:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 두 식을 다시 볼까? 같은 세 수가 쓰였어.",
          "덧셈식과 뺄셈식은 한 장면을 두 가지로 나타낸 거야.",
          "가장 큰 수가 전체, 나머지 두 수가 부분이야.",
          "빠진 부분을 앞의 식에서 찾아봐.",
        ],
        reveal: toSub ? `${a} + ${b} = ${josa(c, "이니까", "니까")} ${c} ${MINUS} ${a} = ${josa(b, "이야", "야")}.` : `${c} ${MINUS} ${a} = ${josa(b, "이니까", "니까")} ${b} + ${a} = ${josa(c, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 12, 49);
      const b = int(r, 11, 39);
      const c = a + b;
      return {
        format: "story",
        say: `빨간 구슬과 파란 구슬이 모두 ${c}개 있어. 그중 빨간 구슬이 ${a}개야. 파란 구슬은 몇 개일까?`,
        text: `모두 ${c}개, 빨간 구슬 ${a}개. 파란 구슬은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, b, [b + 1, b - 1, b + 10], 1, 99) : null,
        answer: String(b),
        traps: { [String(c + a)]: "3-3-5:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 전체와 한 부분을 알고 있어.",
          "전체에서 아는 부분을 빼면 다른 부분이 나와.",
          `${c} ${MINUS} ${josa(a, "을", "를")} 계산해 봐.`,
          `답에 ${josa(a, "을", "를")} 더하면 ${josa(c, "이", "가")} 되는지 확인해.`,
        ],
        reveal: `${c} ${MINUS} ${a} = ${b}. 파란 구슬은 ${b}개야. ${a} + ${b} = ${josa(c, "으로", "로")} 확인할 수 있어.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "number_sentence", text: "25 + 17 = 42" },
          say: "덧셈식을 뺄셈식으로 바꿀 때 무엇을 맨 앞에 써야 할까?",
          text: "뺄셈식 맨 앞에 쓸 수는?",
          good: "가장 큰 수, 전체를 써요",
          bad: "덧셈식의 맨 앞 수를 써요",
          trap: "3-3-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 25에서 17을 빼면 42가 될까?",
            "뺄셈은 전체에서 일부를 덜어 내는 거야.",
            "세 수 중 전체는 어느 수일까?",
            "전체를 맨 앞에 쓰는 것을 골라.",
          ],
          reveal: "42가 전체야. 42 − 25 = 17, 42 − 17 = 25처럼 전체를 맨 앞에 써.",
        }),
      (r) => {
        const a = int(r, 12, 49);
        const b = int(r, 11, 39);
        const c = a + b;
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} + ${b} = ${c}` },
          intro: "자룡이가 덧셈식을 뺄셈식으로 바꿨어.",
          right: `"${c} ${MINUS} ${b} = ${a}."`,
          wrong: `"${a} ${MINUS} ${b} = ${c}."`,
          check: "전체에서 부분을 뺐는지 봐.",
          revealRight: `전체 ${josa(c, "에서", "에서")} ${josa(b, "을", "를")} 빼면 ${josa(a, "이야", "야")}. 자룡이 말이 맞아.`,
          revealWrong: `${josa(c, "이", "가")} 전체라서 맨 앞에 와야 해. ${c} ${MINUS} ${b} = ${josa(a, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-3-6 □가 있는 식 (오개념 a □+8=15에서 15+8을 함) ──
  "3-3-6": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const c = int(r, 30, 95);
        const d = int(r, 11, c - 11);
        return {
          format: "number",
          say: `${c} ${MINUS} □ = ${d}에서 □는 얼마일까?`,
          text: `${c} ${MINUS} □ = ${d}`,
          scene: { kind: "number_sentence", text: `${c} ${MINUS} □ = ${d}` },
          choices: null,
          answer: String(c - d),
          traps: c + d <= 200 ? { [String(c + d)]: "3-3-6:a" } : {},
          fastSeconds: FAST_STORY,
          hints: [
            `괜찮아, 다시 생각해 볼까? ${c}에서 얼마를 빼야 ${josa(d, "이", "가")} 될까?`,
            "전체에서 남은 수를 빼면 뺀 수가 나와.",
            `${c} ${MINUS} ${josa(d, "을", "를")} 계산해 봐.`,
            "구한 수를 □에 넣어 맞는지 확인해.",
          ],
          reveal: `${c} ${MINUS} ${d} = ${c - d}. □는 ${josa(c - d, "이야", "야")}.`,
        };
      }
      const b = lv === 1 ? int(r, 3, 9) : int(r, 11, 39);
      const c = lv === 1 ? int(r, b + 5, 30) : int(r, b + 11, 89);
      const ans = c - b;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `□ + ${b} = ${josa(c, "이야", "야")}. □는 얼마일까?`,
        text: `□ + ${b} = ${c}`,
        scene: { kind: "number_sentence", text: `□ + ${b} = ${c}` },
        choices: lv === 1 ? numChoices(r, ans, [c + b, ans + 1], 1, 200) : null,
        answer: String(ans),
        traps: { [String(c + b)]: "3-3-6:a" },
        fastSeconds: FAST_STORY,
        hints: [
          `괜찮아, 다시 생각해 볼까? 어떤 수에 ${josa(b, "을", "를")} 더해서 ${josa(c, "이", "가")} 됐어.`,
          "□는 전체보다 작아야 해. 모두 더하면 너무 커져.",
          "전체에서 아는 부분을 빼면 □가 나와.",
          "구한 수를 □에 넣어 맞는지 확인해.",
        ],
        reveal: `${c} ${MINUS} ${b} = ${ans}. □는 ${josa(ans, "이야", "야")}. ${ans} + ${b} = ${c}.`,
      };
    },
    story: (r, lv): Draft => {
      const b = int(r, lv === 1 ? 3 : 11, lv === 1 ? 9 : 29);
      const c = int(r, b + 11, 80);
      const ans = c - b;
      return {
        format: "story",
        say: `자룡이가 구슬을 몇 개 가지고 있었는데, 친구에게 ${b}개를 더 받아서 ${c}개가 됐어. 처음에 가지고 있던 구슬은 몇 개일까?`,
        text: `처음 □개, ${b}개 받아서 ${c}개. 처음은?`,
        scene: lv === 3 ? null : { kind: "number_sentence", text: `□ + ${b} = ${c}` },
        choices: lv === 1 ? numChoices(r, ans, [c + b, ans + 1], 1, 200) : null,
        answer: String(ans),
        traps: { [String(c + b)]: "3-3-6:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 처음 수를 모르니 □로 놓아 봐.",
          `□ + ${b} = ${c}처럼 식을 세워 봐.`,
          "전체에서 받은 수를 빼면 처음 수가 나와.",
          "구한 수에 받은 수를 더해 확인해.",
        ],
        reveal: `□ + ${b} = ${c}. ${c} ${MINUS} ${b} = ${ans}. 처음에 ${ans}개 있었어.`,
      };
    },
    think: [
      (r) => {
        const b = int(r, 5, 9);
        const c = int(r, b + 6, 25);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `□ + ${b} = ${c}` },
          say: `□ + ${b} = ${c}에서 □를 어떻게 구할까?`,
          text: `□ + ${b} = ${c}, □ 구하기`,
          good: `${c} ${MINUS} ${josa(b, "으로", "로")} 구해요`,
          bad: `${c} + ${josa(b, "으로", "로")} 구해요`,
          trap: "3-3-6:a",
          hints: [
            "괜찮아, 다시 생각해 보자. □는 전체보다 클까, 작을까?",
            `□에 ${josa(b, "을", "를")} 더해서 ${josa(c, "이", "가")} 됐어.`,
            "덧셈식을 뺄셈식으로 바꿔 생각해 봐.",
            "빼는 방법을 골라.",
          ],
          reveal: `□ + ${b} = ${josa(c, "은", "는")} ${c} ${MINUS} ${b} = □와 같아. □는 ${josa(c - b, "이야", "야")}.`,
        });
      },
      (r) => {
        const b = int(r, 5, 9);
        const c = int(r, b + 6, 25);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `□ + ${b} = ${c}` },
          intro: "자룡이가 □를 구했어.",
          right: `"${c} ${MINUS} ${b} = ${josa(c - b, "이니까", "니까")} □는 ${josa(c - b, "이야", "야")}."`,
          wrong: `"${c} + ${b} = ${josa(c + b, "이니까", "니까")} □는 ${josa(c + b, "이야", "야")}."`,
          check: "구한 수를 □에 넣어 식이 맞는지 봐.",
          revealRight: `${c - b} + ${b} = ${c}. 자룡이 말이 맞아.`,
          revealWrong: `${c + b} + ${josa(b, "은", "는")} ${josa(c, "이", "가")} 아니야. ${c} ${MINUS} ${b} = ${c - b}. □는 ${josa(c - b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-3-7 세 수의 덧셈·뺄셈 (오개념 a 뺄셈이 섞이면 뒤의 두 수를 먼저 계산) ──
  "3-3-7": {
    calc: (r, lv): Draft => {
      const form = byLevel(lv, "++" as const, "+-" as const, pick(r, ["-+", "--"] as const));
      const a = int(r, 55, 90); // 두 번 빼도 0보다 작아지지 않게
      const b = int(r, 11, 25);
      const c = int(r, 11, 25);
      const text = form === "++" ? `${a} + ${b} + ${c}` : form === "+-" ? `${a} + ${b} ${MINUS} ${c}` : form === "-+" ? `${a} ${MINUS} ${b} + ${c}` : `${a} ${MINUS} ${b} ${MINUS} ${c}`;
      const ans = form === "++" ? a + b + c : form === "+-" ? a + b - c : form === "-+" ? a - b + c : a - b - c;
      const slip = form === "-+" ? a - (b + c) : form === "--" ? a - (b - c) : null;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${josa(text.replace(/−/g, "빼기").replace(/\+/g, "더하기"), "은", "는")} 얼마일까?`,
        text: `${text} = □`,
        scene: { kind: "number_sentence", text },
        choices: lv === 1 ? numChoices(r, ans, [ans + 10, ans - 10, ans + 1], 0, 200) : null,
        answer: String(ans),
        traps: slip !== null && slip >= 0 && slip !== ans ? { [String(slip)]: "3-3-7:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 해 볼까? 세 수는 한 번에 두 수씩 계산해.",
          "앞에서부터 차례로 계산해. 먼저 앞의 두 수를 계산해 봐.",
          "앞의 계산 답과 마지막 수를 계산해.",
          "두 번째 계산의 답이 정답이야.",
        ],
        reveal: `앞에서부터 차례로 계산하면 ${text} = ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 25, 60);
      const b = int(r, 11, 25);
      const c = int(r, 11, Math.min(25, a + b - 1));
      const mixed = lv !== 1;
      const ans = mixed ? a + b - c : a + b + c;
      return {
        format: "story",
        say: mixed
          ? `버스에 ${a}명이 타고 있었어. 정류장에서 ${b}명이 타고, ${c}명이 내렸어. 지금 버스에는 몇 명이 있을까?`
          : `버스에 ${a}명이 타고 있었어. 첫 정류장에서 ${b}명, 다음 정류장에서 ${c}명이 더 탔어. 지금 버스에는 몇 명이 있을까?`,
        text: mixed ? `${a}명, ${b}명 탐, ${c}명 내림. 지금은?` : `${a}명, ${b}명 탐, ${c}명 탐. 지금은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 10, ans - 10, ans + 1], 0, 200) : null,
        answer: String(ans),
        traps: mixed ? { [String(a + b + c)]: "2-4-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 일이 일어난 차례대로 계산해.",
          "타면 더하고, 내리면 빼.",
          `${a}명에서 시작해서 첫 번째 일을 먼저 계산해 봐.`,
          "그 답에 다음 일을 계산해.",
        ],
        reveal: mixed ? `${a} + ${b} ${MINUS} ${c} = ${ans}. 지금 ${ans}명이야.` : `${a} + ${b} + ${c} = ${ans}. 지금 ${ans}명이야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 40, 70);
        const b = int(r, 15, 25);
        const c = int(r, 11, 14);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b} + ${c}` },
          say: `${a} ${MINUS} ${b} + ${josa(c, "을", "를")} 어떤 차례로 계산할까?`,
          text: `${a} ${MINUS} ${b} + ${c}, 어떤 차례로?`,
          good: "앞에서부터 차례로 계산해요",
          bad: "뒤의 두 수를 먼저 계산해요",
          trap: "3-3-7:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 뒤부터 계산하면 답이 달라질 수 있어.",
            "뺄셈이 섞여 있으면 앞에서부터 계산해.",
            "두 방법으로 계산한 답을 비교해 봐.",
            "차례를 지키는 방법을 골라.",
          ],
          reveal: `앞에서부터 하면 ${a - b} + ${c} = ${a - b + c}. 뒤부터 하면 ${a} ${MINUS} ${b + c} = ${josa(a - b - c, "으로", "로")} 달라져.`,
        });
      },
      (r) => {
        const a = int(r, 40, 70);
        const b = int(r, 15, 25);
        const c = int(r, 11, 14);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} ${MINUS} ${b} + ${c}` },
          intro: `자룡이가 ${a} ${MINUS} ${b} + ${josa(c, "을", "를")} 풀었어.`,
          right: `"${a} ${MINUS} ${b} = ${josa(a - b, "이고", "고")}, ${a - b} + ${c} = ${josa(a - b + c, "이야", "야")}."`,
          wrong: `"${b} + ${c} = ${josa(b + c, "이니까", "니까")} ${a} ${MINUS} ${b + c} = ${josa(a - b - c, "이야", "야")}."`,
          check: "앞에서부터 차례로 계산했는지 봐.",
          revealRight: `앞에서부터 계산하면 ${a - b + c}. 자룡이 말이 맞아.`,
          revealWrong: `뒤의 두 수를 먼저 계산하면 안 돼. 앞에서부터 계산하면 ${josa(a - b + c, "이야", "야")}.`,
        });
      },
    ],
  },
};
