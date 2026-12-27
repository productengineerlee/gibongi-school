/**
 * 수업 퀴즈 문제 틀: 4단계(2학년 2학기) 1·2단원 (9-7). 네 자리 수, 곱셈구구.
 * 규칙은 items.ts 머리말과 같다. 수 한계: 네 자리 수 9999, 곱셈구구 100.
 */

import { josa, type Rand } from "./diagnosis";
import { FAST_CHOOSE, FAST_MANIPULATE, FAST_STORY, SINO, int, mistake, numChoices, pick, shuffled, strategy, type Bank, type Draft, type Hints } from "./item-kit";
import { sinoRead } from "./bank-3a";

// ───────────────────────── 4-1 네 자리 수 ─────────────────────────

/** 3050 → 삼천오십, 1200 → 천이백 */
export function sinoRead4(n: number): string {
  const th = Math.floor(n / 1000);
  return (th === 0 ? "" : (th === 1 ? "" : SINO[th]) + "천") + sinoRead(n % 1000);
}
const digitsOf = (n: number) => [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
/** 빈 자리 0을 뺀 수 (3050 → 35) */
const dropZeros = (n: number) => Number(String(n).replace(/0/g, "") || "0");
/** 천·백·십·일 개수로 말하기 */
const partsSay = (n: number) => {
  const [a, b, c, d] = digitsOf(n);
  return `1000이 ${a}개, 100이 ${b}개, 10이 ${c}개, 1이 ${d}개`;
};
/** 0이 한두 자리 든 네 자리 수 */
function withZeros(r: Rand): number {
  const d = [int(r, 1, 9), int(r, 1, 9), int(r, 1, 9), int(r, 1, 9)];
  const zeros = shuffled(r, [1, 2, 3]).slice(0, int(r, 1, 2));
  for (const z of zeros) d[z] = 0;
  return d[0] * 1000 + d[1] * 100 + d[2] * 10 + d[3];
}

// ───────────────────────── 4-2 곱셈구구 ─────────────────────────

const timesHints = (a: number): Hints => [
  `괜찮아, 다시 해 볼까? ${a}단은 ${a}씩 커져.`,
  `${a}단을 ${a} × 1부터 차례로 말해 봐.`,
  "아는 칸에서 시작해서 한 칸씩 더해 가도 돼.",
  "구구를 외울 때 한 칸 밀리지 않았는지 확인해.",
];
/** 같은 단의 이웃 칸 (한 칸 밀린 답) */
const shifted = (a: number, b: number) => [a * (b + 1), a * (b - 1)].filter((x) => x > 0 && x <= 81);
function tableCalc(id: string, units: number[], trapsOf: (a: number, b: number) => Record<string, string>) {
  return (r: Rand, lv: 1 | 2 | 3): Draft => {
    const a = pick(r, units);
    const b = int(r, 2, 9);
    const ans = a * b;
    if (lv === 3) {
      return {
        format: "number",
        say: `${a} × □ = ${josa(ans, "이야", "야")}. □는 얼마일까?`,
        text: `${a} × □ = ${ans}`,
        scene: { kind: "number_sentence", text: `${a} × □ = ${ans}` },
        choices: null,
        answer: String(b),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          `괜찮아, 다시 생각해 볼까? ${a}단에서 ${josa(ans, "이", "가")} 나오는 칸을 찾아.`,
          `${a}단을 ${a} × 1부터 차례로 말해 봐.`,
          `${josa(ans, "이", "가")} 나올 때까지 몇 번 말했는지 세어.`,
          "센 횟수가 □야.",
        ],
        reveal: `${a} × ${b} = ${ans}. □는 ${josa(b, "이야", "야")}.`,
      };
    }
    return {
      format: lv === 1 ? "choose" : "number",
      say: `${a} × ${josa(b, "은", "는")} 얼마일까?`,
      text: `${a} × ${b} = □`,
      scene: { kind: "number_sentence", text: `${a} × ${b}` },
      choices: lv === 1 ? numChoices(r, ans, shifted(a, b), 1, 100) : null,
      answer: String(ans),
      traps: trapsOf(a, b),
      fastSeconds: FAST_CHOOSE,
      hints: timesHints(a),
      reveal: `${a} × ${b} = ${josa(ans, "이야", "야")}.`,
    };
  };
}
const shiftTraps = (id: string) => (a: number, b: number) => Object.fromEntries(shifted(a, b).map((x) => [String(x), `${id}:a`]));

const STORY_THINGS: { a: number; first: string; ask: (b: number) => string; short: (b: number) => string }[] = [
  { a: 2, first: "자전거 한 대에는 바퀴가 2개 있어.", ask: (b) => `자전거 ${b}대의 바퀴는 모두 몇 개일까?`, short: (b) => `자전거 ${b}대, 바퀴는?` },
  { a: 3, first: "세발자전거 한 대에는 바퀴가 3개 있어.", ask: (b) => `세발자전거 ${b}대의 바퀴는 모두 몇 개일까?`, short: (b) => `세발자전거 ${b}대, 바퀴는?` },
  { a: 4, first: "강아지 한 마리는 다리가 4개야.", ask: (b) => `강아지 ${b}마리의 다리는 모두 몇 개일까?`, short: (b) => `강아지 ${b}마리, 다리는?` },
  { a: 5, first: "한 손에는 손가락이 5개 있어.", ask: (b) => `손 ${b}개의 손가락은 모두 몇 개일까?`, short: (b) => `손 ${b}개, 손가락은?` },
  { a: 6, first: "개미 한 마리는 다리가 6개야.", ask: (b) => `개미 ${b}마리의 다리는 모두 몇 개일까?`, short: (b) => `개미 ${b}마리, 다리는?` },
  { a: 7, first: "1주일은 7일이야.", ask: (b) => `${b}주일은 모두 며칠일까?`, short: (b) => `${b}주일은 며칠?` },
  { a: 8, first: "문어 한 마리는 다리가 8개야.", ask: (b) => `문어 ${b}마리의 다리는 모두 몇 개일까?`, short: (b) => `문어 ${b}마리, 다리는?` },
  { a: 9, first: "야구 한 팀은 9명이야.", ask: (b) => `${b}팀이 모이면 모두 몇 명일까?`, short: (b) => `${b}팀, 모두 몇 명?` },
];
function tableStory(units: number[], trap: (a: number, b: number) => Record<string, string>) {
  return (r: Rand, lv: 1 | 2 | 3): Draft => {
    const t = pick(r, STORY_THINGS.filter((x) => units.includes(x.a)));
    const a = t.a;
    const b = int(r, 2, 9);
    return {
      format: "story",
      say: `${t.first} ${t.ask(b)}`,
      text: t.short(b),
      scene: null,
      choices: lv === 1 ? numChoices(r, a * b, shifted(a, b), 1, 100) : null,
      answer: String(a * b),
      traps: trap(a, b),
      fastSeconds: FAST_STORY,
      hints: [
        `괜찮아, 이야기를 다시 들어 볼까? 하나에 ${a}씩이야.`,
        `${a}씩 ${b}번이니까 곱셈식으로 나타내 봐.`,
        `${a}단에서 답을 찾아.`,
        "곱셈식의 답이 모두의 수야.",
      ],
      reveal: `${a} × ${b} = ${josa(a * b, "이야", "야")}.`,
    };
  };
}

