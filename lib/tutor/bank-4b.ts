/**
 * 수업 퀴즈 문제 틀: 4단계(2학년 2학기) 3~6단원 (9-7). 길이(m), 시각과 시간, 표와 그래프, 규칙 찾기.
 * 규칙은 items.ts 머리말과 같다. 수 한계: 길이 1000, 나머지 100.
 */

import { josa, type Rand } from "./diagnosis";
import { FAST_CHOOSE, FAST_MANIPULATE, FAST_STORY, int, mistake, numChoices, pick, shuffled, strategy, type Bank, type Draft } from "./item-kit";

// ───────────────────────── 4-3 길이 (m) ─────────────────────────

const mcm = (m: number, cm: number) => (cm === 0 ? `${m} m` : `${m} m ${cm} cm`);
/** m·cm를 cm로 바꿀 때의 실수: 5 m 1 cm → 51, 1 m 20 cm → 1020, 1 m 20 cm → 12 */
function mcmTraps(m: number, cm: number): Record<string, string> {
  const t: Record<string, string> = {};
  if (cm < 10) t[`${m}${cm}`] = "4-3-1:a";
  else t[`${m}0${cm}`] = "4-3-1:a";
  if (cm % 10 === 0) t[`${m}${cm / 10}`] = "4-3-1:a";
  delete t[String(m * 100 + cm)];
  return t;
}

// ───────────────────────── 4-4 시각과 시간 ─────────────────────────

const hourOf = (h: number) => ((h - 1 + 12) % 12) + 1;
const timeSay = (h: number, m: number) => (m === 0 ? `${h}시` : `${h}시 ${m}분`);
const DAYS_IN = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LONG_MONTHS = [1, 3, 5, 7, 8, 10, 12];
const SHORT_MONTHS = [4, 6, 9, 11];

// ───────────────────────── 4-5 표와 그래프 ─────────────────────────

const SURVEYS = [
  { topic: "좋아하는 과일", items: ["사과", "귤", "포도", "딸기"] },
  { topic: "좋아하는 계절", items: ["봄", "여름", "가을", "겨울"] },
  { topic: "좋아하는 동물", items: ["강아지", "고양이", "토끼", "햄스터"] },
  { topic: "좋아하는 색깔", items: ["빨강", "파랑", "노랑", "초록"] },
];
/** 항목 4개, 서로 다른 개수 (가장 많은 것·적은 것이 하나씩) */
function survey(r: Rand, max = 7) {
  const s = pick(r, SURVEYS);
  const counts = shuffled(r, [1, 2, 3, 4, 5, 6, 7].filter((n) => n <= max)).slice(0, 4);
  return { topic: s.topic, labels: s.items, counts };
}
const tableRows = (topic: string, labels: string[], counts: (number | null)[], total: number | null) => [
  [topic.replace("좋아하는 ", ""), ...labels, "합계"],
  ["학생 수(명)", ...counts.map((c) => (c === null ? "?" : String(c))), total === null ? "?" : String(total)],
];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

