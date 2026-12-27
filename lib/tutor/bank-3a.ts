/**
 * 수업 퀴즈 문제 틀: 3단계(2학년 1학기) 1·2단원 (9-6). 세 자리 수, 여러 가지 도형.
 * 규칙은 items.ts 머리말과 같다: 난이도 1 = 작은 수·보기 고르기, 2 = 숫자 누르기·넓은 범위, 3 = 헷갈리기 쉬운 모양.
 * 힌트 L1~L4는 정답을 말하지 않는다. 오개념 함정 id는 curriculum.ts의 오개념 순서(a, b …)를 따른다.
 */

import { josa, type OutlineKind, type Rand, type Scene } from "./diagnosis";
import { FAST_CHOOSE, FAST_MANIPULATE, FAST_STORY, SINO, byLevel, int, mistake, numChoices, pick, shuffled, strategy, type Bank, type Draft, type Hints } from "./item-kit";

// ───────────────────────── 3-1 세 자리 수 ─────────────────────────

/** 세 자리 수 읽기 (305 → 삼백오, 110 → 백십) */
export function sinoRead(n: number): string {
  const h = Math.floor(n / 100);
  const t = Math.floor(n / 10) % 10;
  const o = n % 10;
  const part = (d: number, unit: string) => (d === 0 ? "" : (d === 1 && unit ? "" : SINO[d]) + unit);
  return part(h, "백") + part(t, "십") + part(o, "");
}

const PLACE = ["일", "십", "백"] as const;
const placeValue = (n: number, p: 0 | 1 | 2) => Math.floor(n / 10 ** p) % 10;