export const BANK_4A: Record<string, Bank> = {
  // ── 4-1-1 1000 (오개념 a 1000을 '10100'으로 씀) ──
  "4-1-1": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        const right = "1000";
        return {
          format: "choose",
          say: "999보다 1 큰 수는 무엇일까?",
          text: "999보다 1 큰 수는?",
          scene: { kind: "number_sentence", text: "999 + 1" },
          choices: shuffled(r, [right, "9910", "100"]),
          answer: right,
          traps: { "9910": "4-1-1:a" },
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 999에 1을 더하면 일의 자리부터 받아올림이 생겨.",
            "일, 십, 백의 자리가 모두 10이 돼서 차례로 받아올려.",
            "100이 10개가 되면 새 자리, 천의 자리가 생겨.",
            "천의 자리에 1, 나머지 자리에 0을 써.",
          ],
          reveal: "999 다음 수는 1000(천)이야. 100이 10개인 수야.",
        };
      }
      const [unit, ans] = lv === 2 ? [100, 10] : [10, 100];
      return {
        format: "number",
        say: `1000은 ${josa(unit, "이", "가")} 몇 개인 수일까?`,
        text: `1000은 ${josa(unit, "이", "가")} 몇 개?`,
        scene: null,
        choices: null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          `괜찮아, 다시 생각해 볼까? ${unit}씩 뛰어 세어서 1000까지 가 봐.`,
          lv === 2 ? "100, 200, 300…처럼 백씩 세며 손가락을 접어 봐." : "10이 10개면 백 하나야. 천에는 백이 몇 개인지 먼저 생각해.",
          lv === 2 ? "1000에 닿을 때까지 접은 손가락을 세어." : "백 하나마다 10이 10개씩 들어 있어.",
          "센 수가 답이야.",
        ],
        reveal: lv === 2 ? "100이 10개면 1000이야." : "1000은 100이 10개, 100은 10이 10개라서 10이 100개야.",
      };
    },
    story: (r, lv): Draft => {
      const k = int(r, lv === 1 ? 6 : 2, 9);
      return {
        format: "story",
        say: `자룡이 저금통에 100원짜리 동전이 ${k}개 있어. 1000원이 되려면 100원짜리가 몇 개 더 있어야 할까?`,
        text: `100원 ${k}개, 1000원까지 몇 개 더?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, 10 - k, [10 - k + 1, 1000 - k * 100], 1, 9) : null,
        answer: String(10 - k),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 1000원은 100원짜리 몇 개일까?",
          "100원짜리 10개가 모이면 1000원이야.",
          `지금 ${k}개 있으니, 10개가 될 때까지 더 세어 봐.`,
          "더 센 개수가 답이야.",
        ],
        reveal: `100원짜리 10개가 1000원이야. ${k}개 있으니 ${10 - k}개 더 있어야 해.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "천을 숫자로 바르게 쓰는 방법은 무엇일까?",
          text: "천을 숫자로 쓰면?",
          good: "1을 쓰고 0을 세 개 써요",
          bad: "10과 100을 붙여 써요",
          trap: "4-1-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 붙여 쓰면 다섯 자리 수가 돼.",
            "천은 네 자리 수야.",
            "천의 자리에 1, 그 아래 자리는 모두 0이야.",
            "네 자리로 쓰는 방법을 골라.",
          ],
          reveal: "천은 1000이야. 천의 자리 1, 백·십·일의 자리는 0.",
        }),
      (r) =>
        mistake(r, {
          scene: { kind: "number_sentence", text: "999 + 1" },
          intro: "자룡이가 999 다음 수를 말했어.",
          right: '"999 다음 수는 1000이야."',
          wrong: '"999 다음 수는 9910이야."',
          check: "999에 1을 더하면 받아올림이 어떻게 되는지 봐.",
          revealRight: "받아올림이 세 번 일어나서 1000이 돼. 자룡이 말이 맞아.",
          revealWrong: "일의 자리만 바꾸면 안 돼. 받아올림이 이어져서 1000이 돼.",
        }),
    ],
  },

  // ── 4-1-2 몇천과 네 자리 수 (오개념 a 빈 자리 0을 빼먹거나 더함) ──
  "4-1-2": {
    calc: (r, lv): Draft => {
      const n = withZeros(r);
      const short = dropZeros(n);
      if (lv === 3) {
        return {
          format: "number",
          say: `'${sinoRead4(n)}'${particle(sinoRead4(n), "을", "를")} 숫자로 써 봐.`,
          text: `${sinoRead4(n)} → 숫자로`,
          scene: null,
          choices: null,
          answer: String(n),
          traps: { [String(short)]: "4-1-2:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 들어 볼까? 천, 백, 십 중 말하지 않은 자리가 있어.",
            "읽지 않은 자리에는 0을 써.",
            "천의 자리부터 네 칸을 차례로 채워 봐.",
            "네 자리 수가 되었는지 확인해.",
          ],
          reveal: `${josa(sinoRead4(n), "은", "는")} ${josa(n, "이야", "야")}. 읽지 않은 자리에 0을 썼어.`,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${partsSay(n)}인 수는 무엇일까?`,
        text: `${partsSay(n)}인 수는?`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [String(n), String(short), String(n + 1000 <= 9999 ? n + 1000 : n - 1000)]) : null,
        answer: String(n),
        traps: { [String(short)]: "4-1-2:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 1000, 100, 10, 1이 각각 몇 개인지가 자리의 숫자야.",
          "천, 백, 십, 일의 자리 차례로 숫자를 써.",
          "0개인 자리에는 0을 써야 해.",
          "네 자리 수가 되었는지 확인해.",
        ],
        reveal: `천의 자리부터 차례로 쓰면 ${josa(n, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 1, 9);
      const b = pick(r, [0, int(r, 1, 9)]);
      const c = int(r, 1, 9);
      const n = a * 1000 + b * 100 + c * 10;
      return {
        format: "story",
        say: b ? `자룡이 지갑에 1000원짜리 지폐 ${a}장, 100원짜리 동전 ${b}개, 10원짜리 동전 ${c}개가 있어. 모두 얼마일까?` : `자룡이 지갑에 1000원짜리 지폐 ${a}장과 10원짜리 동전 ${c}개가 있어. 모두 얼마일까?`,
        text: b ? `1000원 ${a}장, 100원 ${b}개, 10원 ${c}개. 모두?` : `1000원 ${a}장, 10원 ${c}개. 모두?`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [String(n), String(dropZeros(n) === n ? n + 100 : dropZeros(n)), String(n + 10)]) : null,
        answer: String(n),
        traps: dropZeros(n) !== n ? { [String(dropZeros(n))]: "4-1-2:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 돈의 종류마다 자리가 달라.",
          "1000원짜리는 천의 자리, 100원짜리는 백의 자리, 10원짜리는 십의 자리야.",
          "일의 자리는 1원짜리가 없으니 0이야.",
          "천의 자리부터 차례로 써.",
        ],
        reveal: `천의 자리 ${a}, 백의 자리 ${b}, 십의 자리 ${c}, 일의 자리 0. 모두 ${n}원이야.`,
      };
    },
    think: [
      (r) => {
        const n = withZeros(r);
        return strategy(r, {
          scene: null,
          say: `${josa(sinoRead4(n), "을", "를")} 숫자로 쓸 때 읽지 않은 자리는 어떻게 할까?`,
          text: "읽지 않은 자리는?",
          good: "그 자리에 0을 써요",
          bad: "그 자리는 빼고 붙여 써요",
          trap: "4-1-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 빼면 자리 수가 줄어들어.",
            "천이 있으면 네 자리 수야.",
            "빈 자리를 0으로 채워야 다른 숫자가 제자리에 있어.",
            "0을 쓰는 방법을 골라.",
          ],
          reveal: `${josa(sinoRead4(n), "은", "는")} ${josa(n, "이야", "야")}. 읽지 않은 자리에 0을 써서 네 자리를 맞춰.`,
        });
      },
      (r) => {
        const n = withZeros(r);
        return mistake(r, {
          scene: null,
          intro: `자룡이가 ${josa(sinoRead4(n), "을", "를")} 숫자로 썼어.`,
          right: `"${josa(n, "이야", "야")}."`,
          wrong: `"${josa(dropZeros(n), "이야", "야")}."`,
          check: "천이 있는 수는 몇 자리 수인지 봐.",
          revealRight: `${josa(sinoRead4(n), "은", "는")} ${n}. 자룡이 말이 맞아.`,
          revealWrong: `빈 자리 0을 빼먹었어. 바르게 쓰면 ${josa(n, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-1-3 1000·100·10·1씩 뛰어 세기 (오개념 a 받아올림 자리에서 '2100'처럼 씀) ──
  "4-1-3": {
    calc: (r, lv): Draft => {
      const step = lv === 1 ? 1000 : lv === 2 ? 100 : 10;
      let start: number;
      if (lv === 1) start = int(r, 1, 5) * 1000 + int(r, 0, 9) * 100;
      else if (lv === 2) start = int(r, 1, 8) * 1000 + int(r, 7, 8) * 100 + int(r, 0, 9) * 10; // 백의 자리가 9를 넘어가게
      else start = int(r, 1, 8) * 1000 + int(r, 1, 8) * 100 + int(r, 7, 8) * 10 + int(r, 0, 9);
      const seq = [0, 1, 2, 3].map((i) => start + step * i);
      const ans = seq[3];
      const prev = seq[2];
      // 바뀌는 자리에서 받아올림 없이 '10'을 그대로 쓴 답 (예: 2990 → 29100)
      const p = step === 1000 ? 3 : step === 100 ? 2 : 1;
      const digit = Math.floor(prev / 10 ** p) % 10;
      const slip = digit === 9 ? Number(`${Math.floor(prev / 10 ** (p + 1))}10${String(prev % 10 ** p).padStart(p, "0")}`) : null;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${step}씩 뛰어 세었어. ${seq.slice(0, 3).join(", ")} 다음 수는 무엇일까?`,
        text: `${seq.slice(0, 3).join(", ")}, □`,
        scene: { kind: "number_sentence", text: `${seq.slice(0, 3).join(", ")}, □` },
        choices: lv === 1 ? numChoices(r, ans, [ans + step / 10, ans - step], 1, 9999) : null,
        answer: String(ans),
        traps: slip && slip !== ans ? { [String(slip)]: "4-1-3:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          `괜찮아, 다시 볼까? ${step}씩 뛰면 어느 자리 숫자가 바뀌는지 봐.`,
          `${step === 1000 ? "천" : step === 100 ? "백" : "십"}의 자리 숫자가 하나씩 커져.`,
          "그 자리 숫자가 9에서 커지면 0이 되고, 바로 윗자리가 하나 커져.",
          "다른 자리 숫자는 그대로 둬.",
        ],
        reveal: `${prev}에서 ${step} 더 뛰면 ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const start = int(r, 1, 6) * 1000 + int(r, 0, 5) * 100;
      const k = int(r, 2, lv === 1 ? 3 : 5);
      const ans = start + 100 * k;
      return {
        format: "story",
        say: `자룡이 저금통에 ${start}원이 있어. 날마다 100원씩 ${k}일 동안 넣으면 모두 얼마가 될까?`,
        text: `${start}원에서 100원씩 ${k}번 더`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 100, start + 10 * k], 1, 9999) : null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 날마다 100원씩 늘어나.",
          "100씩 뛰어 세면 백의 자리 숫자가 하나씩 커져.",
          `${start}에서 시작해서 100씩 ${k}번 뛰어 세어 봐.`,
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `${[...Array(k + 1)].map((_, i) => start + 100 * i).join(", ")}. 모두 ${ans}원이야.`,
      };
    },
    think: [
      (r) => {
        const start = int(r, 1, 8) * 1000 + int(r, 1, 8) * 100 + 90 + int(r, 0, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${start} + 10` },
          say: `${start}에서 10을 뛰어 세면 십의 자리가 9에서 커져. 어떻게 쓸까?`,
          text: "십의 자리가 9에서 커지면?",
          good: "십의 자리는 0, 백의 자리를 하나 크게 써요",
          bad: "십의 자리에 10을 그대로 써요",
          trap: "4-1-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 한 자리에는 숫자를 하나만 쓸 수 있어.",
            "10이 10개 모이면 100이 돼.",
            "넘친 것은 윗자리로 받아올려.",
            "받아올리는 방법을 골라.",
          ],
          reveal: `${start} 다음 10은 ${josa(start + 10, "이야", "야")}. 십의 자리는 0이 되고 백의 자리가 하나 커져.`,
        });
      },
      (r) => {
        const start = int(r, 1, 8) * 1000 + 990;
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${start} + 10` },
          intro: `자룡이가 ${josa(start, "에서", "에서")} 10을 뛰어 세었어.`,
          right: `"${josa(start + 10, "이야", "야")}."`,
          wrong: `"${Math.floor(start / 100)}100이야."`,
          check: "받아올림이 몇 번 일어나는지 봐.",
          revealRight: `받아올림이 이어져서 ${start + 10}. 자룡이 말이 맞아.`,
          revealWrong: `한 자리에 10을 쓸 수 없어. 받아올림이 이어져서 ${josa(start + 10, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-1-4 네 자리 수 비교 (오개념 a 낮은 자리 숫자가 큰 쪽이 크다고 함 (1999 > 2001)) ──
  "4-1-4": {
    calc: (r, lv): Draft => {
      const th = int(r, 1, 8);
      const big = (th + 1) * 1000 + int(r, 0, 1) * 100 + int(r, 0, 3) * 10 + int(r, 0, 3);
      const small = th * 1000 + int(r, 8, 9) * 100 + int(r, 6, 9) * 10 + int(r, 6, 9);
      if (lv === 3) {
        const mid = th * 1000 + int(r, 3, 6) * 100 + int(r, 0, 9) * 10 + int(r, 0, 9);
        const items = shuffled(r, [big, small, mid]).map(String);
        return {
          format: "choose",
          say: `${items.join(", ")} 중에서 가장 큰 수는 무엇일까?`,
          text: `${items.join(", ")} 중 가장 큰 수는?`,
          scene: null,
          choices: items,
          answer: String(big),
          traps: { [String(small)]: "4-1-4:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 볼까? 9가 많다고 큰 수가 아니야.",
            "천의 자리부터 비교해.",
            "천의 자리가 같으면 백의 자리를 비교해.",
            "높은 자리 숫자가 가장 큰 수를 골라.",
          ],
          reveal: `천의 자리를 먼저 비교하면 ${josa(big, "이", "가")} 가장 커.`,
        };
      }
      const pair = shuffled(r, [big, small]).map(String);
      return {
        format: "choose",
        say: `${josa(pair[0], "과", "와")} ${pair[1]} 중에서 더 큰 수는 무엇일까?`,
        text: `${pair[0]}, ${pair[1]} 중 더 큰 수는?`,
        scene: null,
        choices: pair,
        answer: String(big),
        traps: { [String(small)]: "4-1-4:a" },
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 다시 볼까? 9가 많다고 큰 수가 아니야.",
          "가장 높은 자리, 천의 자리부터 비교해.",
          "천의 자리 숫자가 큰 쪽이 더 큰 수야.",
          "천의 자리 숫자가 큰 수를 골라.",
        ],
        reveal: `천의 자리를 비교하면 ${th + 1} > ${josa(th, "이라서", "라서")} ${josa(big, "이", "가")} 더 커.`,
      };
    },
    story: (r, lv): Draft => {
      const th = int(r, 1, 7);
      const a = (th + 1) * 1000 + int(r, 0, 2) * 100 + int(r, 0, 4) * 10;
      const b = th * 1000 + int(r, 7, 9) * 100 + int(r, 5, 9) * 10;
      return {
        format: "story",
        say: `장난감 기차는 ${a}원, 장난감 자동차는 ${b}원이야. 어느 것이 더 비쌀까?`,
        text: `기차 ${a}원, 자동차 ${b}원. 더 비싼 것은?`,
        scene: null,
        choices: ["기차", "자동차"],
        answer: "기차",
        traps: lv === 1 ? {} : { 자동차: "4-1-4:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 두 값을 비교해.",
          "천의 자리부터 비교해.",
          "천의 자리 숫자가 큰 쪽이 더 큰 수야.",
          "더 큰 값의 장난감을 골라.",
        ],
        reveal: `천의 자리를 비교하면 ${josa(a, "이", "가")} 더 커. 기차가 더 비싸.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "number_sentence", text: "1999 ○ 2001" },
          say: "1999와 2001 중 어느 수가 더 큰지 어떻게 알 수 있을까?",
          text: "네 자리 수를 비교하는 방법은?",
          good: "천의 자리부터 비교해요",
          bad: "9가 많은 수가 더 커요",
          trap: "4-1-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 천의 자리 1과 2는 얼마나 다른 값일까?",
            "높은 자리 숫자 하나는 아래 자리 숫자보다 훨씬 큰 값이야.",
            "높은 자리에서 크기가 정해지면 아래 자리는 볼 필요가 없어.",
            "높은 자리부터 보는 방법을 골라.",
          ],
          reveal: "천의 자리가 2인 2001이 더 커. 높은 자리부터 비교해.",
        }),
      (r) => {
        const th = int(r, 1, 7);
        const a = th * 1000 + 999;
        const b = (th + 1) * 1000 + int(r, 1, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} ○ ${b}` },
          intro: "자룡이가 두 수를 비교했어.",
          right: `"${josa(b, "이", "가")} 더 커."`,
          wrong: `"9가 많은 ${josa(a, "이", "가")} 더 커."`,
          check: "천의 자리를 먼저 비교해 봐.",
          revealRight: `천의 자리가 ${josa(th + 1, "인", "인")} ${josa(b, "이", "가")} 더 커. 자룡이 말이 맞아.`,
          revealWrong: `천의 자리를 비교하면 ${josa(b, "이", "가")} 더 커.`,
        });
      },
    ],
  },

  // ── 4-2-1 2단·5단 (오개념 a 한 칸 밀림 (2×6=14)) ──
  "4-2-1": {
    calc: tableCalc("4-2-1", [2, 5], shiftTraps("4-2-1")),
    story: tableStory([2, 5], shiftTraps("4-2-1")),
    think: [
      (r) => {
        const a = pick(r, [2, 5]);
        const b = int(r, 4, 8);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} × ${b}` },
          say: `${a} × ${josa(b, "을", "를")} 잊었어. ${a} × ${b - 1} = ${josa(a * (b - 1), "이라는", "라는")} 건 알아. 어떻게 구할까?`,
          text: `${a} × ${b - 1} = ${josa(a * (b - 1), "을", "를")} 알 때 ${a} × ${josa(b, "은", "는")}?`,
          good: `${a * (b - 1)}에 ${josa(a, "을", "를")} 더해요`,
          bad: `${a * (b - 1)}에 1을 더해요`,
          trap: "4-2-1:a",
          hints: [
            `괜찮아, 다시 생각해 보자. ${a}단은 한 칸마다 얼마씩 커질까?`,
            `${a} × ${josa(b, "은", "는")} ${a}씩 한 묶음 더 많아.`,
            `한 묶음에 ${a}개씩이야.`,
            "한 묶음만큼 더하는 방법을 골라.",
          ],
          reveal: `${a}단은 ${a}씩 커져. ${a * (b - 1)} + ${a} = ${a * b}.`,
        });
      },
      (r) => {
        const a = pick(r, [2, 5]);
        const b = int(r, 3, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} × ${b}` },
          intro: `자룡이가 ${a}단을 외웠어.`,
          right: `"${a} × ${b} = ${josa(a * b, "이야", "야")}."`,
          wrong: `"${a} × ${b} = ${josa(a * (b + 1), "이야", "야")}."`,
          check: `${a} × 1부터 차례로 말해 봐.`,
          revealRight: `${a} × ${b} = ${a * b}. 자룡이 말이 맞아.`,
          revealWrong: `한 칸 밀렸어. ${josa(a * (b + 1), "은", "는")} ${a} × ${b + 1}이고, ${a} × ${b} = ${josa(a * b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-2-2 3단·6단 (오개념 a 앞 칸에서 하나씩 세어 올라감 (느림)) ──
  "4-2-2": {
    calc: tableCalc("4-2-2", [3, 6], () => ({})),
    story: tableStory([3, 6], () => ({})),
    think: [
      (r) => {
        const b = int(r, 3, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `6 × ${b}` },
          say: `6 × ${josa(b, "을", "를")} 빨리 구하는 방법은 무엇일까?`,
          text: `6 × ${b}, 빠른 방법은?`,
          good: `3 × ${josa(b, "을", "를")} 두 번 더해요`,
          bad: "6부터 하나씩 세어 올라가요",
          trap: "4-2-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 하나씩 세면 아주 오래 걸려.",
            "6은 3을 두 번 더한 수야.",
            "6단은 3단을 두 번 더한 것과 같아.",
            "3단을 쓰는 방법을 골라.",
          ],
          reveal: `3 × ${b} = ${josa(3 * b, "이니까", "니까")} 두 번 더하면 6 × ${b} = ${josa(6 * b, "이야", "야")}.`,
        });
      },
      (r) => {
        const b = int(r, 3, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `6 × ${b}` },
          intro: `자룡이가 3단으로 6 × ${josa(b, "을", "를")} 구했어.`,
          right: `"3 × ${b} = ${josa(3 * b, "이니까", "니까")} 6 × ${b} = ${3 * b} + ${3 * b} = ${josa(6 * b, "이야", "야")}."`,
          wrong: `"3 × ${b} = ${josa(3 * b, "이니까", "니까")} 6 × ${b} = ${3 * b} + 3 = ${josa(3 * b + 3, "이야", "야")}."`,
          check: "6단은 3단을 몇 번 더한 것인지 떠올려 봐.",
          revealRight: `6단은 3단을 두 번 더한 거야. 자룡이 말이 맞아.`,
          revealWrong: `3을 더하면 안 되고 3 × ${josa(b, "을", "를")} 한 번 더 더해야 해. 6 × ${b} = ${josa(6 * b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-2-3 4단·8단 (오개념 a 6단과 8단을 섞음) ──
  "4-2-3": {
    calc: tableCalc("4-2-3", [4, 8], (a, b) => (a === 8 ? { [String(6 * b)]: "4-2-3:a" } : {})),
    story: tableStory([4, 8], (a, b) => (a === 8 ? { [String(6 * b)]: "4-2-3:a" } : {})),
    think: [
      (r) => {
        const b = int(r, 3, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `8 × ${b}` },
          say: `8 × ${josa(b, "을", "를")} 4단으로 구하는 방법은 무엇일까?`,
          text: `8 × ${b}, 4단으로?`,
          good: `4 × ${josa(b, "을", "를")} 두 번 더해요`,
          bad: `6 × ${josa(b, "을", "를")} 써요`,
          trap: "4-2-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 6단과 8단은 다른 단이야.",
            "8은 4를 두 번 더한 수야.",
            "8단은 4단을 두 번 더한 것과 같아.",
            "4단을 쓰는 방법을 골라.",
          ],
          reveal: `4 × ${b} = ${josa(4 * b, "이니까", "니까")} 두 번 더하면 8 × ${b} = ${josa(8 * b, "이야", "야")}.`,
        });
      },
      (r) => {
        const b = int(r, 3, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `8 × ${b}` },
          intro: "자룡이가 8단을 외웠어.",
          right: `"8 × ${b} = ${josa(8 * b, "이야", "야")}."`,
          wrong: `"8 × ${b} = ${josa(6 * b, "이야", "야")}."`,
          check: "4 × 몇을 두 번 더해서 확인해 봐.",
          revealRight: `4 × ${b} = ${4 * b}, 두 번 더하면 ${8 * b}. 자룡이 말이 맞아.`,
          revealWrong: `${josa(6 * b, "은", "는")} 6 × ${josa(b, "이야", "야")}. 8 × ${b} = ${josa(8 * b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-2-4 7단·9단 (오개념 a 어려운 칸에서 자주 틀림) ──
  "4-2-4": {
    calc: tableCalc("4-2-4", [7, 9], shiftTraps("4-2-4")),
    story: tableStory([7, 9], shiftTraps("4-2-4")),
    think: [
      (r) => {
        const b = int(r, 3, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `9 × ${b}` },
          say: `9 × ${josa(b, "을", "를")} 10단으로 구하는 방법은 무엇일까?`,
          text: `9 × ${b}, 10단으로?`,
          good: `10 × ${b}에서 ${josa(b, "을", "를")} 빼요`,
          bad: `10 × ${b}에서 1을 빼요`,
          trap: "4-2-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 9는 10보다 1 작아.",
            `9 × ${josa(b, "은", "는")} 한 묶음마다 1씩 적은 묶음이 ${b}개야.`,
            `그러니까 모두 1씩 ${b}번 적어.`,
            "묶음 수만큼 빼는 방법을 골라.",
          ],
          reveal: `10 × ${b} = ${10 * b}에서 ${josa(b, "을", "를")} 빼면 9 × ${b} = ${josa(9 * b, "이야", "야")}.`,
        });
      },
      (r) => {
        const [a, b] = pick(r, [[7, 8], [7, 6], [7, 9], [9, 7], [8, 7]] as const);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} × ${b}` },
          intro: "자룡이가 어려운 칸을 외웠어.",
          right: `"${a} × ${b} = ${josa(a * b, "이야", "야")}."`,
          wrong: `"${a} × ${b} = ${josa(a * b - 2, "이야", "야")}."`,
          check: `${a} × ${b - 1}에서 ${a}만큼 더해서 확인해 봐.`,
          revealRight: `${a} × ${b} = ${a * b}. 자룡이 말이 맞아.`,
          revealWrong: `${a} × ${b - 1} = ${a * (b - 1)}, ${josa(a, "을", "를")} 더하면 ${a * b}. 답은 ${josa(a * b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-2-5 1단과 0의 곱 (오개념 a 0×5=5, 1×5=1이라고 함) ──
  "4-2-5": {
    calc: (r, lv): Draft => {
      const n = int(r, 2, 9);
      const form = pick(r, lv === 1 ? (["1a", "a1"] as const) : (["0a", "a0", "1a", "a1"] as const));
      const text = form === "1a" ? `1 × ${n}` : form === "a1" ? `${n} × 1` : form === "0a" ? `0 × ${n}` : `${n} × 0`;
      const ans = form.includes("0") ? 0 : n;
      const slip = form.includes("0") ? n : 1;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${josa(text, "은", "는")} 얼마일까?`,
        text: `${text} = □`,
        scene: { kind: "number_sentence", text },
        choices: lv === 1 ? shuffled(r, [String(ans), String(slip), String(n + 1)]) : null,
        answer: String(ans),
        traps: { [String(slip)]: "4-2-5:a" },
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 다시 생각해 볼까? 곱셈은 '몇 개씩 몇 묶음'이야.",
          form.includes("0") ? "0개씩 들어 있으면, 묶음이 많아도 들어 있는 것이 없어." : "1개씩 들어 있으면, 묶음 수만큼만 있어.",
          form.includes("0") ? "아무것도 없는 것을 몇 번 모아도 그대로야." : "한 묶음에 하나씩이니 묶음 수를 세면 돼.",
          "그렇게 생각한 수를 답으로 써.",
        ],
        reveal: form.includes("0") ? `0이 있는 곱은 늘 0이야. ${text} = 0.` : `1개씩 ${n}묶음이나 ${n}개씩 1묶음은 ${josa(n, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const n = int(r, 3, 9);
      const zero = lv !== 1 && r() < 0.6;
      return {
        format: "story",
        say: zero ? `빈 접시가 ${n}개 있어. 접시마다 사과가 0개씩 있으면, 사과는 모두 몇 개일까?` : `접시가 ${n}개 있고, 접시마다 사과가 1개씩 있어. 사과는 모두 몇 개일까?`,
        text: zero ? `0개씩 ${n}접시, 모두?` : `1개씩 ${n}접시, 모두?`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [String(n), "1", "0"]) : null,
        answer: zero ? "0" : String(n),
        traps: zero ? { [String(n)]: "4-2-5:a" } : { "1": "4-2-5:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 접시 하나에 사과가 몇 개인지 들어.",
          zero ? "접시가 모두 비어 있어." : "접시마다 하나씩이니 접시 수만큼 있어.",
          zero ? "빈 접시는 아무리 많아도 사과가 생기지 않아." : "접시를 하나씩 짚으며 사과를 세어 봐.",
          "곱셈식으로 나타내 확인해.",
        ],
        reveal: zero ? `0 × ${n} = 0. 사과는 하나도 없어.` : `1 × ${n} = ${n}. 사과는 ${n}개야.`,
      };
    },
    think: [
      (r) => {
        const n = int(r, 3, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `0 × ${n}` },
          say: `0 × ${josa(n, "은", "는")} 왜 0일까?`,
          text: `0 × ${josa(n, "이", "가")} 0인 까닭은?`,
          good: `0개씩 ${n}묶음은 아무것도 없어서요`,
          bad: `${josa(n, "이", "가")} 그대로 남아서요`,
          trap: "4-2-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 0개씩 묶음을 그려 봐.",
            "묶음 안에 아무것도 없어.",
            "빈 묶음을 여러 개 모아도 아무것도 없어.",
            "아무것도 없다는 까닭을 골라.",
          ],
          reveal: `0개씩 ${n}묶음은 아무것도 없어서 0이야.`,
        });
      },
      (r) => {
        const n = int(r, 3, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `1 × ${n}` },
          intro: `자룡이가 1 × ${josa(n, "을", "를")} 계산했어.`,
          right: `"1개씩 ${n}묶음이니까 ${josa(n, "이야", "야")}."`,
          wrong: `"1단이니까 답도 1이야."`,
          check: "1개씩 몇 묶음인지 생각해 봐.",
          revealRight: `1 × ${n} = ${n}. 자룡이 말이 맞아.`,
          revealWrong: `1개씩 ${n}묶음은 ${n}개야. 1 × ${n} = ${josa(n, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-2-6 곱셈표, 바꾸어 곱하기 (오개념 a 3×7과 7×3이 다르다고 함) ──
  "4-2-6": {
    calc: (r, lv): Draft => {
      const a = int(r, 2, 9);
      let b = int(r, 2, 9);
      if (b === a) b = a === 9 ? 8 : a + 1;
      if (lv === 1) {
        const right = `${b} × ${a}`;
        return {
          format: "choose",
          say: `${a} × ${b} = ${josa(a * b, "이야", "야")}. 곱이 같은 식은 무엇일까?`,
          text: `${a} × ${josa(b, "과", "와")} 곱이 같은 식은?`,
          scene: { kind: "number_sentence", text: `${a} × ${b} = ${a * b}` },
          choices: shuffled(r, [right, `${b} + ${a}`, `${b} × ${a === 9 ? a - 1 : a + 1}`]),
          answer: right,
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 생각해 볼까? 두 수를 바꾸어 곱해 봐.",
            "곱셈은 두 수의 순서를 바꾸어도 곱이 같아.",
            "보기마다 계산해서 같은 곱을 찾아도 돼.",
            "곱이 같은 식을 골라.",
          ],
          reveal: `${a} × ${josa(b, "과", "와")} ${b} × ${josa(a, "은", "는")} 곱이 ${josa(a * b, "으로", "로")} 같아.`,
        };
      }
      // 곱셈표 일부에서 ? 칸
      const r0 = int(r, 2, 7);
      const c0 = int(r, 2, 7);
      const qr = int(r, 0, 2);
      const qc = int(r, 0, 2);
      const rows: string[][] = [["×", ...[0, 1, 2].map((j) => String(c0 + j))], ...[0, 1, 2].map((i) => [String(r0 + i), ...[0, 1, 2].map((j) => (i === qr && j === qc ? "?" : String((r0 + i) * (c0 + j))))])];
      const ans = (r0 + qr) * (c0 + qc);
      return {
        format: "number",
        say: "곱셈표의 ? 칸에 들어갈 수는 무엇일까?",
        text: "곱셈표의 ? 칸은?",
        scene: { kind: "table", rows, rowHead: true },
        choices: null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? ? 칸의 줄 첫 칸과 칸 맨 위의 수를 찾아.",
          "그 두 수를 곱하면 돼.",
          lv === 3 ? "옆 칸이나 위 칸에서 얼마씩 커지는지로도 알 수 있어." : "구구를 차례로 말해 봐.",
          "곱한 수를 써.",
        ],
        reveal: `${r0 + qr} × ${c0 + qc} = ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 2, 9);
      let b = int(r, 2, 9);
      if (b === a) b = a === 9 ? 8 : a + 1;
      const same = "똑같아요";
      return {
        format: "story",
        say: `자룡이는 사탕 ${a}개씩 ${b}봉지, 친구는 사탕 ${b}개씩 ${a}봉지를 가지고 있어. 누구 사탕이 더 많을까?`,
        text: `자룡이 ${a}개씩 ${b}봉지, 친구 ${b}개씩 ${a}봉지`,
        scene: null,
        choices: shuffled(r, ["자룡이", "친구", same]),
        answer: same,
        traps: lv === 1 ? {} : { 자룡이: "4-2-6:a", 친구: "4-2-6:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 두 사람의 사탕을 곱셈식으로 나타내 봐.",
          `${a} × ${josa(b, "과", "와")} ${b} × ${josa(a, "을", "를")} 계산해 봐.`,
          "곱셈은 두 수를 바꾸어 곱해도 곱이 같아.",
          "두 곱을 비교해서 골라.",
        ],
        reveal: `${a} × ${b} = ${b} × ${a} = ${a * b}. 둘 다 ${a * b}개로 똑같아.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 3, 6);
        const b = int(r, 7, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${b} × ${a}` },
          say: `${a} × ${b} = ${josa(a * b, "인", "인")} 걸 알아. ${b} × ${josa(a, "은", "는")} 어떻게 알 수 있을까?`,
          text: `${a} × ${josa(b, "을", "를")} 알 때 ${b} × ${josa(a, "은", "는")}?`,
          good: "순서를 바꾸어 곱해도 같아서 바로 알아요",
          bad: "순서가 다르니 처음부터 다시 구해요",
          trap: "4-2-6:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 곱셈표에서 두 칸을 찾아 비교해 봐.",
            `${a}개씩 ${b}줄을 옆으로 돌리면 ${b}개씩 ${a}줄이 돼.`,
            "돌려도 개수는 변하지 않아.",
            "바로 알 수 있는 방법을 골라.",
          ],
          reveal: `${b} × ${a} = ${a} × ${b} = ${a * b}. 순서를 바꾸어 곱해도 같아.`,
        });
      },
      (r) => {
        const a = int(r, 3, 6);
        const b = int(r, 7, 9);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} × ${b} ○ ${b} × ${a}` },
          intro: "자룡이가 두 곱셈식을 비교했어.",
          right: `"둘 다 ${josa(a * b, "이라서", "라서")} 같아."`,
          wrong: `"순서가 다르니까 곱도 달라."`,
          check: "두 식을 각각 계산해 봐.",
          revealRight: `${a} × ${b} = ${b} × ${a} = ${a * b}. 자룡이 말이 맞아.`,
          revealWrong: `계산해 보면 둘 다 ${josa(a * b, "이야", "야")}. 순서를 바꾸어 곱해도 같아.`,
        });
      },
    ],
  },

  // ── 4-2-7 곱셈 이야기 문제 (오개념 a 수만 보고 더함) ──
  "4-2-7": {
    calc: (r, lv): Draft => {
      const a = int(r, 3, 9);
      const b = int(r, 3, 9);
      const thing = pick(r, ["연필", "공책", "색종이"]);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `한 상자에 ${josa(thing, "이", "가")} ${a}개씩 들어 있어. ${b}상자에는 ${josa(thing, "이", "가")} 모두 몇 개일까?`,
        text: `${a}개씩 ${b}상자, 모두?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, a * b, [a + b, a * b + a], 1, 100) : null,
        answer: String(a * b),
        traps: { [String(a + b)]: "4-2-7:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 들어 볼까? 상자마다 같은 수씩 들어 있어.",
          "같은 수가 여러 번 있으면 곱셈으로 구해.",
          `${a}개씩 ${b}번이니까 ${a} × ${josa(b, "을", "를")} 해 봐.`,
          `${a}단에서 답을 찾아.`,
        ],
        reveal: `${a} × ${b} = ${a * b}. 모두 ${a * b}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 3, 9);
      const b = int(r, 3, 9);
      return {
        format: "story",
        say: `의자가 한 줄에 ${a}개씩 ${b}줄 놓여 있어. 의자는 모두 몇 개일까?`,
        text: `${a}개씩 ${b}줄, 모두?`,
        scene: lv === 1 && a * b <= 30 ? { kind: "equal_groups", thing: "별", groups: b, each: a } : null,
        choices: lv === 1 ? numChoices(r, a * b, [a + b, a * b - a], 1, 100) : null,
        answer: String(a * b),
        traps: { [String(a + b)]: "4-2-7:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 줄마다 같은 수씩 있어.",
          "같은 수가 여러 번 있으면 곱셈으로 구해.",
          `${a}개씩 ${b}줄이니까 곱셈식으로 나타내 봐.`,
          `${a}단에서 답을 찾아.`,
        ],
        reveal: `${a} × ${b} = ${a * b}. 의자는 모두 ${a * b}개야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 4, 9);
        const b = int(r, 3, 6);
        return strategy(r, {
          scene: null,
          say: `"한 봉지에 귤이 ${a}개씩, ${b}봉지." 이 이야기는 어떤 식으로 풀까?`,
          text: `${a}개씩 ${b}봉지, 어떤 식?`,
          good: `${a} × ${b}`,
          bad: `${a} + ${b}`,
          trap: "4-2-7:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 귤이 몇 개씩, 몇 번 있는지 들어 봐.",
            `${a}개씩 묶음이 ${b}개야.`,
            "같은 수씩 여러 묶음이면 곱셈이야.",
            "곱셈식을 골라.",
          ],
          reveal: `같은 수(${a}개)가 ${b}번 있으니 ${a} × ${b} = ${a * b}.`,
        });
      },
      (r) => {
        const a = int(r, 4, 9);
        const b = int(r, 3, 6);
        return mistake(r, {
          scene: null,
          intro: `"꽃병 ${b}개에 꽃이 ${a}송이씩 꽂혀 있어. 꽃은 모두 몇 송이?" 자룡이가 답했어.`,
          right: `"${a} × ${b} = ${josa(a * b, "이니까", "니까")} ${a * b}송이야."`,
          wrong: `"${a} + ${b} = ${josa(a + b, "이니까", "니까")} ${a + b}송이야."`,
          check: "꽃병마다 몇 송이씩인지 생각해 봐.",
          revealRight: `${a}송이씩 ${b}개니까 곱셈이야. 자룡이 말이 맞아.`,
          revealWrong: `${a}송이씩 ${b}번이니까 곱셈이야. ${a} × ${b} = ${a * b}송이.`,
        });
      },
    ],
  },
};

/** 낱말 뒤 조사만 (따옴표 안에 낱말을 넣을 때) */
function particle(w: string, withBatchim: string, without: string) {
  return josa(w, withBatchim, without).slice(w.length);
}