// ───────────────────────── 4-6 규칙 ─────────────────────────

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export const BANK_4B: Record<string, Bank> = {
  // ── 4-3-1 1 m = 100 cm (오개념 a 1 m 20 cm를 '1020 cm'나 '12 cm'로 바꿈) ──
  "4-3-1": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        return {
          format: "choose",
          say: "1 m는 몇 cm일까?",
          text: "1 m = □ cm",
          scene: null,
          choices: shuffled(r, ["100", "10", "1000"]),
          answer: "100",
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 1 cm 눈금이 아주 많이 모여야 1 m가 돼.",
            "10 cm짜리 막대를 10개 이으면 1 m야.",
            "10 cm가 10개면 몇 cm인지 계산해 봐.",
            "그 수를 골라.",
          ],
          reveal: "1 m는 100 cm야. 10 cm 막대 10개를 이은 길이야.",
        };
      }
      const m = int(r, 1, 7);
      const cm = pick(r, [int(r, 1, 9), int(r, 1, 9) * 10 + int(r, 1, 9), int(r, 1, 9) * 10]);
      const total = m * 100 + cm;
      if (lv === 2) {
        return {
          format: "number",
          say: `${mcm(m, cm)}는 몇 cm일까?`,
          text: `${mcm(m, cm)} = □ cm`,
          scene: null,
          choices: null,
          answer: String(total),
          traps: mcmTraps(m, cm),
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 해 볼까? m를 먼저 cm로 바꿔.",
            "1 m는 100 cm야.",
            `${m} m는 100 cm가 ${m}개야. 거기에 남은 cm를 더해.`,
            "더한 수가 답이야.",
          ],
          reveal: `${m} m = ${m * 100} cm. ${m * 100} + ${cm} = ${total}. 그래서 ${total} cm야.`,
        };
      }
      return {
        format: "number",
        say: `${total} cm는 몇 m 몇 cm일까? □ m ${cm} cm에서 □는 얼마일까?`,
        text: `${total} cm = □ m ${cm} cm`,
        scene: null,
        choices: null,
        answer: String(m),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 생각해 볼까? 100 cm가 모일 때마다 m가 늘어나.",
          `${total} cm 안에 100 cm가 몇 번 들어 있는지 봐.`,
          "백의 자리 숫자를 살펴봐.",
          "100 cm가 들어 있는 횟수가 m야.",
        ],
        reveal: `${total} cm는 100 cm가 ${m}번, 그리고 ${cm} cm야. ${mcm(m, cm)}.`,
      };
    },
    story: (r, lv): Draft => {
      const m = int(r, 1, 3);
      const cm = int(r, 1, 9) * 10 + (lv === 1 ? 0 : int(r, 1, 9));
      const total = m * 100 + cm;
      return {
        format: "story",
        say: `거실 소파의 길이는 ${mcm(m, cm)}야. 소파의 길이는 몇 cm일까?`,
        text: `${mcm(m, cm)} = □ cm`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [String(total), String(m * 10 + cm / 10), String(total + 100)]) : null,
        answer: String(total),
        traps: mcmTraps(m, cm),
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? m와 cm가 섞여 있어.",
          "1 m는 100 cm야.",
          `${m} m를 cm로 바꾸고 남은 cm를 더해.`,
          "더한 수가 답이야.",
        ],
        reveal: `${m} m = ${m * 100} cm. ${m * 100} + ${cm} = ${total}. 소파는 ${total} cm야.`,
      };
    },
    think: [
      (r) => {
        const m = int(r, 1, 5);
        const cm = int(r, 1, 9);
        return strategy(r, {
          scene: null,
          say: `${mcm(m, cm)}를 cm로 바꾸는 바른 방법은 무엇일까?`,
          text: `${mcm(m, cm)}를 cm로?`,
          good: `${m * 100} cm에 ${cm} cm를 더해요`,
          bad: `${josa(m, "과", "와")} ${josa(cm, "을", "를")} 붙여 써요`,
          trap: "4-3-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 붙여 쓰면 길이가 아주 달라져.",
            "1 m는 100 cm야.",
            "m를 먼저 cm로 바꿔야 cm끼리 더할 수 있어.",
            "바꾼 뒤 더하는 방법을 골라.",
          ],
          reveal: `${m} m = ${m * 100} cm. 여기에 ${cm} cm를 더하면 ${m * 100 + cm} cm야.`,
        });
      },
      (r) => {
        const m = int(r, 1, 3);
        const cm = int(r, 2, 9) * 10;
        return mistake(r, {
          scene: null,
          intro: `자룡이가 ${mcm(m, cm)}를 cm로 바꿨어.`,
          right: `"${m * 100 + cm} cm야."`,
          wrong: `"${m}0${cm} cm야."`,
          check: "1 m가 몇 cm인지 떠올려 봐.",
          revealRight: `${m} m는 ${m * 100} cm라서 ${m * 100 + cm} cm. 자룡이 말이 맞아.`,
          revealWrong: `${m} m는 ${m * 100} cm야. ${cm} cm를 더하면 ${m * 100 + cm} cm야.`,
        });
      },
    ],
  },

  // ── 4-3-2 m 어림 (오개념 없음) ──
  "4-3-2": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        const [thing, right, w1, w2] = pick(r, [
          ["교실 문의 높이", "약 2 m", "약 20 m", "약 2 cm"],
          ["버스의 길이", "약 10 m", "약 1 m", "약 10 cm"],
          ["침대의 길이", "약 2 m", "약 20 m", "약 20 cm"],
          ["연필의 길이", "약 15 cm", "약 15 m", "약 1 m"],
        ] as const);
        return {
          format: "choose",
          say: `${josa(thing, "은", "는")} 약 얼마일까?`,
          text: `${josa(thing, "은", "는")}?`,
          scene: null,
          choices: shuffled(r, [right, w1, w2]),
          answer: right,
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 1 m는 어른이 양팔을 벌린 길이쯤이야.",
            "1 cm는 손가락 너비쯤이야.",
            "그 물건을 떠올리고 양팔이나 손가락으로 재 본다고 생각해 봐.",
            "알맞은 길이를 골라.",
          ],
          reveal: `${josa(thing, "은", "는")} ${right}쯤이야.`,
        };
      }
      const k = int(r, 3, 9);
      if (lv === 2) {
        return {
          format: "number",
          say: `자룡이가 양팔을 벌린 길이가 약 1 m야. 칠판의 길이를 양팔로 재었더니 ${k}번이었어. 칠판의 길이는 약 몇 m일까?`,
          text: `양팔(약 1 m)로 ${k}번. 약 몇 m?`,
          scene: null,
          choices: null,
          answer: String(k),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 들어 볼까? 양팔 한 번이 약 1 m야.",
            "양팔로 잰 횟수만큼 1 m가 있는 거야.",
            "1 m가 몇 번인지 세어 봐.",
            "그 수에 m를 붙이면 돼.",
          ],
          reveal: `양팔 한 번이 약 1 m니까 ${k}번이면 약 ${k} m야.`,
        };
      }
      return {
        format: "number",
        say: `자룡이의 걸음 2번이 약 1 m야. 복도를 걸었더니 ${2 * k}걸음이었어. 복도의 길이는 약 몇 m일까?`,
        text: `2걸음 = 약 1 m. ${2 * k}걸음은 약 몇 m?`,
        scene: null,
        choices: null,
        answer: String(k),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 들어 볼까? 2걸음이 모여야 1 m야.",
          "걸음을 2개씩 묶어 봐.",
          "묶음 하나가 1 m야.",
          "묶음의 수가 답이야.",
        ],
        reveal: `${2 * k}걸음을 2걸음씩 묶으면 ${k}묶음. 약 ${k} m야.`,
      };
    },
    story: (r, lv): Draft => {
      const k = int(r, 2, lv === 1 ? 4 : 8);
      return {
        format: "story",
        say: `자룡이네 방의 긴 쪽 벽을 양팔로 재었더니 ${k}번하고 조금 남았어. 양팔은 약 1 m야. 벽의 길이는 약 몇 m일까?`,
        text: `양팔 ${k}번하고 조금. 약 몇 m?`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [String(k), String(k * 10), String(k + 5)]) : null,
        answer: String(k),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 양팔 한 번이 약 1 m야.",
          "조금 남은 것은 '약'으로 말하면 돼.",
          "양팔로 잰 횟수를 생각해.",
          "그 수에 m를 붙여.",
        ],
        reveal: `양팔 ${k}번이니까 약 ${k} m야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "자 없이 교실의 길이를 어림하려고 해. 어떻게 하면 좋을까?",
          text: "자 없이 길이를 어림하려면?",
          good: "길이를 아는 양팔이나 걸음으로 재요",
          bad: "눈으로 보고 아무 수나 말해요",
          trap: null,
          hints: [
            "괜찮아, 다시 생각해 보자. 아무 수나 말하면 실제와 많이 다를 수 있어.",
            "길이를 알고 있는 것을 단위로 쓰면 좋아.",
            "양팔을 벌린 길이는 약 1 m야.",
            "몸을 단위로 쓰는 방법을 골라.",
          ],
          reveal: "양팔(약 1 m)이나 걸음처럼 길이를 아는 몸의 일부로 재면 어림할 수 있어.",
        }),
      (r) => {
        const k = int(r, 4, 9);
        return mistake(r, {
          scene: null,
          intro: `양팔(약 1 m)로 칠판을 재었더니 ${k}번이었어. 자룡이가 말했어.`,
          right: `"칠판은 약 ${k} m야."`,
          wrong: `"칠판은 약 ${k} cm야."`,
          check: "양팔 한 번의 길이가 몇 m인지 떠올려 봐.",
          revealRight: `양팔 한 번이 약 1 m라서 약 ${k} m. 자룡이 말이 맞아.`,
          revealWrong: `${k} cm는 손가락 몇 개만큼의 길이야. 양팔 ${k}번은 약 ${k} m야.`,
        });
      },
    ],
  },

  // ── 4-3-3 길이의 덧셈·뺄셈 (오개념 a 단위를 섞어 더함 (1 m + 30 cm = 31 m)) ──
  "4-3-3": {
    calc: (r, lv): Draft => {
      const a = int(r, 1, 4);
      const b = int(r, 1, 4);
      const c = int(r, 1, 4) * 10 + int(r, 0, 9);
      const d = int(r, 1, 9 - Math.floor(c / 10)) * 10 + int(r, 0, 9 - (c % 10));
      if (lv === 3) {
        const big = a + b;
        const bigCm = c + d;
        return {
          format: "number",
          say: `${mcm(big, bigCm)} − ${mcm(a, c)} = □ m ${d} cm에서 □는 얼마일까?`,
          text: `${mcm(big, bigCm)} − ${mcm(a, c)} = □ m ${d} cm`,
          scene: { kind: "number_sentence", text: `${mcm(big, bigCm)} − ${mcm(a, c)}` },
          choices: null,
          answer: String(b),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 해 볼까? m는 m끼리, cm는 cm끼리 빼.",
            "cm끼리 먼저 빼고, m끼리 따로 빼.",
            "m끼리 뺀 수가 □야.",
            "답을 더해서 처음 길이가 되는지 확인해.",
          ],
          reveal: `m끼리 ${big} − ${a} = ${b}, cm끼리 ${bigCm} − ${c} = ${d}. ${mcm(b, d)}야.`,
        };
      }
      const right = mcm(a + b, c + d);
      if (lv === 1) {
        const mixed = `${a + b + c + d} m`;
        return {
          format: "choose",
          say: `${mcm(a, c)} + ${mcm(b, d)}는 얼마일까?`,
          text: `${mcm(a, c)} + ${mcm(b, d)} = ?`,
          scene: { kind: "number_sentence", text: `${mcm(a, c)} + ${mcm(b, d)}` },
          choices: shuffled(r, [right, mixed, mcm(a + b + 1, c + d)]),
          answer: right,
          traps: { [mixed]: "4-3-3:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 해 볼까? m와 cm는 단위가 달라서 섞어 더하면 안 돼.",
            "m는 m끼리, cm는 cm끼리 더해.",
            "두 결과를 'm cm'로 함께 써.",
            "그렇게 쓴 것을 골라.",
          ],
          reveal: `m끼리 ${a} + ${b} = ${a + b}, cm끼리 ${c} + ${d} = ${c + d}. ${josa(right, "이야", "야")}.`,
        };
      }
      return {
        format: "number",
        say: `${mcm(a, c)} + ${mcm(b, d)} = ${a + b} m □ cm에서 □는 얼마일까?`,
        text: `${mcm(a, c)} + ${mcm(b, d)} = ${a + b} m □ cm`,
        scene: { kind: "number_sentence", text: `${mcm(a, c)} + ${mcm(b, d)}` },
        choices: null,
        answer: String(c + d),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 해 볼까? cm는 cm끼리 더해.",
          "m는 m끼리 이미 더해서 써 있어.",
          "두 길이의 cm만 골라 더해 봐.",
          "더한 수가 □야.",
        ],
        reveal: `cm끼리 ${c} + ${d} = ${c + d}. 그래서 ${mcm(a + b, c + d)}야.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 1, 3);
      const b = int(r, 1, 3);
      const c = int(r, 1, 4) * 10;
      const d = int(r, 1, 4) * 10;
      const total = (a + b) * 100 + c + d;
      return {
        format: "story",
        say: `빨간 끈은 ${mcm(a, c)}, 파란 끈은 ${mcm(b, d)}야. 두 끈을 겹치지 않게 이으면 모두 몇 cm일까?`,
        text: `${mcm(a, c)} + ${mcm(b, d)} = □ cm`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [String(total), String(a + b + c + d), String(total + 100)]) : null,
        answer: String(total),
        traps: { [String(a + b + c + d)]: "4-3-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 두 길이를 더해.",
          "m는 m끼리, cm는 cm끼리 더해.",
          "더한 길이를 cm로 바꿔. 1 m는 100 cm야.",
          "바꾼 수가 답이야.",
        ],
        reveal: `${mcm(a, c)} + ${mcm(b, d)} = ${mcm(a + b, c + d)} = ${total} cm야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "number_sentence", text: "1 m 30 cm + 2 m 50 cm" },
          say: "길이를 더할 때 어떻게 해야 할까?",
          text: "길이를 더하는 방법은?",
          good: "m는 m끼리, cm는 cm끼리 더해요",
          bad: "보이는 수를 모두 더해요",
          trap: "4-3-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 1 m와 1 cm는 같은 길이일까?",
            "단위가 다르면 크기가 달라.",
            "같은 단위끼리 모아야 바르게 더할 수 있어.",
            "단위끼리 더하는 방법을 골라.",
          ],
          reveal: "m는 m끼리, cm는 cm끼리 더해. 1 m 30 cm + 2 m 50 cm = 3 m 80 cm.",
        }),
      (r) => {
        const a = int(r, 1, 4);
        const c = int(r, 2, 8) * 10;
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${a} m + ${c} cm` },
          intro: `자룡이가 ${a} m + ${c} cm를 계산했어.`,
          right: `"${a} m ${c} cm야."`,
          wrong: `"${a + c} m야."`,
          check: "m와 cm를 섞어 더했는지 봐.",
          revealRight: `단위가 달라서 함께 써. ${a} m ${c} cm. 자룡이 말이 맞아.`,
          revealWrong: `m와 cm는 섞어 더할 수 없어. ${a} m ${c} cm야.`,
        });
      },
    ],
  },

  // ── 4-4-1 몇 시 몇 분 (오개념 a 긴바늘이 가리킨 숫자를 그대로 분으로 읽음) ──
  "4-4-1": {
    calc: (r, lv): Draft => {
      const h = int(r, 1, 11);
      const k = int(r, 2, 11);
      const m = lv === 3 ? k * 5 + pick(r, [1, 2, 3, 4]) : k * 5;
      if (lv === 1) {
        const right = timeSay(h, m);
        const wrong = timeSay(h, k);
        return {
          format: "choose",
          say: "시계가 나타내는 시각은 몇 시 몇 분일까?",
          text: "몇 시 몇 분?",
          scene: { kind: "clock", hour: h, minute: m },
          choices: shuffled(r, [right, wrong, timeSay(hourOf(h + 1), m)]),
          answer: right,
          traps: { [wrong]: "4-4-1:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 시계를 다시 볼까? 짧은바늘은 시, 긴바늘은 분이야.",
            "긴바늘이 숫자 하나만큼 가면 5분이야.",
            "12부터 긴바늘까지 5분씩 뛰어 세어 봐.",
            "짧은바늘이 지난 숫자가 '시'야.",
          ],
          reveal: `긴바늘이 ${josa(k, "을", "를")} 가리키니 5분씩 ${k}번, ${m}분이야. ${josa(right, "이야", "야")}.`,
        };
      }
      return {
        format: "number",
        say: lv === 3 ? "시계의 긴바늘을 보고 몇 분인지 알아봐. 작은 눈금 한 칸은 1분이야." : "시계가 나타내는 시각은 몇 분일까?",
        text: `${h}시 □분`,
        scene: { kind: "clock", hour: h, minute: m },
        choices: null,
        answer: String(m),
        traps: m !== k ? { [String(k)]: "4-4-1:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 시계를 다시 볼까? 긴바늘이 분을 알려 줘.",
          "긴바늘이 숫자 하나만큼 가면 5분이야.",
          lv === 3 ? "가까운 숫자까지 5분씩 세고, 남은 작은 눈금을 1분씩 더 세어." : "12부터 긴바늘까지 5분씩 뛰어 세어 봐.",
          "센 수가 분이야.",
        ],
        reveal: lv === 3 ? `${k * 5}분에서 작은 눈금 ${m - k * 5}칸 더, ${m}분이야. ${timeSay(h, m)}.` : `5분씩 ${k}번이라서 ${m}분이야. ${timeSay(h, m)}.`,
      };
    },
    story: (r, lv): Draft => {
      const k = int(r, 2, 11);
      return {
        format: "story",
        say: `자룡이가 시계를 봤더니 긴바늘이 숫자 ${josa(k, "을", "를")} 가리키고 있었어. 몇 분일까?`,
        text: `긴바늘이 ${k}. 몇 분?`,
        scene: lv === 3 ? null : { kind: "clock", hour: int(r, 1, 11), minute: k * 5 },
        choices: lv === 1 ? numChoices(r, k * 5, [k, k * 5 + 5], 1, 60) : null,
        answer: String(k * 5),
        traps: { [String(k)]: "4-4-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 긴바늘의 숫자는 그대로 분이 아니야.",
          "긴바늘이 숫자 하나만큼 가면 5분이야.",
          "12부터 숫자 하나마다 5분씩 늘려 가며 뛰어 세어 봐.",
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `숫자 ${josa(k, "은", "는")} 5분씩 ${k}번이라서 ${k * 5}분이야.`,
      };
    },
    think: [
      (r) => {
        const k = int(r, 2, 11);
        return strategy(r, {
          scene: { kind: "clock", hour: int(r, 1, 11), minute: k * 5 },
          say: "긴바늘을 보고 몇 분인지 어떻게 알 수 있을까?",
          text: "긴바늘로 분 읽기",
          good: "숫자 하나에 5분씩 뛰어 세요",
          bad: "긴바늘이 가리킨 숫자가 바로 분이에요",
          trap: "4-4-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 긴바늘이 한 바퀴 돌면 60분이야.",
            "숫자 사이에는 작은 눈금이 5칸씩 있어.",
            "작은 눈금 한 칸이 1분이야.",
            "5분씩 세는 방법을 골라.",
          ],
          reveal: `숫자 하나가 5분이야. 긴바늘이 ${josa(k, "을", "를")} 가리키면 ${k * 5}분.`,
        });
      },
      (r) => {
        const h = int(r, 1, 11);
        const k = int(r, 2, 11);
        return mistake(r, {
          scene: { kind: "clock", hour: h, minute: k * 5 },
          intro: "자룡이가 시계를 읽었어.",
          right: `"${josa(timeSay(h, k * 5), "이야", "야")}."`,
          wrong: `"${josa(timeSay(h, k), "이야", "야")}."`,
          check: "긴바늘의 숫자 하나가 몇 분인지 떠올려 봐.",
          revealRight: `긴바늘이 ${k}에 있으니 ${k * 5}분. 자룡이 말이 맞아.`,
          revealWrong: `숫자 하나가 5분이라서 ${k * 5}분이야. ${josa(timeSay(h, k * 5), "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-4-2 몇 시 몇 분 전 (오개념 a 몇 분 전을 지난 시각으로 읽음) ──
  "4-4-2": {
    calc: (r, lv): Draft => {
      const h = int(r, 1, 11);
      const before = pick(r, lv === 1 ? [5, 10] : [5, 10, 15]);
      const next = hourOf(h + 1);
      if (lv === 3) {
        const right = timeSay(h, 60 - before);
        const wrong = timeSay(next, before);
        return {
          format: "choose",
          say: `${next}시 ${before}분 전은 몇 시 몇 분일까?`,
          text: `${next}시 ${before}분 전 = ?`,
          scene: null,
          choices: shuffled(r, [right, wrong, timeSay(h, before)]),
          answer: right,
          traps: { [wrong]: "4-4-2:a" },
          fastSeconds: FAST_STORY,
          hints: [
            `괜찮아, 다시 생각해 볼까? '${before}분 전'은 아직 ${next}시가 되지 않은 거야.`,
            `${next}시에서 ${before}분 거꾸로 가 봐.`,
            "60분에서 남은 분을 빼면 지금의 분이야.",
            "아직 앞의 '시'인 것을 골라.",
          ],
          reveal: `${next}시가 되려면 ${before}분 남았으니 지금은 ${josa(right, "이야", "야")}.`,
        };
      }
      if (lv === 1) {
        const right = `${next}시 ${before}분 전`;
        const wrong = `${h}시 ${before}분 전`;
        return {
          format: "choose",
          say: "시계의 시각을 '몇 시 몇 분 전'으로 말하면 무엇일까?",
          text: "몇 시 몇 분 전?",
          scene: { kind: "clock", hour: h, minute: 60 - before },
          choices: shuffled(r, [right, wrong, `${next}시 ${before}분`]),
          answer: right,
          traps: { [`${next}시 ${before}분`]: "4-4-2:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 시계를 다시 볼까? 긴바늘이 12에 거의 다 왔어.",
            "곧 다음 정각이 돼. 다음 정각은 몇 시일까?",
            "긴바늘이 12까지 가려면 몇 분 남았는지 5분씩 세어 봐.",
            "다음 정각과 남은 분으로 말해.",
          ],
          reveal: `${timeSay(h, 60 - before)}에서 ${before}분 더 지나면 ${next}시야. 그래서 ${josa(right, "이야", "야")}.`,
        };
      }
      return {
        format: "number",
        say: `시계는 ${josa(timeSay(h, 60 - before), "을", "를")} 가리켜. ${next}시 몇 분 전일까?`,
        text: `${next}시 □분 전`,
        scene: { kind: "clock", hour: h, minute: 60 - before },
        choices: null,
        answer: String(before),
        traps: { [String(60 - before)]: "4-4-2:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 시계를 다시 볼까? 긴바늘이 12까지 얼마나 남았는지 봐.",
          "작은 눈금 한 칸이 1분이야.",
          "긴바늘에서 12까지 작은 눈금을 세어 봐.",
          "남은 분이 답이야.",
        ],
        reveal: `${next}시까지 ${before}분 남았어. ${next}시 ${before}분 전이야.`,
      };
    },
    story: (r, lv): Draft => {
      const h = int(r, 7, 9);
      const before = pick(r, [5, 10, 15]);
      return {
        format: "story",
        say: `학교 수업은 ${h + 1}시에 시작해. 지금은 ${josa(timeSay(h, 60 - before), "이야", "야")}. 수업 시작 몇 분 전일까?`,
        text: `${h + 1}시 시작, 지금 ${timeSay(h, 60 - before)}. 몇 분 전?`,
        scene: lv === 3 ? null : { kind: "clock", hour: h, minute: 60 - before },
        choices: lv === 1 ? numChoices(r, before, [60 - before, before + 5], 1, 60) : null,
        answer: String(before),
        traps: { [String(60 - before)]: "4-4-2:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 수업이 시작되려면 얼마나 남았을까?",
          `${h + 1}시가 되려면 긴바늘이 12까지 가야 해.`,
          "남은 작은 눈금을 세어 봐. 한 칸이 1분이야.",
          "남은 분이 답이야.",
        ],
        reveal: `${timeSay(h, 60 - before)}에서 ${before}분 지나면 ${h + 1}시야. ${before}분 전이야.`,
      };
    },
    think: [
      (r) => {
        const h = int(r, 1, 11);
        return strategy(r, {
          scene: { kind: "clock", hour: h, minute: 50 },
          say: "'몇 시 몇 분 전'은 무엇을 세어서 말할까?",
          text: "'몇 분 전'은 무엇을 셀까?",
          good: "다음 정각까지 남은 분을 세요",
          bad: "정각부터 지난 분을 세요",
          trap: "4-4-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. '전'은 아직 되지 않았다는 말이야.",
            "곧 다음 정각이 돼.",
            "다음 정각까지 얼마나 남았는지가 '몇 분 전'이야.",
            "남은 분을 세는 방법을 골라.",
          ],
          reveal: `${josa(timeSay(h, 50), "은", "는")} ${hourOf(h + 1)}시까지 10분 남아서 ${hourOf(h + 1)}시 10분 전이야.`,
        });
      },
      (r) => {
        const h = int(r, 1, 11);
        const next = hourOf(h + 1);
        return mistake(r, {
          scene: { kind: "clock", hour: h, minute: 55 },
          intro: "자룡이가 시계를 '몇 분 전'으로 읽었어.",
          right: `"${next}시 5분 전이야."`,
          wrong: `"${h}시 5분 전이야."`,
          check: "곧 몇 시가 되는지 봐.",
          revealRight: `${josa(timeSay(h, 55), "은", "는")} ${next}시까지 5분 남았어. 자룡이 말이 맞아.`,
          revealWrong: `곧 ${next}시가 돼. ${next}시 5분 전이야.`,
        });
      },
    ],
  },

  // ── 4-4-3 1시간 = 60분, 걸린 시간 (오개념 a 1시간을 100분으로 생각) ──
  "4-4-3": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        return {
          format: "choose",
          say: "1시간은 몇 분일까?",
          text: "1시간 = □분",
          scene: null,
          choices: shuffled(r, ["60", "100", "10"]),
          answer: "60",
          traps: { "100": "4-4-3:a" },
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 긴바늘이 시계를 한 바퀴 돌면 1시간이야.",
            "긴바늘이 숫자 하나를 가면 5분이야.",
            "숫자 12개를 5분씩 뛰어 세어 봐.",
            "센 수가 답이야.",
          ],
          reveal: "긴바늘이 한 바퀴 도는 동안 60분이 지나. 1시간은 60분이야.",
        };
      }
      if (lv === 2) {
        const m = int(r, 1, 7) * 5;
        return {
          format: "number",
          say: `1시간 ${m}분은 몇 분일까?`,
          text: `1시간 ${m}분 = □분`,
          scene: null,
          choices: null,
          answer: String(60 + m),
          traps: { [String(100 + m)]: "4-4-3:a", [`1${m}`]: "4-4-3:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 해 볼까? 1시간을 먼저 분으로 바꿔.",
            "1시간은 긴바늘이 한 바퀴 도는 동안이야.",
            "1시간이 몇 분인지에 남은 분을 더해.",
            "더한 수가 답이야.",
          ],
          reveal: `1시간 = 60분. 60 + ${m} = ${60 + m}분이야.`,
        };
      }
      const h = int(r, 1, 10);
      const m1 = int(r, 6, 10) * 5;
      const m2 = int(r, 1, 5) * 5;
      const took = 60 - m1 + m2;
      return {
        format: "number",
        say: `${timeSay(h, m1)}에 시작해서 ${timeSay(h + 1, m2)}에 끝났어. 걸린 시간은 몇 분일까?`,
        text: `${timeSay(h, m1)} → ${timeSay(h + 1, m2)}, 몇 분?`,
        scene: { kind: "clock", hour: h + 1, minute: m2 },
        choices: null,
        answer: String(took),
        traps: { [String(100 - m1 + m2)]: "4-4-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 생각해 볼까? 정각을 지나가는 시간이야.",
          `먼저 ${h + 1}시 정각까지 몇 분인지 구해.`,
          `그다음 ${h + 1}시부터 끝날 때까지 몇 분인지 구해 더해.`,
          "1시간은 60분이라는 걸 잊지 마.",
        ],
        reveal: `${h + 1}시까지 ${60 - m1}분, 그 뒤로 ${m2}분. ${60 - m1} + ${m2} = ${took}분이야.`,
      };
    },
    story: (r, lv): Draft => {
      const m = int(r, 1, 6) * 5;
      return {
        format: "story",
        say: `자룡이가 1시간 ${m}분 동안 책을 읽었어. 모두 몇 분 동안 읽었을까?`,
        text: `1시간 ${m}분 = □분`,
        scene: null,
        choices: lv === 1 ? numChoices(r, 60 + m, [100 + m <= 100 ? 100 + m : 60 + m + 10, 60 + m - 5], 1, 100) : null,
        answer: String(60 + m),
        traps: { [String(100 + m)]: "4-4-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 1시간을 분으로 바꿔야 해.",
          "긴바늘이 한 바퀴 돌면 1시간이야.",
          "1시간이 몇 분인지에 남은 분을 더해.",
          "더한 수가 답이야.",
        ],
        reveal: `1시간 = 60분. 60 + ${m} = ${60 + m}분 동안 읽었어.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "clock", hour: int(r, 1, 11), minute: 0 },
          say: "긴바늘이 시계를 한 바퀴 돌면 몇 분이 지날까?",
          text: "긴바늘 한 바퀴는?",
          good: "60분, 1시간이에요",
          bad: "100분이에요",
          trap: "4-4-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 시계에는 숫자가 12개 있어.",
            "숫자 하나에 5분이야.",
            "12번 5분씩 뛰어 세어 봐.",
            "센 결과와 같은 것을 골라.",
          ],
          reveal: "숫자 12개를 5분씩 세면 60분. 긴바늘 한 바퀴는 60분, 1시간이야.",
        }),
      (r) => {
        const m = int(r, 1, 6) * 5;
        return mistake(r, {
          scene: null,
          intro: `자룡이가 1시간 ${m}분을 분으로 바꿨어.`,
          right: `"${60 + m}분이야."`,
          wrong: `"1${m}분이야."`,
          check: "1시간이 몇 분인지 떠올려 봐.",
          revealRight: `1시간은 60분이라서 ${60 + m}분. 자룡이 말이 맞아.`,
          revealWrong: `1시간은 60분이야. 60 + ${m} = ${60 + m}분이야.`,
        });
      },
    ],
  },

  // ── 4-4-4 하루 24시간, 오전·오후 (오개념 a 하루를 12시간으로 생각) ──
  "4-4-4": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        return {
          format: "choose",
          say: "하루는 몇 시간일까?",
          text: "하루 = □시간",
          scene: null,
          choices: shuffled(r, ["24", "12", "60"]),
          answer: "24",
          traps: { "12": "4-4-4:a" },
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 하루에는 오전과 오후가 있어.",
            "오전이 12시간, 오후도 12시간이야.",
            "두 시간을 더해 봐.",
            "더한 수를 골라.",
          ],
          reveal: "오전 12시간 + 오후 12시간 = 24시간. 하루는 24시간이야.",
        };
      }
      if (lv === 3) {
        return {
          format: "number",
          say: "시계의 짧은바늘은 하루 동안 몇 바퀴 돌까?",
          text: "짧은바늘은 하루에 몇 바퀴?",
          scene: null,
          choices: null,
          answer: "2",
          traps: { "1": "4-4-4:a" },
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 짧은바늘이 한 바퀴 돌면 12시간이야.",
            "하루는 오전과 오후를 합한 시간이야.",
            "하루에 12시간이 몇 번 들어 있는지 생각해 봐.",
            "그 수만큼 바퀴를 돌아.",
          ],
          reveal: "한 바퀴가 12시간이고 하루는 24시간이라서 두 바퀴 돌아.",
        };
      }
      const a = int(r, 7, 11);
      const b = int(r, 1, 6);
      const ans = 12 - a + b;
      return {
        format: "number",
        say: `오전 ${a}시부터 오후 ${b}시까지는 몇 시간일까?`,
        text: `오전 ${a}시 → 오후 ${b}시`,
        scene: null,
        choices: null,
        answer: String(ans),
        traps: a - b !== ans ? { [String(a - b)]: "4-4-4:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 생각해 볼까? 중간에 낮 12시를 지나가.",
          `오전 ${a}시부터 낮 12시까지 몇 시간인지 세어.`,
          `낮 12시부터 오후 ${b}시까지 몇 시간인지 세어.`,
          "두 시간을 더해.",
        ],
        reveal: `낮 12시까지 ${12 - a}시간, 그 뒤 ${b}시간. 모두 ${ans}시간이야.`,
      };
    },
    story: (r, lv): Draft => {
      const s = int(r, 8, 10);
      const w = int(r, 6, 7); // 잔 시간이 12시간이 되지 않게
      const ans = 12 - s + w;
      return {
        format: "story",
        say: `자룡이는 오후 ${s}시에 잠들어서 다음 날 오전 ${w}시에 일어났어. 몇 시간 잤을까?`,
        text: `오후 ${s}시 → 오전 ${w}시`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [s - w, ans + 2], 1, 24) : null,
        answer: String(ans),
        traps: s - w !== ans ? { [String(s - w)]: "4-4-4:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 밤 12시를 지나 다음 날이 됐어.",
          `오후 ${s}시부터 밤 12시까지 몇 시간인지 세어.`,
          `밤 12시부터 오전 ${w}시까지 몇 시간인지 세어.`,
          "두 시간을 더해.",
        ],
        reveal: `밤 12시까지 ${12 - s}시간, 그 뒤 ${w}시간. ${ans}시간 잤어.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "하루가 24시간인 까닭은 무엇일까?",
          text: "하루가 24시간인 까닭은?",
          good: "짧은바늘이 하루에 두 바퀴 돌아서요",
          bad: "짧은바늘이 하루에 한 바퀴 돌아서요",
          trap: "4-4-4:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 짧은바늘 한 바퀴는 12시간이야.",
            "오전에 한 바퀴, 오후에 또 돌아.",
            "12시간이 두 번이면 몇 시간인지 생각해.",
            "두 바퀴인 까닭을 골라.",
          ],
          reveal: "짧은바늘은 오전에 한 바퀴, 오후에 한 바퀴 돌아. 12시간이 두 번이라 하루는 24시간이야.",
        }),
      (r) => {
        const a = int(r, 8, 11);
        const b = int(r, 1, 4);
        const ans = 12 - a + b;
        return mistake(r, {
          scene: null,
          intro: `오전 ${a}시부터 오후 ${b}시까지 놀이공원에 있었어. 자룡이가 말했어.`,
          right: `"${ans}시간 있었어."`,
          wrong: `"${a - b}시간 있었어."`,
          check: "낮 12시를 지나갔는지 생각해 봐.",
          revealRight: `낮 12시까지 ${12 - a}시간, 그 뒤 ${b}시간. 자룡이 말이 맞아.`,
          revealWrong: `낮 12시까지 ${12 - a}시간, 그 뒤 ${b}시간이라서 ${ans}시간이야.`,
        });
      },
    ],
  },

  // ── 4-4-5 1주일·1개월·1년 (오개념 a 모든 달이 30일이라고 함) ──
  "4-4-5": {
    calc: (r, lv): Draft => {
      if (lv === 1) {
        const [q, ans, w1, w2] = pick(r, [
          ["1주일은 며칠일까?", "7", "5", "10"],
          ["1년은 몇 개월일까?", "12", "10", "30"],
        ] as const);
        return {
          format: "choose",
          say: q,
          text: q,
          scene: null,
          choices: shuffled(r, [ans, w1, w2]),
          answer: ans,
          traps: {},
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 달력을 떠올려 봐.",
            ans === "7" ? "일요일부터 토요일까지 요일을 차례로 말해 봐." : "1월부터 차례로 마지막 달까지 말해 봐.",
            "말하면서 손가락을 접어 세어.",
            "센 수를 골라.",
          ],
          reveal: ans === "7" ? "일, 월, 화, 수, 목, 금, 토. 1주일은 7일이야." : "1월부터 12월까지, 1년은 12개월이야.",
        };
      }
      if (lv === 2) {
        const mo = pick(r, [...LONG_MONTHS, ...SHORT_MONTHS]);
        return {
          format: "number",
          say: `${mo}월은 며칠까지 있을까?`,
          text: `${mo}월의 날수는?`,
          scene: { kind: "calendar", month: mo, start: int(r, 0, 6), days: DAYS_IN[mo], mark: [] },
          choices: null,
          answer: String(DAYS_IN[mo]),
          traps: DAYS_IN[mo] === 31 ? { "30": "4-4-5:a" } : {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 달력을 다시 볼까? 맨 마지막 날짜를 찾아봐.",
            "달마다 날수가 달라.",
            "달력 마지막 줄의 가장 큰 수를 봐.",
            "그 수가 답이야.",
          ],
          reveal: `${mo}월은 ${DAYS_IN[mo]}일까지 있어.`,
        };
      }
      const w = int(r, 2, 5);
      return {
        format: "number",
        say: `${w}주일은 며칠일까?`,
        text: `${w}주일 = □일`,
        scene: null,
        choices: null,
        answer: String(7 * w),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 생각해 볼까? 1주일은 며칠인지 먼저 떠올려.",
          `1주일이 ${w}번 있어.`,
          "7씩 뛰어 세어 봐.",
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `7씩 ${w}번, 7 × ${w} = ${7 * w}일이야.`,
      };
    },
    story: (r, lv): Draft => {
      const mo = pick(r, LONG_MONTHS.filter((m) => m !== 12));
      const d = int(r, 20, 28);
      const ans = DAYS_IN[mo] - d;
      return {
        format: "story",
        say: `오늘은 ${mo}월 ${d}일이야. ${mo}월은 ${DAYS_IN[mo]}일까지 있어. ${mo}월이 끝나려면 며칠이 더 남았을까? (오늘은 빼고 세어)`,
        text: `${mo}월 ${d}일, ${DAYS_IN[mo]}일까지 남은 날`,
        scene: lv === 3 ? null : { kind: "calendar", month: mo, start: int(r, 0, 6), days: DAYS_IN[mo], mark: [d] },
        choices: lv === 1 ? numChoices(r, ans, [ans - 1, ans + 1], 1, 31) : null,
        answer: String(ans),
        traps: { [String(30 - d)]: "4-4-5:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 이 달의 마지막 날을 확인해.",
          `${mo}월은 30일이 아니라 ${DAYS_IN[mo]}일까지 있어.`,
          `${d}일 다음 날부터 마지막 날까지 세어 봐.`,
          "센 날수가 답이야.",
        ],
        reveal: `${DAYS_IN[mo]} − ${d} = ${ans}. ${ans}일 남았어.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "모든 달은 날수가 똑같을까?",
          text: "달마다 날수는?",
          good: "달마다 30일, 31일처럼 날수가 달라요",
          bad: "모든 달은 30일이에요",
          trap: "4-4-5:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 달력 여러 장을 넘겨 봐.",
            "마지막 날짜가 31인 달도 있어.",
            "2월은 더 짧아.",
            "날수가 다르다는 것을 골라.",
          ],
          reveal: "1, 3, 5, 7, 8, 10, 12월은 31일, 4, 6, 9, 11월은 30일, 2월은 28일(또는 29일)이야.",
        }),
      (r) => {
        const mo = pick(r, LONG_MONTHS);
        return mistake(r, {
          scene: { kind: "calendar", month: mo, start: int(r, 0, 6), days: DAYS_IN[mo], mark: [] },
          intro: `자룡이가 ${mo}월 달력을 보고 말했어.`,
          right: `"${mo}월은 31일까지 있어."`,
          wrong: `"모든 달처럼 ${mo}월도 30일까지 있어."`,
          check: "달력의 마지막 날짜를 봐.",
          revealRight: `${mo}월은 31일까지 있어. 자룡이 말이 맞아.`,
          revealWrong: `달력을 보면 ${mo}월은 31일까지 있어. 달마다 날수가 달라.`,
        });
      },
    ],
  },

  // ── 4-5-1 표로 나타내기 (오개념 a 합계를 빼먹거나 다시 셈) ──
  "4-5-1": {
    calc: (r, lv): Draft => {
      const s = survey(r);
      const total = sum(s.counts);
      if (lv === 3) {
        const i = int(r, 0, 3);
        const counts = s.counts.map((c, j) => (j === i ? null : c));
        return {
          format: "number",
          say: `${josa(s.topic, "을", "를")} 조사한 표야. ${josa(s.labels[i], "을", "를")} 좋아하는 학생은 몇 명일까?`,
          text: `표의 ? 칸은?`,
          scene: { kind: "table", rows: tableRows(s.topic, s.labels, counts, total), rowHead: true },
          choices: null,
          answer: String(s.counts[i]),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 표를 다시 볼까? 합계는 모든 칸을 더한 수야.",
            "합계에서 아는 칸의 수를 빼면 모르는 칸이 나와.",
            "나머지 칸의 수를 먼저 모두 더해 봐.",
            "합계에서 그 수를 빼.",
          ],
          reveal: `합계 ${total}에서 나머지 칸의 합 ${josa(total - s.counts[i], "을", "를")} 빼면 ${s.counts[i]}명이야.`,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${josa(s.topic, "을", "를")} 조사한 표야. 합계 칸에 들어갈 수는 무엇일까?`,
        text: "합계는?",
        scene: { kind: "table", rows: tableRows(s.topic, s.labels, s.counts, null), rowHead: true },
        choices: lv === 1 ? numChoices(r, total, [total - s.counts[3], total + 1], 1, 100) : null,
        answer: String(total),
        traps: { [String(total - s.counts[3])]: "4-5-1:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 표를 다시 볼까? 합계는 모든 칸을 더한 수야.",
          "왼쪽 칸부터 차례로 더해 봐.",
          "빠뜨린 칸이 없는지 손가락으로 짚어 봐.",
          "모두 더한 수가 합계야.",
        ],
        reveal: `${s.counts.join(" + ")} = ${josa(total, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const s = survey(r, 6);
      const total = sum(s.counts);
      return {
        format: "story",
        say: `자룡이네 반에서 ${josa(s.topic, "을", "를")} 조사해 표로 나타냈어. 조사한 학생은 모두 몇 명일까?`,
        text: "조사한 학생은 모두 몇 명?",
        scene: { kind: "table", rows: tableRows(s.topic, s.labels, s.counts, null), rowHead: true },
        choices: lv === 1 ? numChoices(r, total, [total - 1, total + 1], 1, 100) : null,
        answer: String(total),
        traps: { [String(total - s.counts[3])]: "4-5-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 표를 다시 볼까? 모두 몇 명인지 물었어.",
          "모든 칸의 수를 더하면 돼.",
          "왼쪽 칸부터 차례로 더해 봐.",
          "빠뜨린 칸이 없는지 확인해.",
        ],
        reveal: `${s.counts.join(" + ")} = ${total}. 모두 ${total}명이야.`,
      };
    },
    think: [
      (r) => {
        const s = survey(r);
        return strategy(r, {
          scene: { kind: "table", rows: tableRows(s.topic, s.labels, s.counts, sum(s.counts)), rowHead: true },
          say: "조사한 학생이 모두 몇 명인지 알려면 표에서 어디를 보면 될까?",
          text: "모두 몇 명인지 보려면?",
          good: "합계 칸을 봐요",
          bad: "학생을 처음부터 다시 세어요",
          trap: "4-5-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 표는 세어 둔 결과를 정리한 거야.",
            "표에는 모두 더한 칸이 있어.",
            "다시 셀 필요 없이 바로 알 수 있어.",
            "바로 알 수 있는 방법을 골라.",
          ],
          reveal: `합계 칸을 보면 바로 ${sum(s.counts)}명인 걸 알 수 있어. 그래서 표가 편리해.`,
        });
      },
      (r) => {
        const s = survey(r);
        const total = sum(s.counts);
        return mistake(r, {
          scene: { kind: "table", rows: tableRows(s.topic, s.labels, s.counts, null), rowHead: true },
          intro: "자룡이가 합계를 구했어.",
          right: `"합계는 ${total}명이야."`,
          wrong: `"합계는 ${total - s.counts[3]}명이야."`,
          check: "모든 칸을 빠짐없이 더했는지 봐.",
          revealRight: `${s.counts.join(" + ")} = ${total}. 자룡이 말이 맞아.`,
          revealWrong: `${s.labels[3]} 칸을 빠뜨렸어. ${s.counts.join(" + ")} = ${total}명이야.`,
        });
      },
    ],
  },

  // ── 4-5-2 ○ 그래프 (오개념 a 칸을 아래부터 채우지 않거나 칸 크기를 다르게 그림) ──
  "4-5-2": {
    calc: (r, lv): Draft => {
      const s = survey(r);
      const scene = { kind: "graph" as const, labels: s.labels, counts: s.counts, max: 7 };
      const most = s.labels[s.counts.indexOf(Math.max(...s.counts))];
      if (lv === 1) {
        return {
          format: "choose",
          say: `${josa(s.topic, "을", "를")} 그래프로 나타냈어. 가장 많은 학생이 좋아하는 것은 무엇일까?`,
          text: "가장 많은 것은?",
          scene,
          choices: [...s.labels],
          answer: most,
          traps: {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 그래프를 다시 볼까? ○가 쌓인 높이를 비교해.",
            "○가 가장 높이 올라간 줄을 찾아봐.",
            "그 줄 아래에 적힌 이름을 봐.",
            "그 이름을 골라.",
          ],
          reveal: `○가 가장 높이 쌓인 것은 ${josa(most, "이야", "야")}.`,
        };
      }
      if (lv === 2) {
        const i = int(r, 0, 3);
        return {
          format: "number",
          say: `${josa(s.labels[i], "을", "를")} 좋아하는 학생은 몇 명일까?`,
          text: `${s.labels[i]}: 몇 명?`,
          scene,
          choices: null,
          answer: String(s.counts[i]),
          traps: {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 그래프를 다시 볼까? ○의 수가 곧 학생 수야.",
            `${s.labels[i]} 줄을 찾아봐.`,
            "그 줄의 ○를 아래부터 세어 봐.",
            "센 수가 답이야.",
          ],
          reveal: `${s.labels[i]} 줄의 ○는 ${s.counts[i]}개, ${s.counts[i]}명이야.`,
        };
      }
      const mx = Math.max(...s.counts);
      const mn = Math.min(...s.counts);
      return {
        format: "number",
        say: "가장 많은 학생이 좋아하는 것은 가장 적은 학생이 좋아하는 것보다 몇 명 더 많을까?",
        text: "가장 많은 것과 가장 적은 것의 차이는?",
        scene,
        choices: null,
        answer: String(mx - mn),
        traps: { [String(mx)]: "4-5-2:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 그래프를 다시 볼까? 가장 높은 줄과 가장 낮은 줄을 찾아.",
          "두 줄의 ○를 각각 세어 봐.",
          "높은 줄에서 낮은 줄보다 더 쌓인 ○를 세면 돼.",
          "큰 수에서 작은 수를 빼도 돼.",
        ],
        reveal: `${mx} − ${mn} = ${mx - mn}. ${mx - mn}명 더 많아.`,
      };
    },
    story: (r, lv): Draft => {
      const s = survey(r);
      const least = s.labels[s.counts.indexOf(Math.min(...s.counts))];
      return {
        format: "story",
        say: `자룡이네 반에서 ${josa(s.topic, "을", "를")} 조사해 그래프로 나타냈어. 가장 적은 학생이 좋아하는 것은 무엇일까?`,
        text: "가장 적은 것은?",
        scene: { kind: "graph", labels: s.labels, counts: s.counts, max: 7 },
        choices: [...s.labels],
        answer: least,
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 그래프를 다시 볼까? ○가 쌓인 높이를 비교해.",
          "○가 가장 낮게 쌓인 줄을 찾아봐.",
          lv === 1 ? "그 줄 아래 이름을 봐." : "그래프는 한눈에 많고 적음을 비교할 수 있어.",
          "그 이름을 골라.",
        ],
        reveal: `○가 가장 적은 것은 ${josa(least, "이야", "야")}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "○ 그래프를 그릴 때 ○를 어떻게 그려야 할까?",
          text: "○ 그래프 그리는 방법은?",
          good: "아래 칸부터 빈칸 없이 한 칸에 하나씩 그려요",
          bad: "아무 칸에나 띄엄띄엄 그려요",
          trap: "4-5-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 띄엄띄엄 그리면 높이를 비교하기 어려워.",
            "그래프는 높이로 많고 적음을 비교해.",
            "모든 줄이 같은 곳에서 시작해야 공평해.",
            "아래부터 채우는 방법을 골라.",
          ],
          reveal: "아래 칸부터 빈칸 없이 한 칸에 하나씩 그려야 높이로 한눈에 비교할 수 있어.",
        }),
      (r) => {
        const s = survey(r);
        const i = s.counts.indexOf(Math.max(...s.counts));
        return mistake(r, {
          scene: { kind: "graph", labels: s.labels, counts: s.counts, max: 7 },
          intro: "자룡이가 그래프를 읽었어.",
          right: `"${josa(s.labels[i], "이", "가")} 가장 많아."`,
          wrong: `"${josa(s.labels[(i + 1) % 4], "이", "가")} 가장 많아."`,
          check: "○가 가장 높이 쌓인 줄을 봐.",
          revealRight: `${s.labels[i]} 줄이 가장 높아. 자룡이 말이 맞아.`,
          revealWrong: `○가 가장 높이 쌓인 것은 ${josa(s.labels[i], "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-6-1 덧셈표·곱셈표 규칙 (오개념 a 한 방향만 봄) ──
  "4-6-1": {
    calc: (r, lv): Draft => {
      const mult = lv === 2;
      const r0 = int(r, mult ? 2 : 1, mult ? 6 : 6);
      const c0 = int(r, mult ? 2 : 1, mult ? 6 : 6);
      const op = (a: number, b: number) => (mult ? a * b : a + b);
      const head = mult ? "×" : "+";
      if (lv === 3) {
        const rows = [[head, ...[0, 1, 2, 3].map((j) => String(c0 + j))], ...[0, 1, 2, 3].map((i) => [String(r0 + i), ...[0, 1, 2, 3].map((j) => String(op(r0 + i, c0 + j)))])];
        return {
          format: "number",
          say: "덧셈표에서 오른쪽 아래(↘)로 한 칸씩 갈 때마다 수가 얼마씩 커질까?",
          text: "↘ 방향으로 얼마씩?",
          scene: { kind: "table", rows, rowHead: true },
          choices: null,
          answer: "2",
          traps: { "1": "4-6-1:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 표를 다시 볼까? ↘는 오른쪽으로 한 칸, 아래로 한 칸 간 거야.",
            "오른쪽으로 한 칸 가면 얼마 커지는지, 아래로 한 칸 가면 얼마 커지는지 봐.",
            "두 방향의 변화를 합쳐야 해.",
            "표에서 대각선으로 이웃한 칸끼리 빼서 확인해.",
          ],
          reveal: "오른쪽으로 1, 아래로 1씩 커지니까 ↘로는 2씩 커져.",
        };
      }
      const qr = int(r, 0, 2);
      const qc = int(r, 0, 2);
      const rows = [[head, ...[0, 1, 2].map((j) => String(c0 + j))], ...[0, 1, 2].map((i) => [String(r0 + i), ...[0, 1, 2].map((j) => (i === qr && j === qc ? "?" : String(op(r0 + i, c0 + j))))])];
      const ans = op(r0 + qr, c0 + qc);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${mult ? "곱셈표" : "덧셈표"}의 ? 칸에 들어갈 수는 무엇일까? 규칙을 찾아봐.`,
        text: `${mult ? "곱셈표" : "덧셈표"}의 ? 칸은?`,
        scene: { kind: "table", rows, rowHead: true },
        choices: lv === 1 ? numChoices(r, ans, [ans + 1, ans - 1], 0, 100) : null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 표를 다시 볼까? 가로줄과 세로줄 모두 규칙이 있어.",
          "옆 칸에서 얼마씩 커지는지, 위 칸에서 얼마씩 커지는지 봐.",
          "그 줄 첫 칸과 맨 위 칸을 계산해도 돼.",
          "두 방법의 답이 같은지 확인해.",
        ],
        reveal: `${r0 + qr} ${head} ${c0 + qc} = ${josa(ans, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const n = int(r, 3, 9);
      const k = int(r, 3, 8);
      return {
        format: "story",
        say: `곱셈표의 ${n}단 줄을 오른쪽으로 읽었어. ${n * (k - 1)}, ${n * k} 다음 칸의 수는 무엇일까?`,
        text: `${n}단 줄: ${n * (k - 1)}, ${n * k}, □`,
        scene: null,
        choices: lv === 1 ? numChoices(r, n * (k + 1), [n * k + 1, n * (k + 2)], 1, 100) : null,
        answer: String(n * (k + 1)),
        traps: { [String(n * k + 1)]: "4-6-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          `괜찮아, 다시 생각해 볼까? ${n}단 줄은 오른쪽으로 갈수록 얼마씩 커질까?`,
          `두 수의 차이를 봐.`,
          "같은 만큼 한 번 더 커지면 돼.",
          "더한 수가 답이야.",
        ],
        reveal: `${n}단 줄은 ${n}씩 커져. ${n * k} + ${n} = ${n * (k + 1)}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "덧셈표나 곱셈표에서 규칙을 찾을 때 어떻게 하면 좋을까?",
          text: "표에서 규칙 찾기",
          good: "가로, 세로, 대각선을 모두 살펴봐요",
          bad: "한 줄만 보면 충분해요",
          trap: "4-6-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 표에는 여러 방향의 줄이 있어.",
            "가로로 볼 때와 세로로 볼 때 규칙이 다를 수 있어.",
            "여러 방향을 보면 빈칸을 더 쉽게 채울 수 있어.",
            "모두 살펴보는 방법을 골라.",
          ],
          reveal: "가로·세로·대각선을 모두 보면 더 많은 규칙을 찾을 수 있어.",
        }),
      (r) => {
        const n = int(r, 3, 6);
        return mistake(r, {
          scene: null,
          intro: `자룡이가 곱셈표의 ${n}단 줄을 보고 말했어.`,
          right: `"오른쪽으로 한 칸 갈 때마다 ${n}씩 커져."`,
          wrong: `"오른쪽으로 한 칸 갈 때마다 1씩 커져."`,
          check: `${n}단 줄의 수 두 개를 골라 빼 봐.`,
          revealRight: `${n}단은 ${n}씩 커져. 자룡이 말이 맞아.`,
          revealWrong: `${n}, ${n * 2}, ${n * 3}… ${n}단 줄은 ${n}씩 커져.`,
        });
      },
    ],
  },

  // ── 4-6-2 늘어나는 규칙 (오개념 a 반복 규칙만 찾고 늘어나는 규칙을 못 봄) ──
  "4-6-2": {
    calc: (r, lv): Draft => {
      const a = int(r, 1, 4);
      const d = int(r, 2, lv === 1 ? 2 : 4);
      const seq = [0, 1, 2, 3, 4].map((i) => a + d * i);
      const shown = seq.slice(0, 3);
      // L3은 다음 다음 (□ 하나를 건너뛴다)
      const answer = lv === 3 ? seq[4] : seq[3];
      return {
        format: lv === 1 ? "choose" : "number",
        say: lv === 3 ? `쌓기나무를 ${shown.join("개, ")}개로 늘려 가며 쌓았어. 다음 다음에는 몇 개가 될까?` : `쌓기나무를 ${shown.join("개, ")}개로 늘려 가며 쌓았어. 다음에는 몇 개가 될까?`,
        text: lv === 3 ? `${shown.join(", ")}, □, ?` : `${shown.join(", ")}, ?`,
        scene: { kind: "number_sentence", text: lv === 3 ? `${shown.join(", ")}, □, ?` : `${shown.join(", ")}, ?` },
        choices: lv === 1 ? numChoices(r, answer, [a, answer + 1], 1, 100) : null,
        answer: String(answer),
        traps: answer !== a ? { [String(a)]: "4-6-2:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 처음 모양이 다시 나오는 규칙이 아니야.",
          "앞의 수와 뒤의 수가 얼마씩 차이 나는지 봐.",
          lv === 3 ? "같은 만큼 두 번 더 늘어나." : "같은 만큼 한 번 더 늘어나.",
          "늘어난 수가 답이야.",
        ],
        reveal: `${d}개씩 늘어나. ${seq.slice(0, lv === 3 ? 5 : 4).join(", ")}. 답은 ${answer}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 2, 5);
      const d = int(r, 2, 3);
      const days = lv === 1 ? 4 : 5;
      const ans = a + d * (days - 1);
      return {
        format: "story",
        say: `자룡이가 줄넘기를 첫째 날 ${a}번, 둘째 날 ${a + d}번, 셋째 날 ${a + 2 * d}번 했어. 이렇게 늘려 가면 ${days === 4 ? "넷째" : "다섯째"} 날에는 몇 번 할까?`,
        text: `${a}, ${a + d}, ${a + 2 * d}… ${days === 4 ? "넷째" : "다섯째"} 날은?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [a, ans + 1], 1, 100) : null,
        answer: String(ans),
        traps: { [String(a)]: "4-6-2:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 날마다 얼마씩 늘어날까?",
          "둘째 날과 첫째 날의 차이를 봐.",
          "하루에 같은 만큼씩 늘려 가며 세어 봐.",
          "물어본 날까지 세면 돼.",
        ],
        reveal: `${d}번씩 늘어나서 ${[...Array(days)].map((_, i) => a + d * i).join(", ")}. ${ans}번이야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "number_sentence", text: "1, 3, 5, 7, ?" },
          say: "1, 3, 5, 7 다음 수를 어떻게 찾을까?",
          text: "늘어나는 규칙 찾기",
          good: "몇씩 늘어나는지 보고 더해요",
          bad: "처음 수가 다시 나와요",
          trap: "4-6-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 수가 계속 커지고 있어.",
            "반복되는 규칙이 아니라 늘어나는 규칙이야.",
            "이웃한 두 수의 차이를 봐.",
            "늘어나는 만큼 더하는 방법을 골라.",
          ],
          reveal: "2씩 늘어나니까 7 다음은 9야.",
        }),
      (r) => {
        const a = int(r, 1, 3);
        const d = int(r, 2, 4);
        const s = [a, a + d, a + 2 * d];
        return mistake(r, {
          scene: { kind: "number_sentence", text: `${s.join(", ")}, ?` },
          intro: "자룡이가 다음 수를 말했어.",
          right: `"${d}씩 늘어나니까 ${josa(a + 3 * d, "이야", "야")}."`,
          wrong: `"처음으로 돌아가서 ${josa(a, "이야", "야")}."`,
          check: "수가 반복되는지, 늘어나는지 봐.",
          revealRight: `${d}씩 늘어나서 ${a + 3 * d}. 자룡이 말이 맞아.`,
          revealWrong: `반복이 아니라 ${d}씩 늘어나는 규칙이야. 다음은 ${josa(a + 3 * d, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 4-6-3 생활 속 규칙: 달력 (오개념 없음) ──
  "4-6-3": {
    calc: (r, lv): Draft => {
      const start = int(r, 0, 6);
      const d = int(r, 1, 9);
      if (lv === 1) {
        return {
          format: "choose",
          say: "달력에서 바로 아래 칸으로 내려가면 날짜가 얼마씩 커질까?",
          text: "달력에서 아래로 한 칸?",
          scene: { kind: "calendar", month: int(r, 1, 12), start, days: 30, mark: [d, d + 7] },
          choices: shuffled(r, ["7", "1", "10"]),
          answer: "7",
          traps: {},
          fastSeconds: FAST_MANIPULATE,
          hints: [
            "괜찮아, 달력을 다시 볼까? 동그라미 친 두 날짜를 비교해.",
            "한 줄에 요일이 몇 개 있는지 세어 봐.",
            "한 줄이 지나야 같은 요일이 다시 와.",
            "한 줄의 칸 수를 골라.",
          ],
          reveal: "한 줄이 1주일, 7일이라서 아래로 한 칸 가면 7씩 커져.",
        };
      }
      const wd = (start + d - 1) % 7;
      const ans = d + (lv === 3 ? 14 : 7);
      return {
        format: "number",
        say: lv === 3 ? `${d}일은 ${WEEK[wd]}요일이야. 이 달의 세 번째 ${WEEK[wd]}요일은 며칠일까?` : `${d}일은 ${WEEK[wd]}요일이야. 바로 다음 ${WEEK[wd]}요일은 며칠일까?`,
        text: lv === 3 ? `${d}일(${WEEK[wd]}) → 세 번째 ${WEEK[wd]}요일` : `${d}일(${WEEK[wd]}) → 다음 ${WEEK[wd]}요일`,
        scene: lv === 3 ? null : { kind: "calendar", month: int(r, 1, 12), start, days: 30, mark: [d] },
        choices: null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 생각해 볼까? 같은 요일은 1주일마다 돌아와.",
          "1주일은 7일이야.",
          lv === 3 ? "7씩 두 번 더해야 세 번째 같은 요일이야." : "7을 한 번 더하면 다음 같은 요일이야.",
          "더한 날짜가 답이야.",
        ],
        reveal: lv === 3 ? `${d}일에서 7씩 두 번, ${d} + 7 + 7 = ${ans}일이야.` : `${d} + 7 = ${ans}. ${ans}일이야.`,
      };
    },
    story: (r, lv): Draft => {
      const d = int(r, 1, 6);
      const k = lv === 1 ? 2 : lv === 2 ? 3 : 4;
      const ans = d + 7 * (k - 1);
      return {
        format: "story",
        say: `자룡이는 매주 수요일에 수영을 배워. 이번 달 첫째 수요일은 ${d}일이야. ${["", "", "둘째", "셋째", "넷째"][k]} 수요일은 며칠일까?`,
        text: `첫째 수요일 ${d}일 → ${["", "", "둘째", "셋째", "넷째"][k]} 수요일`,
        scene: null,
        choices: lv === 1 ? numChoices(r, ans, [d + 1, ans + 1], 1, 31) : null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 수요일은 1주일마다 와.",
          "1주일은 7일이야.",
          "첫째 수요일부터 7씩 뛰어 세어 봐.",
          "물어본 수요일까지 세면 돼.",
        ],
        reveal: `${[...Array(k)].map((_, i) => d + 7 * i).join(", ")}. ${ans}일이야.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "calendar", month: int(r, 1, 12), start: int(r, 0, 6), days: 30, mark: [] },
          say: "달력에서 아래로 한 칸 가면 7씩 커지는 까닭은 무엇일까?",
          text: "아래로 7씩 커지는 까닭은?",
          good: "1주일이 7일이라 한 줄에 7칸이어서요",
          bad: "달력 만드는 사람이 정해서요",
          trap: null,
          hints: [
            "괜찮아, 다시 생각해 보자. 달력의 한 줄은 무엇을 나타낼까?",
            "한 줄에는 일요일부터 토요일까지 있어.",
            "요일이 모두 지나야 다음 줄로 가.",
            "1주일과 이어지는 까닭을 골라.",
          ],
          reveal: "달력의 한 줄은 1주일이야. 1주일이 7일이라 아래 칸은 7일 뒤, 7씩 커져.",
        }),
      (r) => {
        const d = int(r, 2, 9);
        return mistake(r, {
          scene: { kind: "calendar", month: int(r, 1, 12), start: int(r, 0, 6), days: 30, mark: [d] },
          intro: `자룡이가 ${d}일 바로 아래 칸의 날짜를 말했어.`,
          right: `"${d + 7}일이야."`,
          wrong: `"${d + 1}일이야."`,
          check: "아래 칸은 며칠 뒤인지 생각해 봐.",
          revealRight: `아래 칸은 1주일 뒤라서 ${d + 7}일. 자룡이 말이 맞아.`,
          revealWrong: `${d + 1}일은 바로 옆 칸이야. 아래 칸은 7일 뒤, ${d + 7}일이야.`,
        });
      },
    ],
  },
};