/** 서로 다르고 0이 아닌 세 숫자로 된 세 자리 수 */
function distinctDigits(r: Rand): number {
  const [h, t, o] = shuffled(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
  return h * 100 + t * 10 + o;
}

const threeHints = (what: string): Hints => [
  `괜찮아, ${what} 다시 볼까? 백 모형, 십 모형, 일 모형을 따로 세어 봐.`,
  "백 모형 하나는 100, 십 모형 하나는 10, 일 모형 하나는 1이야.",
  "백 모형 수를 백의 자리에, 십 모형 수를 십의 자리에, 일 모형 수를 일의 자리에 써.",
  "없는 자리는 0으로 채워서 세 자리로 써.",
];

// ───────────────────────── 3-2 여러 가지 도형 ─────────────────────────

const SHAPE_ANSWER = ["삼각형", "사각형", "원", "셋 다 아니에요"] as const;
const NAME_OF: Partial<Record<OutlineKind, string>> = {
  triangle: "삼각형",
  right_triangle: "삼각형",
  thin_triangle: "삼각형",
  square: "사각형",
  rectangle: "사각형",
  quad: "사각형",
  parallelogram: "사각형",
  circle: "원",
};
/** 예가 아닌 도형과 헷갈리는 이름 (오개념) */
const LOOKALIKE: Partial<Record<OutlineKind, [string, string]>> = {
  open_triangle: ["삼각형", "3-2-1:a"],
  curved_triangle: ["삼각형", "3-2-1:a"],
  open_square: ["사각형", "3-2-1:a"],
  ellipse: ["원", "3-2-1:b"],
};
const SIDES: Partial<Record<OutlineKind, number>> = { triangle: 3, right_triangle: 3, thin_triangle: 3, square: 4, rectangle: 4, quad: 4, parallelogram: 4 };
const one = (shape: OutlineKind, rotation = 0): Scene => ({ kind: "outline", items: [{ shape, rotation }] });

const COL = ["왼쪽", "가운데", "오른쪽"] as const;
/** 가려진 쌓기나무 수: 뒷줄에서 위·앞·오른쪽이 모두 막힌 것 */
function hiddenCubes(front: number[], back: number[]): number {
  let n = 0;
  back.forEach((h, c) => {
    for (let z = 0; z < h; z++) if (h > z + 1 && (front[c] ?? 0) > z && (back[c + 1] ?? 0) > z) n++;
  });
  return n;
}
const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export const BANK_3A: Record<string, Bank> = {
  // ── 3-1-1 100 (오개념 a 100을 '1010'이나 '십십'으로 생각) ──
  "3-1-1": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const m = pick(r, [90, 91, 92, 93, 94, 95, 96, 97, 98, 99]);
        return {
          format: "number",
          say: `100은 ${m}보다 얼마 큰 수일까?`,
          text: `100은 ${m}보다 얼마 큰 수?`,
          scene: null,
          choices: null,
          answer: String(100 - m),
          traps: {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 100은 99 바로 다음 수야.",
            `${m}에서 100까지 몇 번 뛰어야 하는지 세어 봐.`,
            m === 90 ? "십 모형 하나만큼 뛰면 돼." : "하나씩 이어 세면서 손가락을 펴 봐.",
            "편 손가락 수가 답이야.",
          ],
          reveal: `${m}에서 ${100 - m}만큼 더 가면 100이야.`,
        };
      }
      const kind = lv === 1 ? "tens" : pick(r, ["tens", "after99", "after90"] as const);
      const say = kind === "tens" ? "10이 10개인 수는 얼마일까?" : kind === "after99" ? "99보다 1 큰 수는 무엇일까?" : "90보다 10 큰 수는 무엇일까?";
      return {
        format: lv === 1 ? "choose" : "number",
        say,
        text: say,
        scene: kind === "tens" ? { kind: "blocks", hundreds: 0, tens: 10, ones: 0 } : null,
        choices: lv === 1 ? shuffled(r, ["100", "1010", "20"]) : null,
        answer: "100",
        traps: kind === "after99" ? { "910": "2-1-3:a" } : { "1010": "3-1-1:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 생각해 볼까? 10을 그대로 이어 붙이면 안 돼.",
          "10, 20, 30… 하고 10씩 세어 봐.",
          "90 다음 10을 더 세면 새로운 수가 돼. 세 자리 수야.",
          "백이라고 읽는 수를 써.",
        ],
        reveal: "10이 10개이면 100이야. 백이라고 읽어. 99보다 1 큰 수, 90보다 10 큰 수도 100이야.",
      };
    },
    story: (r, lv): Draft => {
      if (lv === 3) {
        const k = int(r, 4, 9);
        return {
          format: "story",
          say: `자룡이는 10원짜리 동전을 ${k}개 가지고 있어. 100원이 되려면 10원짜리가 몇 개 더 있어야 할까?`,
          text: `10원짜리 ${k}개. 100원이 되려면 몇 개 더?`,
          scene: null,
          choices: null,
          answer: String(10 - k),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까? 100원은 10원짜리 몇 개일까?",
            "10원짜리 동전으로 10, 20, 30… 하고 100까지 세어 봐.",
            `100원이 되는 동전 수에서 가진 ${k}개를 빼 봐.`,
            "남은 수가 답이야.",
          ],
          reveal: `100원은 10원짜리 10개야. ${k}개 있으니까 ${10 - k}개 더 있어야 해.`,
        };
      }
      return {
        format: "story",
        say: "저금통에 10원짜리 동전이 10개 있어. 모두 얼마일까?",
        text: "10원짜리 10개, 모두 얼마?",
        scene: null,
        choices: lv === 1 ? shuffled(r, ["100원", "1010원", "20원"]) : null,
        answer: lv === 1 ? "100원" : "100",
        traps: lv === 1 ? { "1010원": "3-1-1:a" } : { "1010": "3-1-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "동전을 하나씩 짚으며 10, 20, 30… 하고 세어 봐.",
          "열 번째 동전까지 세어 봐.",
          "마지막에 말한 수가 답이야.",
        ],
        reveal: "10원짜리 10개는 100원이야.",
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "blocks", hundreds: 0, tens: 10, ones: 0 },
          say: "십 모형 10개가 왜 100일까?",
          text: "십 모형 10개가 100인 까닭은?",
          good: "10씩 열 번 세면 100이 돼요",
          bad: "10을 10개 붙이면 1010이에요",
          trap: "3-1-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 숫자를 이어 붙이면 수가 너무 커져.",
            "10, 20, 30… 하고 10씩 세어 봐.",
            "열 번째에 말하는 수를 생각해 봐.",
            "10씩 세는 방법을 골라.",
          ],
          reveal: "10, 20, … 90, 100. 10씩 열 번 세면 100이야.",
        }),
      (r) =>
        mistake(r, {
          scene: { kind: "blocks", hundreds: 0, tens: 10, ones: 0 },
          intro: "자룡이가 십 모형 10개를 보고 말했어.",
          right: '"10이 10개니까 100, 백이야."',
          wrong: '"10이 10개니까 십십이야."',
          check: "10씩 세어서 확인해 봐.",
          revealRight: "10이 10개면 100. 자룡이 말이 맞아.",
          revealWrong: "10이 10개인 수는 100이야. 백이라고 읽어.",
        }),
    ],
  },

  // ── 3-1-2 몇백 (오개념 a 300을 '30'이나 '3100'으로 씀) ──
  "3-1-2": {
    calc: (r, lv): Draft => {
      const h = int(r, 2, lv === 3 ? 8 : 9);
      if (lv === 3) {
        const ans = (h + 1) * 100;
        return {
          format: "choose",
          say: `${h * 100}보다 100 큰 수는 무엇일까?`,
          text: `${h * 100}보다 100 큰 수는?`,
          scene: null,
          choices: shuffled(r, [String(ans), `${h}100`, String(h * 100 + 10)]),
          answer: String(ans),
          traps: { [`${h}100`]: "3-1-2:a" },
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 볼까? 100을 그대로 붙이면 네 자리가 돼.",
            "100 큰 수는 백 모형이 하나 더 있는 수야.",
            "백의 자리 숫자만 1 커져.",
            "세 자리 수를 골라.",
          ],
          reveal: `${h * 100}은 100이 ${h}개. 하나 더 있으면 100이 ${h + 1}개라서 ${josa(ans, "이야", "야")}.`,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: lv === 1 ? "백 모형이 몇 개 있어. 모두 얼마일까?" : `100이 ${h}개인 수는 얼마일까?`,
        text: lv === 1 ? "백 모형, 모두 얼마?" : `100이 ${h}개인 수는?`,
        scene: lv === 1 ? { kind: "blocks", hundreds: h, tens: 0, ones: 0 } : null,
        choices: lv === 1 ? shuffled(r, [String(h * 100), String(h * 10), `${h}100`]) : null,
        answer: String(h * 100),
        traps: { [String(h * 10)]: "3-1-2:a", [`${h}100`]: "3-1-2:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 생각해 볼까? 100이 하나씩 늘어날 때마다 수가 어떻게 될까?",
          "백부터 시작해서 100씩 커지게 세어 봐.",
          "100이 몇 개인지가 백의 자리 숫자야. 십의 자리와 일의 자리는 0이야.",
          "세 자리 수로 써.",
        ],
        reveal: `100이 ${h}개이면 ${josa(h * 100, "이야", "야")}. ${sinoRead(h * 100)}이라고 읽어.`,
      };
    },
    story: (r, lv): Draft => {
      const h = int(r, 2, 9);
      return {
        format: "story",
        say: `자룡이는 100원짜리 동전을 ${h}개 가지고 있어. 모두 얼마일까?`,
        text: `100원짜리 ${h}개, 모두 얼마?`,
        scene: lv === 3 ? null : { kind: "blocks", hundreds: h, tens: 0, ones: 0 },
        choices: lv === 1 ? shuffled(r, [String(h * 100), String(h * 10), `${h}100`]) : null,
        answer: String(h * 100),
        traps: { [String(h * 10)]: "3-1-2:a", [`${h}100`]: "3-1-2:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "동전을 하나씩 짚을 때마다 100씩 커지게 세어 봐.",
          "마지막 동전까지 세어 봐.",
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `100원짜리 ${h}개는 ${h * 100}원이야.`,
      };
    },
    think: [
      (r) => {
        const h = int(r, 2, 9);
        return strategy(r, {
          scene: { kind: "blocks", hundreds: h, tens: 0, ones: 0 },
          say: `${josa(h * 100, "을", "를")} 바르게 설명한 것은 무엇일까?`,
          text: `${josa(h * 100, "을", "를")} 설명하면?`,
          good: `100이 ${h}개예요`,
          bad: `10이 ${h}개예요`,
          trap: "3-1-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 10이 몇 개인 수는 두 자리 수야.",
            "그림의 모형 하나는 100이야.",
            "모형이 몇 개인지 세어 봐.",
            "100으로 설명한 것을 골라.",
          ],
          reveal: `${josa(h * 100, "은", "는")} 100이 ${h}개인 수야.`,
        });
      },
      (r) => {
        const h = int(r, 2, 9);
        return mistake(r, {
          scene: null,
          intro: `자룡이가 '100이 ${h}개인 수'를 숫자로 썼어.`,
          right: `"${h * 100}."`,
          wrong: `"${h}100."`,
          check: "세 자리 수인지 봐.",
          revealRight: `100이 ${h}개인 수는 ${h * 100}. 자룡이 말이 맞아.`,
          revealWrong: `${h}에 100을 붙여 쓰면 네 자리가 돼. 100이 ${h}개인 수는 ${josa(h * 100, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-1-3 세 자리 수 읽고 쓰기 (오개념 a 305를 '3005'·'35'로 씀) ──
  "3-1-3": {
    calc: (r, lv): Draft => {
      const h = int(r, 1, 9);
      const t = lv === 1 ? int(r, 1, 9) : 0;
      const o = int(r, 1, 9);
      const n = h * 100 + t * 10 + o;
      const traps: Record<string, string> = lv === 1 ? {} : { [`${h}00${o}`]: "3-1-3:a", [`${h}${o}`]: "3-1-3:a" };
      if (lv === 3) {
        return {
          format: "number",
          say: `${quotedRead(n)} 숫자로 눌러 볼까?`,
          text: `${quotedRead(n)} 숫자로`,
          scene: null,
          choices: null,
          answer: String(n),
          traps,
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 들어 볼까? '백' 앞의 수, '십' 앞의 수, 마지막 수를 나눠 들어 봐.",
            "'십'이라는 말이 없으면 십의 자리는 0이야.",
            "백의 자리, 십의 자리, 일의 자리를 차례로 써.",
            "세 자리 수로 써. 0을 빼먹지 마.",
          ],
          reveal: `${josa(sinoRead(n), "은", "는")} 100이 ${h}개, 10이 0개, 1이 ${o}개라서 ${josa(n, "이야", "야")}.`,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: "수 모형이 나타내는 수는 얼마일까?",
        text: "수 모형이 나타내는 수는?",
        scene: { kind: "blocks", hundreds: h, tens: t, ones: o },
        choices: lv === 1 ? numChoices(r, n, [h * 100 + o * 10 + t, n + 100, n + 10], 100, 999) : null,
        answer: String(n),
        traps,
        fastSeconds: FAST_MANIPULATE,
        hints: threeHints("그림을"),
        reveal: `100이 ${h}개, 10이 ${t}개, 1이 ${o}개라서 ${josa(n, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const h = int(r, 1, 9);
      const o = int(r, 1, 9);
      const n = h * 100 + o;
      return {
        format: "story",
        say: `구슬을 100개씩 ${h}상자에 담고, ${o}개가 남았어. 구슬은 모두 몇 개일까?`,
        text: `100개씩 ${h}상자와 ${o}개. 모두 몇 개?`,
        scene: lv === 3 ? null : { kind: "blocks", hundreds: h, tens: 0, ones: o },
        choices: lv === 1 ? shuffled(r, [String(n), `${h}00${o}`, `${h}${o}`]) : null,
        answer: String(n),
        traps: { [`${h}00${o}`]: "3-1-3:a", [`${h}${o}`]: "3-1-3:a" },
        fastSeconds: FAST_STORY,
        hints: threeHints("이야기를"),
        reveal: `100이 ${h}개, 10은 없고, 1이 ${o}개라서 ${n}개야.`,
      };
    },
    think: [
      (r) => {
        const h = int(r, 2, 9);
        const o = int(r, 1, 9);
        const n = h * 100 + o;
        return strategy(r, {
          scene: { kind: "blocks", hundreds: h, tens: 0, ones: o },
          say: `${josa(n, "을", "를")} 바르게 설명한 것은 무엇일까?`,
          text: `${josa(n, "을", "를")} 설명하면?`,
          good: `100이 ${h}개, 10이 0개, 1이 ${o}개예요`,
          bad: `100이 ${h}개, 1이 ${o}개라서 ${josa(`${h}${o}`, "이에요", "예요")}`,
          trap: "3-1-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 십의 자리가 비어 있으면 어떻게 쓸까?",
            "빈 자리는 0으로 채워야 세 자리 수가 돼.",
            "백·십·일 자리를 모두 말한 것을 찾아봐.",
            "0을 빼먹지 않은 것을 골라.",
          ],
          reveal: `${josa(n, "은", "는")} 십의 자리가 0이야. 0을 빼먹으면 두 자리 수가 돼.`,
        });
      },
      (r) => {
        const h = int(r, 2, 9);
        const o = int(r, 1, 9);
        const n = h * 100 + o;
        return mistake(r, {
          scene: null,
          intro: `자룡이가 ${quotedRead(n)} 숫자로 썼어.`,
          right: `"${n}."`,
          wrong: `"${h}00${o}."`,
          check: "세 자리 수인지, 빈 자리에 0을 넣었는지 봐.",
          revealRight: `${josa(sinoRead(n), "은", "는")} ${n}. 자룡이 말이 맞아.`,
          revealWrong: `${h}00 뒤에 ${josa(o, "을", "를")} 붙이면 네 자리가 돼. 세 자리로 ${josa(n, "이라고", "라고")} 써.`,
        });
      },
    ],
  },

  // ── 3-1-4 자리값 (오개념 a 525의 두 5가 같은 값이라고 함) ──
  "3-1-4": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const a = int(r, 2, 9);
        const b = pick(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
        const n = a * 100 + b * 10 + a;
        const askHundreds = r() < 0.6;
        return {
          format: "number",
          say: `${n}에서 ${askHundreds ? "백" : "일"}의 자리 숫자 ${josa(a, "은", "는")} 얼마를 나타낼까?`,
          text: `${n}: ${askHundreds ? "백" : "일"}의 자리 ${a}의 값은?`,
          scene: null,
          choices: null,
          answer: String(askHundreds ? a * 100 : a),
          traps: askHundreds ? { [String(a)]: "3-1-4:a" } : { [String(a * 100)]: "3-1-4:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 볼까? 같은 숫자라도 자리에 따라 값이 달라.",
            "백의 자리 숫자는 100이 몇 개인지, 일의 자리 숫자는 1이 몇 개인지 알려 줘.",
            `${askHundreds ? "백의 자리" : "일의 자리"}가 맞는지 손가락으로 가리켜 봐.`,
            "그 자리의 값을 써.",
          ],
          reveal: `${n}에서 백의 자리 ${josa(a, "은", "는")} ${a * 100}, 일의 자리 ${josa(a, "은", "는")} ${josa(a, "을", "를")} 나타내.`,
        };
      }
      const n = distinctDigits(r);
      const p = pick(r, [0, 1, 2] as const);
      const d = placeValue(n, p);
      if (lv === 1) {
        return {
          format: "choose",
          say: `${n}에서 ${PLACE[p]}의 자리 숫자는 무엇일까?`,
          text: `${n}의 ${PLACE[p]}의 자리 숫자는?`,
          scene: null,
          choices: shuffled(r, [0, 1, 2].map((k) => String(placeValue(n, k as 0 | 1 | 2)))),
          answer: String(d),
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 볼까? 세 자리 수는 왼쪽부터 백, 십, 일의 자리야.",
            "가장 왼쪽이 백의 자리, 가운데가 십의 자리, 가장 오른쪽이 일의 자리야.",
            `${PLACE[p]}의 자리를 손가락으로 가리켜 봐.`,
            "가리킨 숫자를 골라.",
          ],
          reveal: `${n}에서 ${PLACE[p]}의 자리 숫자는 ${josa(d, "이야", "야")}.`,
        };
      }
      const value = d * 10 ** p;
      return {
        format: "number",
        say: `${n}에서 숫자 ${josa(d, "은", "는")} 얼마를 나타낼까?`,
        text: `${n}에서 ${d}의 값은?`,
        scene: null,
        choices: null,
        answer: String(value),
        traps: p === 0 ? {} : { [String(d)]: "3-1-4:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 숫자가 어느 자리에 있는지 먼저 봐.",
          "백의 자리 숫자는 백이 몇 개, 십의 자리 숫자는 십이 몇 개, 일의 자리 숫자는 일이 몇 개인지 알려 줘.",
          `${josa(d, "이", "가")} 있는 자리를 찾아 그 자리의 값으로 바꿔 봐.`,
          "그 자리의 값을 써.",
        ],
        reveal: `${josa(d, "은", "는")} ${PLACE[p]}의 자리에 있어서 ${josa(value, "을", "를")} 나타내.`,
      };
    },
    story: (r, lv): Draft => {
      const n = distinctDigits(r);
      const t = placeValue(n, 1);
      return {
        format: "story",
        say: `자룡이가 줄넘기를 ${n}번 했어. ${n}에서 십의 자리 숫자 ${josa(t, "은", "는")} 얼마를 나타낼까?`,
        text: `${n}에서 십의 자리 ${t}의 값은?`,
        scene: lv === 1 ? { kind: "blocks", hundreds: placeValue(n, 2), tens: t, ones: placeValue(n, 0) } : null,
        choices: lv === 1 ? shuffled(r, [String(t), String(t * 10), String(t * 100)]) : null,
        answer: String(t * 10),
        traps: { [String(t)]: "3-1-4:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "십의 자리 숫자는 십이 몇 개인지 알려 줘.",
          "십을 그 숫자만큼 세어 봐.",
          "센 값이 답이야.",
        ],
        reveal: `십의 자리 ${josa(t, "은", "는")} 10이 ${t}개라서 ${josa(t * 10, "을", "를")} 나타내.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 2, 9);
        const b = pick(r, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
        const n = a * 100 + b * 10 + a;
        return strategy(r, {
          scene: { kind: "number_sentence", text: String(n) },
          say: `${n}에서 두 ${josa(a, "은", "는")} 같은 값일까?`,
          text: `${n}의 두 ${a}, 같은 값일까?`,
          good: `백의 자리 ${josa(a, "은", "는")} ${a * 100}, 일의 자리 ${josa(a, "은", "는")} ${josa(a, "이에요", "예요")}`,
          bad: `둘 다 ${josa(a, "이라서", "라서")} 같아요`,
          trap: "3-1-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 같은 숫자도 자리가 다르면 값이 달라.",
            "백의 자리 숫자는 100이 몇 개인지 알려 줘.",
            "일의 자리 숫자는 1이 몇 개인지 알려 줘.",
            "자리로 설명한 것을 골라.",
          ],
          reveal: `백의 자리 ${josa(a, "은", "는")} ${a * 100}, 일의 자리 ${josa(a, "은", "는")} ${josa(a, "이야", "야")}. 자리가 달라서 값이 달라.`,
        });
      },
      (r) => {
        const n = distinctDigits(r);
        const h = placeValue(n, 2);
        return mistake(r, {
          scene: { kind: "number_sentence", text: String(n) },
          intro: `자룡이가 ${n}의 백의 자리 숫자를 보고 말했어.`,
          right: `"${josa(h, "은", "는")} ${josa(h * 100, "을", "를")} 나타내."`,
          wrong: `"${josa(h, "은", "는")} ${josa(h * 10, "을", "를")} 나타내."`,
          check: "백의 자리 숫자는 100이 몇 개인지 알려 준다는 걸 떠올려 봐.",
          revealRight: `백의 자리 ${josa(h, "은", "는")} ${h * 100}. 자룡이 말이 맞아.`,
          revealWrong: `백의 자리 ${josa(h, "은", "는")} 100이 ${h}개라서 ${josa(h * 100, "을", "를")} 나타내.`,
        });
      },
    ],
  },

  // ── 3-1-5 1·10·100씩 뛰어 세기 (오개념 a 199 다음을 '1100'이라고 함) ──
  "3-1-5": {
    calc: (r, lv): Draft => {
      let step: number;
      let start: number;
      if (lv === 1) {
        step = pick(r, [10, 100]);
        start = step === 100 ? int(r, 1, 5) * 100 + int(r, 0, 99) : int(r, 1, 9) * 100 + int(r, 0, 5) * 10 + int(r, 0, 9);
      } else if (lv === 2) {
        step = 10;
        start = int(r, 1, 8) * 100 + 60 + int(r, 0, 9); // 몇백을 넘는다
      } else {
        step = 1;
        start = int(r, 1, 8) * 100 + 97;
      }
      const seq = [0, 1, 2].map((i) => start + step * i);
      const ans = start + step * 3;
      const prev = seq[2];
      const h = Math.floor(prev / 100);
      const traps: Record<string, string> = Math.floor(ans / 100) !== h ? { [`${h}${String(prev % 100 + step).padStart(2, "0")}`]: "3-1-5:a" } : {};
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${step}씩 뛰어 세고 있어. ${seq.join(", ")}, 다음 수는 무엇일까?`,
        text: `${seq.join(", ")}, □`,
        scene: { kind: "number_sentence", text: `${seq.join(", ")}, □` },
        choices: lv === 1 ? numChoices(r, ans, [ans + step, prev + 1, ans - 1], 100, 999) : null,
        answer: String(ans),
        traps,
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 볼까? 뛰어 셀 때마다 한 자리의 숫자가 1씩 커져.",
          `${step}씩 뛰면 ${step === 1 ? "일" : step === 10 ? "십" : "백"}의 자리 숫자가 1씩 커져.`,
          "그 자리가 9에서 1 커지면 0이 되고, 바로 왼쪽 자리가 1 커져.",
          "세 자리 수로 써.",
        ],
        reveal: `${prev}에서 ${step} 뛰면 ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const step = lv === 1 ? 100 : 10;
      const start = lv === 3 ? int(r, 1, 7) * 100 + 70 : int(r, 1, 5) * 100 + int(r, 0, 5) * 10;
      const seq = [0, 1, 2].map((i) => start + step * i);
      const ans = start + step * 3;
      const h = Math.floor(seq[2] / 100);
      return {
        format: "story",
        say: `자룡이가 날마다 저금통에 ${step}원씩 넣어. 저금통의 돈이 ${seq.join("원, ")}원이 됐어. 다음 날에는 얼마가 될까?`,
        text: `${step}원씩: ${seq.join(", ")}, 다음 날은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + step, ans - 1], 100, 999) : null,
        answer: String(ans),
        traps: Math.floor(ans / 100) !== h ? { [`${h}${(seq[2] % 100) + step}`]: "3-1-5:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 날마다 같은 만큼 늘어나.",
          `${step}씩 커지면 어느 자리가 바뀌는지 봐.`,
          "그 자리가 9에서 1 커지면 0이 되고, 바로 왼쪽 자리가 1 커져.",
          "세 자리 수로 써.",
        ],
        reveal: `${seq[2]}에서 ${step} 커지면 ${josa(ans, "이야", "야")}. ${ans}원이 돼.`,
      };
    },
    think: [
      (r) => {
        const start = int(r, 1, 8) * 100 + int(r, 1, 5) * 10 + int(r, 0, 9);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${start}, ${start + 10}, ${start + 20}` },
          say: "10씩 뛰어 세면 어느 자리 숫자가 바뀔까?",
          text: "10씩 뛰어 세면 바뀌는 자리는?",
          good: "십의 자리 숫자가 1씩 커져요",
          bad: "일의 자리 숫자가 1씩 커져요",
          trap: null,
          hints: [
            "괜찮아, 수를 다시 볼까? 세 수에서 바뀌는 숫자를 찾아봐.",
            "일의 자리 숫자는 그대로인지 봐.",
            "10은 십의 자리의 1이야.",
            "바뀌는 자리를 골라.",
          ],
          reveal: "10씩 뛰어 세면 십의 자리 숫자가 1씩 커져. 일의 자리는 그대로야.",
        });
      },
      (r) => {
        const h = int(r, 1, 8);
        const seq = [h * 100 + 70, h * 100 + 80, h * 100 + 90];
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${seq.join(", ")}, □` },
          intro: "자룡이가 10씩 뛰어 센 다음 수를 말했어.",
          right: `"${josa((h + 1) * 100, "이야", "야")}."`,
          wrong: `"${h}100이야."`,
          check: "십의 자리가 9에서 1 커지면 어떻게 되는지 생각해 봐.",
          revealRight: `90에서 10 커지면 100이 되니까 백의 자리가 1 커져. ${(h + 1) * 100}. 자룡이 말이 맞아.`,
          revealWrong: `십의 자리가 9에서 1 커지면 0이 되고 백의 자리가 1 커져. ${josa((h + 1) * 100, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-1-6 세 자리 수 비교 (오개념 a 낮은 자리가 큰 쪽이 크다고 판단 (298 > 301)) ──
  "3-1-6": {
    calc: (r, lv): Draft => {
      let a: number;
      let b: number;
      if (lv === 1) {
        a = int(r, 1, 4) * 100 + int(r, 0, 99);
        b = int(r, 6, 9) * 100 + int(r, 0, 99);
      } else if (lv === 2) {
        const h = int(r, 1, 9);
        a = h * 100 + int(r, 0, 4) * 10 + int(r, 0, 9);
        b = h * 100 + int(r, 5, 9) * 10 + int(r, 0, 9);
      } else {
        const h = int(r, 1, 8);
        a = h * 100 + int(r, 6, 9) * 10 + int(r, 5, 9);
        b = (h + 1) * 100 + int(r, 0, 3) * 10 + int(r, 0, 4);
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
        traps: lv === 3 ? { [String(askBig ? a : b)]: "3-1-6:a" } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 두 수를 다시 볼까?",
          "가장 높은 자리, 백의 자리부터 비교해.",
          "백의 자리가 같으면 십의 자리를, 그것도 같으면 일의 자리를 비교해.",
          `높은 자리에서 먼저 ${askBig ? "큰" : "작은"} 쪽을 골라.`,
        ],
        reveal:
          Math.floor(a / 100) !== Math.floor(b / 100)
            ? `백의 자리를 보면 ${josa(b, "이", "가")} 더 커. 낮은 자리는 보지 않아도 돼.`
            : `백의 자리가 같으니 십의 자리를 비교해. ${josa(b, "이", "가")} ${a}보다 커.`,
      };
    },
    story: (r, lv): Draft => {
      const h = int(r, 1, 8);
      const [lo, hi] =
        lv === 3 ? [h * 100 + int(r, 60, 99), (h + 1) * 100 + int(r, 0, 30)] : lv === 2 ? [h * 100 + int(r, 10, 49), h * 100 + int(r, 50, 99)] : [int(r, 100, 399), int(r, 600, 999)];
      const jWins = r() < 0.5;
      const askMore = lv === 1 || r() < 0.5;
      const answer = askMore === jWins ? "자룡이" : "친구";
      const other = answer === "자룡이" ? "친구" : "자룡이";
      return {
        format: "story",
        say: `한 달 동안 자룡이는 줄넘기를 ${jWins ? hi : lo}번, 친구는 ${jWins ? lo : hi}번 했어. 누가 더 ${askMore ? "많이" : "적게"} 했을까?`,
        text: `자룡이 ${jWins ? hi : lo}번, 친구 ${jWins ? lo : hi}번. 누가 더 ${askMore ? "많이" : "적게"}?`,
        scene: null,
        choices: ["자룡이", "친구"],
        answer,
        traps: lv === 3 ? { [other]: "3-1-6:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까?",
          "백의 자리부터 비교해.",
          "백의 자리가 같으면 그다음 자리를 비교해.",
          `더 ${askMore ? "큰" : "작은"} 수를 한 사람을 골라.`,
        ],
        reveal: `${josa(hi, "이", "가")} ${lo}보다 커. 그래서 ${josa(answer, "이", "가")} 더 ${askMore ? "많이" : "적게"} 했어.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "세 자리 수의 크기를 비교할 때 어느 자리부터 봐야 할까?",
          text: "세 자리 수 비교, 어느 자리부터?",
          good: "백의 자리부터 봐요",
          bad: "일의 자리부터 봐요",
          trap: "3-1-6:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 298과 301 중 어느 쪽이 더 많을까?",
            "백 하나는 일의 자리 9보다 훨씬 커.",
            "높은 자리가 크면 낮은 자리와 상관없이 더 커.",
            "높은 자리부터 보는 방법을 골라.",
          ],
          reveal: "높은 자리일수록 값이 커서, 백의 자리부터 비교해. 같을 때만 다음 자리를 봐.",
        }),
      (r) => {
        const h = int(r, 1, 8);
        const a = h * 100 + 90 + int(r, 5, 9);
        const b = (h + 1) * 100 + int(r, 1, 4);
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a}  ${b}` },
          intro: `자룡이가 ${josa(a, "과", "와")} ${josa(b, "을", "를")} 비교했어.`,
          right: `"백의 자리가 ${h + 1}인 ${josa(b, "이", "가")} 더 커."`,
          wrong: `"${josa(a, "은", "는")} 9가 많으니까 더 커."`,
          check: "백의 자리부터 비교해 봐.",
          revealRight: `백의 자리를 보면 ${josa(b, "이", "가")} 더 커. 자룡이 말이 맞아.`,
          revealWrong: `백의 자리를 먼저 봐야 해. ${josa(b, "은", "는")} 백의 자리가 ${josa(h + 1, "이라서", "라서")} ${a}보다 커.`,
        });
      },
    ],
  },

  // ── 3-2-1 삼각형·사각형·원 (오개념 a 열리거나 굽은 선이 있어도 삼각형이라 함, b 길쭉한 타원도 원이라 함) ──
  "3-2-1": {
    calc: (r, lv): Draft => {
      const shape = pick(
        r,
        byLevel<OutlineKind[]>(
          lv,
          ["triangle", "square", "rectangle", "circle"],
          ["open_triangle", "curved_triangle", "ellipse", "open_square", "triangle", "circle"],
          ["thin_triangle", "right_triangle", "quad", "parallelogram", "pentagon", "ellipse", "curved_triangle"],
        ),
      );
      const answer = NAME_OF[shape] ?? "셋 다 아니에요";
      const look = LOOKALIKE[shape];
      return {
        format: "choose",
        say: "이 도형의 이름은 무엇일까?",
        text: "이 도형의 이름은?",
        scene: one(shape, lv === 3 ? pick(r, [0, 20, 35]) : 0),
        choices: [...SHAPE_ANSWER],
        answer,
        traps: look ? { [look[0]]: look[1] } : {},
        fastSeconds: FAST_CHOOSE,
        hints: [
          "괜찮아, 도형을 다시 볼까? 선이 모두 곧은지, 끊어진 곳은 없는지 봐.",
          "곧은 선 몇 개로 빈틈없이 둘러싸였는지 세어 봐.",
          "둥근 도형은 어느 쪽으로 봐도 똑같이 동그래야 해. 길쭉하면 안 돼.",
          "선이 끊어지거나 굽었으면 어느 이름도 붙일 수 없어.",
        ],
        reveal:
          answer === "셋 다 아니에요"
            ? shape === "pentagon"
              ? "곧은 선이 5개라서 삼각형도 사각형도 아니야."
              : shape === "ellipse"
                ? "길쭉하게 둥근 모양은 원이 아니야. 원은 어느 쪽으로 봐도 똑같이 동그래."
                : "선이 끊어졌거나 굽은 선이 있으면 삼각형도 사각형도 아니야."
            : `곧은 선과 꼭짓점을 보면 ${josa(answer, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const kind = byLevel(lv, pick(r, ["closed3", "closed4"] as const), pick(r, ["open3", "closed3"] as const), pick(r, ["egg", "open3", "bent3"] as const));
      const said: Record<typeof kind, [string, string, boolean, string | null]> = {
        closed3: ["막대 3개의 끝을 모두 이어 붙여서 모양을 만들었어. 이 모양은 삼각형일까?", "삼각형", true, null],
        closed4: ["막대 4개의 끝을 모두 이어 붙여서 모양을 만들었어. 이 모양은 사각형일까?", "사각형", true, null],
        open3: ["막대 3개로 모양을 만들었는데 한 곳이 이어지지 않고 벌어졌어. 이 모양은 삼각형일까?", "삼각형", false, "3-2-1:a"],
        bent3: ["곧은 막대 2개와 휘어진 끈 1개로 둘러싼 모양을 만들었어. 이 모양은 삼각형일까?", "삼각형", false, "3-2-1:a"],
        egg: ["달걀처럼 길쭉하게 둥근 모양을 그렸어. 이 모양은 원일까?", "원", false, "3-2-1:b"],
      };
      const [say, name, yes, trap] = said[kind];
      const right = yes ? `${name}이에요` : `${name}이 아니에요`;
      const wrong = yes ? `${name}이 아니에요` : `${name}이에요`;
      return {
        format: "story",
        say,
        text: say,
        scene: lv === 1 ? one(kind === "closed3" ? "triangle" : "square") : null,
        choices: shuffled(r, [right, wrong]),
        answer: right,
        traps: trap ? { [wrong]: trap } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 모양을 머릿속에 그려 봐.",
          "삼각형·사각형은 곧은 선으로 빈틈없이 둘러싸여 있어야 해.",
          "원은 어느 쪽으로 봐도 똑같이 동그래.",
          "도형의 약속에 맞는지 생각해서 골라.",
        ],
        reveal: yes
          ? `곧은 선으로 빈틈없이 둘러싸였으니 ${name}이야.`
          : kind === "egg"
            ? "길쭉한 모양은 원이 아니야. 원은 어느 쪽으로 봐도 똑같이 동그래."
            : "끊어지거나 굽은 선이 있으면 삼각형이 아니야. 곧은 선 3개로 빈틈없이 둘러싸여야 해.",
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "outline", items: [{ shape: "triangle", rotation: 0 }, { shape: pick(r, ["open_triangle", "curved_triangle"] as OutlineKind[]), rotation: 0 }] },
          say: "어떤 도형이 삼각형인지 어떻게 알 수 있을까?",
          text: "삼각형인지 어떻게 알까?",
          good: "곧은 선 3개로 빈틈없이 둘러싸였는지 봐요",
          bad: "뾰족한 곳이 있으면 삼각형이에요",
          trap: "3-2-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 그림의 오른쪽 도형도 뾰족한 곳이 있지?",
            "삼각형이 되려면 선이 모두 곧아야 해.",
            "끊어진 곳 없이 둘러싸여 있어야 해.",
            "곧은 선과 둘러싸임으로 말한 것을 골라.",
          ],
          reveal: "삼각형은 곧은 선 3개로 빈틈없이 둘러싸인 도형이야. 선이 끊어지거나 굽으면 삼각형이 아니야.",
        }),
      (r) =>
        mistake(r, {
          scene: one("ellipse"),
          intro: "자룡이가 길쭉하게 둥근 도형을 보고 말했어.",
          right: '"길쭉해서 원이 아니야."',
          wrong: '"둥그니까 원이야."',
          check: "원은 어느 쪽으로 봐도 똑같이 동그랗다는 걸 떠올려 봐.",
          revealRight: "길쭉한 모양은 원이 아니야. 자룡이 말이 맞아.",
          revealWrong: "둥글어도 길쭉하면 원이 아니야. 원은 어느 쪽으로 봐도 똑같이 동그래.",
        }),
    ],
  },

  // ── 3-2-2 변과 꼭짓점의 수 (오개념 a 기울어지거나 길쭉하면 다른 도형이라 함) ──
  "3-2-2": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const a = int(r, 1, 3);
        const b = int(r, 1, 3);
        const what = pick(r, ["변", "꼭짓점"]);
        return {
          format: "number",
          say: `삼각형 ${a}개와 사각형 ${b}개가 있어. ${josa(what, "은", "는")} 모두 몇 개일까?`,
          text: `삼각형 ${a}개, 사각형 ${b}개의 ${what}, 모두?`,
          scene: { kind: "outline", items: [{ shape: "triangle", rotation: 0 }, { shape: "square", rotation: 0 }] },
          choices: null,
          answer: String(3 * a + 4 * b),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            `괜찮아, 도형마다 ${josa(what, "이", "가")} 몇 개인지 먼저 생각해 봐.`,
            `삼각형은 ${what} 3개, 사각형은 ${what} 4개야.`,
            "삼각형들의 것과 사각형들의 것을 따로 세어 봐.",
            "두 수를 더해.",
          ],
          reveal: `삼각형 ${a}개는 ${3 * a}개, 사각형 ${b}개는 ${4 * b}개. 모두 ${3 * a + 4 * b}개야.`,
        };
      }
      const shape = pick(r, ["triangle", "right_triangle", "thin_triangle", "square", "rectangle", "quad", "parallelogram"] as OutlineKind[]);
      const what = pick(r, ["변", "꼭짓점"]);
      const n = SIDES[shape]!;
      return {
        format: lv === 1 ? "choose" : "number",
        say: `이 도형의 ${josa(what, "은", "는")} 몇 개일까?`,
        text: `이 도형의 ${what}, 몇 개?`,
        scene: one(shape, lv === 2 ? pick(r, [0, 25, 40]) : 0),
        choices: lv === 1 ? shuffled(r, ["3", "4", "5"]) : null,
        answer: String(n),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 도형을 다시 볼까?",
          what === "변" ? "변은 도형을 둘러싼 곧은 선이야." : "꼭짓점은 두 변이 만나는 뾰족한 곳이야.",
          what === "변" ? "곧은 선을 하나씩 손가락으로 따라가며 세어 봐." : "뾰족한 곳을 하나씩 짚으며 세어 봐.",
          "짚은 횟수가 답이야.",
        ],
        reveal: `이 도형은 ${josa(what, "이", "가")} ${n}개야. ${n === 3 ? "삼각형" : "사각형"}이야.`,
      };
    },
    story: (r, lv): Draft => {
      if (lv === 3) {
        return {
          format: "story",
          say: "사각형 모양 색종이를 마주 보는 꼭짓점끼리 이어 잘랐더니 삼각형 2개가 됐어. 두 삼각형의 꼭짓점은 모두 몇 개일까?",
          text: "사각형을 잘라 삼각형 2개. 꼭짓점은 모두?",
          scene: null,
          choices: null,
          answer: "6",
          traps: { "4": "3-2-2:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까? 잘라서 생긴 도형을 세어 봐.",
            "삼각형 하나에는 꼭짓점이 3개야.",
            "삼각형이 2개니까 3을 두 번 더해.",
            "더한 수가 답이야.",
          ],
          reveal: "삼각형 하나에 꼭짓점이 3개, 2개면 3 + 3 = 6개야.",
        };
      }
      const shape = pick(r, ["rectangle", "thin_triangle", "parallelogram"] as OutlineKind[]);
      const n = SIDES[shape]!;
      return {
        format: "story",
        say: `자룡이가 ${shape === "thin_triangle" ? "아주 길쭉한" : "옆으로 길쭉한"} 색종이를 잘랐어. 이 색종이의 꼭짓점은 몇 개일까?`,
        text: "길쭉한 색종이, 꼭짓점은 몇 개?",
        scene: one(shape, lv === 2 ? 30 : 0),
        choices: lv === 1 ? shuffled(r, ["3", "4", "5"]) : null,
        answer: String(n),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 그림을 다시 볼까? 길쭉해도 꼭짓점 수는 그대로 세면 돼.",
          "꼭짓점은 두 변이 만나는 뾰족한 곳이야.",
          "뾰족한 곳을 하나씩 짚으며 세어 봐.",
          "짚은 횟수가 답이야.",
        ],
        reveal: `꼭짓점이 ${n}개라서 ${n === 3 ? "삼각형" : "사각형"}이야. 길쭉해도 같아.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: one("thin_triangle", pick(r, [0, 30])),
          say: "아주 길쭉한 이 도형도 삼각형일까?",
          text: "길쭉한 이 도형도 삼각형일까?",
          good: "변과 꼭짓점이 3개씩이라서 삼각형이에요",
          bad: "길쭉하면 다른 도형이에요",
          trap: "3-2-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 도형의 이름은 무엇으로 정할까?",
            "모양이 길쭉한지가 아니라 변과 꼭짓점의 수로 정해.",
            "변과 꼭짓점을 세어 봐.",
            "변과 꼭짓점으로 말한 것을 골라.",
          ],
          reveal: "길쭉해도 변 3개, 꼭짓점 3개면 삼각형이야. 삼각형끼리는 변과 꼭짓점이 3개씩이라는 게 같아.",
        }),
      (r) =>
        mistake(r, {
          scene: one("rectangle", pick(r, [0, 30])),
          intro: "자룡이가 길쭉한 도형을 보고 말했어.",
          right: '"변과 꼭짓점이 4개씩이니까 사각형이야."',
          wrong: '"길쭉하니까 사각형이 아니야."',
          check: "변과 꼭짓점을 세어 봐.",
          revealRight: "변 4개, 꼭짓점 4개라서 사각형이야. 자룡이 말이 맞아.",
          revealWrong: "길쭉해도 변과 꼭짓점이 4개씩이면 사각형이야.",
        }),
    ],
  },

  // ── 3-2-3 칠교 (오개념 a 돌린 조각은 다른 조각이라 함) ──
  "3-2-3": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const rot = pick(r, [90, 180, 270]);
        const right = "같은 조각이에요";
        const wrong = "다른 조각이에요";
        return {
          format: "choose",
          say: "칠교 조각 두 개야. 오른쪽 조각은 왼쪽 조각을 돌려 놓은 거야. 두 조각은 같은 조각일까?",
          text: "돌려 놓은 조각, 같은 조각일까?",
          scene: { kind: "outline", items: [{ shape: "right_triangle", rotation: 0 }, { shape: "right_triangle", rotation: rot }] },
          choices: shuffled(r, [right, wrong]),
          answer: right,
          traps: { [wrong]: "3-2-3:a" },
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 볼까? 두 조각의 크기와 모양을 비교해 봐.",
            "한 조각을 빙글 돌리면 다른 조각과 겹쳐질까?",
            "돌려도 변의 길이와 꼭짓점 수는 그대로야.",
            "겹쳐지는지 생각해서 골라.",
          ],
          reveal: "돌려 놓아도 크기와 모양이 똑같아서 같은 조각이야.",
        };
      }
      const [say, ans] = pick(r, [
        ["칠교 조각은 모두 몇 개일까?", 7],
        ["칠교 조각 중 삼각형 조각은 몇 개일까?", 5],
        ["칠교 조각 중 사각형 조각은 몇 개일까?", 2],
        ["칠교 조각 중 가장 큰 삼각형 조각은 몇 개일까?", 2],
      ] as [string, number][]);
      return {
        format: lv === 1 ? "choose" : "number",
        say,
        text: say,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1, ans + 2], 1, 9) : null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 칠교판을 떠올려 볼까?",
          "칠교판에는 큰 삼각형, 중간 삼각형, 작은 삼각형, 정사각형, 기울어진 사각형이 있어.",
          "조각을 하나씩 짚으며 물은 조각만 골라 봐.",
          "고른 조각의 수가 답이야.",
        ],
        reveal: `큰 삼각형 2개, 중간 삼각형 1개, 작은 삼각형 2개, 사각형 2개. 그래서 답은 ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const k = int(r, 1, 4);
      return {
        format: "story",
        say: `자룡이가 칠교 조각 중 삼각형 조각 ${k}개로 집 모양을 만들었어. 남은 삼각형 조각은 몇 개일까?`,
        text: `삼각형 조각 ${k}개를 썼어. 남은 삼각형 조각은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, 5 - k, [7 - k, 6 - k], 0, 9) : null,
        answer: String(5 - k),
        traps: { [String(7 - k)]: "3-2-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 삼각형 조각만 생각해.",
          "칠교판의 삼각형 조각을 큰 것, 중간 것, 작은 것으로 나눠 세어 봐.",
          `삼각형 조각 수에서 쓴 ${k}개를 빼 봐.`,
          "남은 수가 답이야.",
        ],
        reveal: `삼각형 조각은 5개야. ${k}개를 썼으니 ${5 - k}개가 남아.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "outline", items: [{ shape: "right_triangle", rotation: 0 }, { shape: "right_triangle", rotation: pick(r, [90, 180]) }] },
          say: "모양을 만들다가 조각이 안 맞으면 어떻게 하면 좋을까?",
          text: "조각이 안 맞으면 어떻게 할까?",
          good: "조각을 돌리거나 뒤집어서 맞춰 봐요",
          bad: "다른 조각이 필요하니까 그만둬요",
          trap: "3-2-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 그림의 두 조각은 같은 조각일까?",
            "조각을 돌리면 놓인 방향이 바뀌어.",
            "방향이 바뀌어도 조각은 그대로야.",
            "조각을 움직여 보는 방법을 골라.",
          ],
          reveal: "조각은 돌리거나 뒤집어도 같은 조각이야. 방향을 바꿔 가며 맞춰 봐.",
        }),
      (r) =>
        mistake(r, {
          scene: { kind: "outline", items: [{ shape: "parallelogram", rotation: 0 }, { shape: "parallelogram", rotation: 180 }] },
          intro: "자룡이가 두 조각을 보고 말했어.",
          right: '"돌리면 겹쳐지니까 같은 조각이야."',
          wrong: '"놓인 방향이 다르니까 다른 조각이야."',
          check: "한 조각을 돌리면 다른 조각과 겹쳐지는지 생각해 봐.",
          revealRight: "돌리면 꼭 겹쳐져. 같은 조각이야. 자룡이 말이 맞아.",
          revealWrong: "방향만 다르고 돌리면 꼭 겹쳐져. 같은 조각이야.",
        }),
    ],
  },

  // ── 3-2-4 쌓기나무 (오개념 a 안 보이는 뒤쪽 쌓기나무를 빼먹음, b 오른쪽·왼쪽 기준을 바꿔 생각하지 못함) ──
  "3-2-4": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const front = [int(r, 1, 3), int(r, 1, 3), int(r, 1, 3)];
        const col = int(r, 0, 2);
        const level = int(r, 0, front[col] - 1);
        const answer = `${COL[col]} ${level + 1}층`;
        const swapped = col === 1 ? `${COL[col]} ${level === 0 ? 2 : level}층` : `${COL[2 - col]} ${level + 1}층`;
        const third = `${COL[col === 1 ? 0 : 1]} ${level === 0 ? 2 : 1}층`;
        return {
          format: "choose",
          say: "빨간 쌓기나무는 어디에 있을까? 내가 보는 쪽에서 말해 줘.",
          text: "빨간 쌓기나무는 어디에?",
          scene: { kind: "cubes", front, back: [0, 0, 0], mark: { row: "front", col, level } },
          choices: shuffled(r, [...new Set([answer, swapped, third])]),
          answer,
          traps: col !== 1 ? { [swapped]: "3-2-4:b" } : {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 볼까? 내 왼손 쪽이 왼쪽, 오른손 쪽이 오른쪽이야.",
            "빨간 쌓기나무가 왼쪽·가운데·오른쪽 중 어느 줄에 있는지 봐.",
            "맨 아래가 1층이야. 아래에서부터 세어 올라가 봐.",
            "줄과 층을 함께 맞춰 골라.",
          ],
          reveal: `빨간 쌓기나무는 ${COL[col]} 줄의 ${level + 1}층에 있어.`,
        };
      }
      const front = lv === 1 ? [int(r, 1, 3), int(r, 1, 3), int(r, 0, 2)] : [int(r, 1, 2), int(r, 0, 2), int(r, 0, 1)];
      const back = lv === 1 ? [0, 0, 0] : [int(r, 2, 3), int(r, 2, 3), int(r, 1, 2)];
      const n = total(front) + total(back);
      const hidden = hiddenCubes(front, back);
      return {
        format: lv === 1 ? "choose" : "number",
        say: lv === 1 ? "쌓기나무는 모두 몇 개일까?" : "쌓기나무는 모두 몇 개일까? 보이지 않는 것도 생각해 봐.",
        text: "쌓기나무는 모두 몇 개?",
        scene: { kind: "cubes", front, back, mark: null },
        choices: lv === 1 ? numChoices(r, n, [n + 1, n - 1], 1, 20) : null,
        answer: String(n),
        traps: hidden > 0 ? { [String(n - hidden)]: "3-2-4:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 그림을 다시 볼까? 줄마다 몇 층인지 봐.",
          "위에 쌓인 쌓기나무 아래에는 반드시 받치는 쌓기나무가 있어.",
          lv === 1 ? "왼쪽 줄부터 줄마다 몇 개인지 세어 더해 봐." : "앞줄과 뒷줄을 따로, 줄마다 층수를 세어 더해 봐.",
          "가려진 것까지 모두 더한 수가 답이야.",
        ],
        reveal: hidden > 0 ? `보이지 않게 가려진 쌓기나무가 ${hidden}개 있어. 모두 더하면 ${n}개야.` : `줄마다 층수를 더하면 모두 ${n}개야.`,
      };
    },
    story: (r, lv): Draft => {
      if (lv === 3) {
        const side = pick(r, ["오른쪽", "왼쪽"]);
        const other = side === "오른쪽" ? "왼쪽" : "오른쪽";
        return {
          format: "story",
          say: `자룡이와 친구가 책상을 사이에 두고 마주 보고 앉았어. 친구가 "내 ${side}에 쌓기나무를 놓아 줘"라고 했어. 자룡이가 보기에는 어느 쪽에 놓아야 할까?`,
          text: `마주 본 친구의 ${side}, 자룡이가 보기에는?`,
          scene: null,
          choices: [`자룡이의 ${side}`, `자룡이의 ${other}`],
          answer: `자룡이의 ${other}`,
          traps: { [`자룡이의 ${side}`]: "3-2-4:b" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까? 두 사람은 마주 보고 있어.",
            "마주 보면 내 오른손과 친구의 오른손은 서로 반대쪽에 있어.",
            "손을 들고 친구가 되어 앉아 본다고 생각해 봐.",
            "친구 쪽에서 본 방향을 자룡이 쪽으로 바꿔서 골라.",
          ],
          reveal: `마주 보면 방향이 반대야. 친구의 ${josa(side, "은", "는")} 자룡이의 ${josa(other, "이야", "야")}.`,
        };
      }
      const a = int(r, 2, 4);
      const b = int(r, 1, a);
      const c = lv === 2 ? int(r, 1, b) : 0;
      const ans = a + b + c;
      return {
        format: "story",
        say:
          lv === 2
            ? `자룡이가 1층에 쌓기나무 ${a}개를 한 줄로 놓고, 그 위 2층에 ${b}개, 3층에 ${c}개를 올렸어. 쌓기나무는 모두 몇 개일까?`
            : `자룡이가 1층에 쌓기나무 ${a}개를 한 줄로 놓고, 그 위 2층에 ${b}개를 올렸어. 쌓기나무는 모두 몇 개일까?`,
        text: lv === 2 ? `1층 ${a}개, 2층 ${b}개, 3층 ${c}개. 모두?` : `1층 ${a}개, 2층 ${b}개. 모두?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1, a], 1, 20) : null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 층마다 몇 개인지 들어 봐.",
          "1층부터 차례로 층마다의 수를 더하면 돼.",
          "1층과 2층을 먼저 더하고, 남은 층을 더해.",
          "모두 더한 수가 답이야.",
        ],
        reveal: lv === 2 ? `${a} + ${b} + ${c} = ${ans}. 모두 ${ans}개야.` : `${a} + ${b} = ${ans}. 모두 ${ans}개야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "cubes", front: [1, 1, 0], back: [2, 2, pick(r, [1, 2])], mark: null },
          say: "그림의 쌓기나무를 셀 때 무엇을 생각해야 할까?",
          text: "쌓기나무를 셀 때 생각할 것은?",
          good: "앞이나 위에 가려진 것도 세요",
          bad: "보이는 것만 세요",
          trap: "3-2-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 2층 쌓기나무는 공중에 떠 있을 수 있을까?",
            "위에 있는 쌓기나무 아래에는 받치는 것이 있어야 해.",
            "앞의 쌓기나무 뒤에 숨은 것이 있을 수 있어.",
            "가려진 것까지 생각하는 방법을 골라.",
          ],
          reveal: "위의 쌓기나무를 받치는 것이 뒤에 가려져 있을 수 있어. 보이지 않아도 세야 해.",
        }),
      (r) => {
        const side = pick(r, ["오른쪽", "왼쪽"]);
        const other = side === "오른쪽" ? "왼쪽" : "오른쪽";
        return mistake(r, {
          scene: null,
          intro: "자룡이가 마주 보고 앉은 친구에게 말했어.",
          right: `"네 ${josa(side, "은", "는")} 내 ${josa(other, "이야", "야")}."`,
          wrong: `"네 ${josa(side, "은", "는")} 내 ${josa(side, "과", "와")} 같아."`,
          check: "마주 보면 방향이 어떻게 되는지 생각해 봐.",
          revealRight: `마주 보면 방향이 반대야. 자룡이 말이 맞아.`,
          revealWrong: `마주 보면 방향이 반대야. 친구의 ${josa(side, "은", "는")} 자룡이의 ${josa(other, "이야", "야")}.`,
        });
      },
    ],
  },
};

/** '삼백오'를 처럼 읽기 말에 조사를 붙인다 */
function quotedRead(n: number): string {
  const w = sinoRead(n);
  return `'${w}'${josa(w, "을", "를").slice(w.length)}`;
}
