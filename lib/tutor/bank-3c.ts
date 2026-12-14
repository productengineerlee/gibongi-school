/**
 * 수업 퀴즈 문제 틀: 3단계(2학년 1학기) 4~6단원 (9-6). 길이 재기(cm), 분류하기, 곱셈.
 * 규칙은 items.ts 머리말과 같다. 수 한계: 길이·분류 30, 곱셈 100.
 */

import { josa, type Rand, type ShapeKind, type Thing, type TokenColor } from "./diagnosis";
import { FAST_CHOOSE, FAST_MANIPULATE, FAST_STORY, THINGS, byLevel, int, mistake, numChoices, pick, shuffled, strategy, type Bank, type Draft } from "./item-kit";

// ───────────────────────── 3-5 분류하기 ─────────────────────────

const COLORS: TokenColor[] = ["빨강", "파랑", "노랑"];
const SHAPES: ShapeKind[] = ["circle", "triangle", "square"];
const SHAPE_KO: Record<ShapeKind, string> = { circle: "동그라미", triangle: "세모", square: "네모" };
type Token = { shape: ShapeKind; color: TokenColor; big: boolean };

/** 색깔별 개수를 정해 조각을 만든다 (모양·크기는 아무렇게나) */
function tokensByColor(r: Rand, counts: number[], colors: TokenColor[] = COLORS): Token[] {
  const items = counts.flatMap((n, i) => Array.from({ length: n }, () => ({ shape: pick(r, SHAPES), color: colors[i], big: r() < 0.5 })));
  return shuffled(r, items);
}
/** 낱말 뒤 조사만 (따옴표 안에 낱말을 넣을 때) */
const particle = (w: string, withBatchim: string, without: string) => josa(w, withBatchim, without).slice(w.length);
const kinds = <T,>(xs: T[]) => new Set(xs).size;

// ───────────────────────── 3-6 곱셈 ─────────────────────────

const plusRepeat = (a: number, b: number) => Array.from({ length: b }, () => String(a)).join(" + ");
const COUNTER_WORD: Record<Thing, string> = { 사과: "개", 별: "개", 쿠키: "개", 구슬: "개", 귤: "개" };

export const BANK_3C: Record<string, Bank> = {
  // ── 3-4-1 여러 가지 단위로 재기 (오개념 a 잰 수가 크면 무조건 길다고 함 (단위 크기 무시)) ──
  "3-4-1": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const k = pick(r, [2, 3, 4, 5, 6]);
        return {
          format: "number",
          say: `막대의 길이는 클립 ${k * 2}개를 이은 길이와 같아. 클립 2개를 이은 길이로 재면 몇 번일까?`,
          text: `클립 ${k * 2}개 길이, 클립 2개씩 재면 몇 번?`,
          scene: null,
          choices: null,
          answer: String(k),
          traps: { [String(k * 4)]: "3-4-1:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 생각해 볼까? 단위가 길어지면 잰 횟수는 어떻게 될까?",
            "클립 2개를 한 번에 재니까 횟수는 줄어들어.",
            `클립 ${k * 2}개를 2개씩 묶어 봐.`,
            "묶음의 수가 답이야.",
          ],
          reveal: `클립 ${k * 2}개를 2개씩 묶으면 ${k}묶음이야. 단위가 길면 잰 수는 작아져.`,
        };
      }
      const a = int(r, 3, 6);
      const b = a + int(r, 2, 5);
      if (lv === 2) {
        return {
          format: "choose",
          say: `같은 책상을 자룡이는 자기 뼘으로 ${a}뼘, 친구는 자기 뼘으로 ${b}뼘이라고 쟀어. 누구의 뼘이 더 길까?`,
          text: `같은 책상: 자룡이 ${a}뼘, 친구 ${b}뼘. 누구 뼘이 더 길까?`,
          scene: null,
          choices: ["자룡이", "친구"],
          answer: "자룡이",
          traps: { 친구: "3-4-1:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 생각해 볼까? 같은 책상을 쟀어.",
            "뼘이 길면 적은 번만 재도 끝까지 가.",
            "잰 수가 적은 사람의 뼘이 한 번에 더 많이 가는 거야.",
            "잰 수가 적은 사람을 골라.",
          ],
          reveal: `같은 길이를 더 적은 번(${a}뼘)으로 쟀으니 자룡이 뼘이 더 길어.`,
        };
      }
      return {
        format: "choose",
        say: `같은 끈을 뼘으로 재면 ${a}번, 손가락 너비로 재면 ${b}번이야. 어느 단위가 더 길까?`,
        text: `뼘 ${a}번, 손가락 너비 ${b}번. 더 긴 단위는?`,
        scene: null,
        choices: ["뼘", "손가락 너비"],
        answer: "뼘",
        traps: { "손가락 너비": "3-4-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 생각해 볼까? 같은 끈을 쟀어.",
          "긴 단위로 재면 적은 번만 재도 돼.",
          "잰 수가 적은 쪽이 더 긴 단위야.",
          "잰 수가 적은 단위를 골라.",
        ],
        reveal: `같은 끈을 더 적은 번(${a}번)으로 잰 뼘이 더 긴 단위야.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 3, 6);
      const b = a + int(r, 2, 6);
      const unknown = "단위가 달라서 알 수 없어요";
      if (lv === 1) {
        return {
          format: "story",
          say: `자룡이와 친구가 같은 클립으로 연필을 쟀어. 자룡이 연필은 클립 ${a}개, 친구 연필은 클립 ${b}개야. 누구 연필이 더 길까?`,
          text: `같은 클립: 자룡이 ${a}개, 친구 ${b}개. 더 긴 연필은?`,
          scene: null,
          choices: ["자룡이 연필", "친구 연필"],
          answer: "친구 연필",
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 이야기를 다시 들어 볼까? 같은 클립으로 쟀어.",
            "단위가 같으면 잰 수가 클수록 길어.",
            "두 수를 비교해 봐.",
            "더 많이 잰 연필을 골라.",
          ],
          reveal: `같은 클립으로 쟀으니 ${b}개인 친구 연필이 더 길어.`,
        };
      }
      return {
        format: "story",
        say: `자룡이는 연필을 클립으로 재서 ${a}개, 친구는 크레파스를 지우개로 재서 ${b}개가 나왔어. 누구 것이 더 길까?`,
        text: `연필은 클립 ${a}개, 크레파스는 지우개 ${b}개. 더 긴 것은?`,
        scene: null,
        choices: shuffled(r, ["자룡이 연필", "친구 크레파스", unknown]),
        answer: unknown,
        traps: { "친구 크레파스": "3-4-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 무엇으로 쟀는지 잘 들어.",
          "클립과 지우개는 길이가 달라.",
          "단위가 다르면 잰 수만 보고 비교할 수 없어.",
          "단위가 같은지 생각해서 골라.",
        ],
        reveal: "클립과 지우개는 길이가 달라. 단위가 다르면 잰 수로 비교할 수 없어. 같은 단위로 다시 재야 해.",
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: null,
          say: "두 물건의 길이를 재서 비교하려면 무엇이 필요할까?",
          text: "길이를 비교하려면?",
          good: "같은 단위로 재요",
          bad: "잰 수가 크면 길어요",
          trap: "3-4-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 짧은 클립으로 재면 수가 커지지?",
            "단위가 다르면 잰 수가 달라져.",
            "누가 재도 같은 결과가 나오려면 무엇이 같아야 할까?",
            "단위를 맞추는 방법을 골라.",
          ],
          reveal: "같은 단위로 재야 잰 수로 비교할 수 있어. 그래서 모두 같이 쓰는 단위(cm)가 필요해.",
        }),
      (r) => {
        const a = int(r, 3, 5);
        const b = a + int(r, 2, 4);
        return mistake(r, {
          scene: null,
          intro: `책상을 아빠 뼘으로 재면 ${a}뼘, 자룡이 뼘으로 재면 ${b}뼘이야. 자룡이가 말했어.`,
          right: '"아빠 뼘이 더 길어서 적게 나왔어."',
          wrong: '"내 뼘으로 잰 수가 크니까 내 뼘이 더 길어."',
          check: "같은 책상을 쟀다는 걸 떠올려 봐.",
          revealRight: "같은 길이를 적은 번으로 잰 아빠 뼘이 더 길어. 자룡이 말이 맞아.",
          revealWrong: "같은 책상을 더 많이 쟀다는 건 자룡이 뼘이 더 짧다는 뜻이야.",
        });
      },
    ],
  },

  // ── 3-4-2 1 cm와 자 (오개념 a 0이 아닌 곳에서 시작한 길이를 끝 눈금 숫자로 읽음) ──
  "3-4-2": {
    calc: (r, lv): Draft => {
      const from = lv === 1 ? 0 : int(r, 1, lv === 2 ? 3 : 5);
      const len = int(r, 3, lv === 3 ? 7 : 8);
      const to = from + len;
      return {
        format: lv === 1 ? "choose" : "number",
        say: "띠의 길이는 몇 cm일까?",
        text: "띠의 길이는 몇 cm?",
        scene: { kind: "ruler", from, to, max: 12 },
        choices: lv === 1 ? numChoices(r, len, [len + 1, len - 1], 1, 12) : null,
        answer: String(len),
        traps: from > 0 ? { [String(to)]: "3-4-2:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 띠가 어느 눈금에서 시작하는지 봐.",
          "1 cm는 큰 눈금 한 칸이야.",
          from > 0 ? "띠가 0에서 시작하지 않으면, 시작 눈금부터 끝 눈금까지 칸을 세어." : "0에서 시작하면 끝 눈금의 숫자가 길이야.",
          "센 칸 수가 몇 cm인지 알려 줘.",
        ],
        reveal: from > 0 ? `${from}부터 ${to}까지 1 cm가 ${len}칸이라서 ${len} cm야.` : `0부터 ${to}까지라서 ${len} cm야.`,
      };
    },
    story: (r, lv): Draft => {
      const from = lv === 1 ? 0 : int(r, 1, 4);
      const len = int(r, 4, 8);
      const to = from + len;
      return {
        format: "story",
        say:
          from === 0
            ? `자룡이가 자의 0 눈금에 연필 끝을 맞추고 쟀더니, 다른 끝이 ${to} 눈금에 닿았어. 연필은 몇 cm일까?`
            : `자룡이가 자의 ${from} 눈금에 연필 끝을 맞추고 쟀더니, 다른 끝이 ${to} 눈금에 닿았어. 연필은 몇 cm일까?`,
        text: `${from} 눈금부터 ${to} 눈금까지. 연필은 몇 cm?`,
        scene: lv === 3 ? null : { kind: "ruler", from, to, max: 12 },
        choices: lv === 1 ? numChoices(r, len, [len + 1, len - 1], 1, 12) : null,
        answer: String(len),
        traps: from > 0 ? { [String(to)]: "3-4-2:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 연필이 어느 눈금에서 시작했는지 들어.",
          "1 cm는 큰 눈금 한 칸이야.",
          "시작 눈금부터 끝 눈금까지 칸을 세어 봐.",
          "센 칸 수가 답이야.",
        ],
        reveal: `${from}부터 ${to}까지 1 cm가 ${len}칸이라서 연필은 ${len} cm야.`,
      };
    },
    think: [
      (r) => {
        const from = int(r, 2, 4);
        const to = from + int(r, 3, 6);
        return strategy(r, {
          scene: { kind: "ruler", from, to, max: 12 },
          say: "띠가 0이 아닌 눈금에서 시작해. 길이를 어떻게 알 수 있을까?",
          text: "0이 아닌 곳에서 시작하면?",
          good: "1 cm 칸이 몇 개인지 세요",
          bad: "끝 눈금의 숫자를 읽어요",
          trap: "3-4-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 끝 눈금 숫자는 0부터 잰 길이야.",
            "띠가 0에서 시작하지 않았어.",
            "띠가 덮은 칸만 세어야 해.",
            "칸을 세는 방법을 골라.",
          ],
          reveal: `${from}부터 ${to}까지 1 cm 칸이 ${to - from}개라서 ${to - from} cm야. 끝 눈금 ${josa(to, "은", "는")} 0부터 잰 길이야.`,
        });
      },
      (r) => {
        const from = int(r, 1, 3);
        const to = from + int(r, 4, 7);
        return mistake(r, {
          scene: { kind: "ruler", from, to, max: 12 },
          intro: "자룡이가 띠의 길이를 읽었어.",
          right: `"${from}부터 ${to}까지 ${to - from}칸이니까 ${to - from} cm야."`,
          wrong: `"끝이 ${josa(to, "이니까", "니까")} ${to} cm야."`,
          check: "띠가 어느 눈금에서 시작하는지 봐.",
          revealRight: `1 cm가 ${to - from}칸이라서 ${to - from} cm. 자룡이 말이 맞아.`,
          revealWrong: `띠는 ${from}에서 시작했어. ${from}부터 ${to}까지 세면 ${to - from} cm야.`,
        });
      },
    ],
  },

  // ── 3-4-3 약 몇 cm, 어림 (오개념 a 눈금 사이 길이를 버리거나 늘 올림) ──
  "3-4-3": {
    calc: (r, lv): Draft => {
      const whole = int(r, 3, 9);
      const frac = pick(r, [0.2, 0.3, 0.7, 0.8]);
      const from = lv === 3 ? int(r, 1, 2) : 0;
      const to = Math.round((from + whole + frac) * 10) / 10;
      const ans = whole + (frac > 0.5 ? 1 : 0);
      const slip = frac > 0.5 ? whole : whole + 1;
      return {
        format: lv === 1 ? "choose" : "number",
        say: "띠의 길이는 약 몇 cm일까? 더 가까운 눈금을 읽어 봐.",
        text: "띠의 길이는 약 몇 cm?",
        scene: { kind: "ruler", from, to, max: 12 },
        choices: lv === 1 ? shuffled(r, [String(whole), String(whole + 1)]) : null,
        answer: String(ans),
        traps: { [String(slip)]: "3-4-3:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 띠의 끝이 두 눈금 사이에 있어.",
          "끝이 어느 눈금에 더 가까운지 봐.",
          from > 0 ? "시작 눈금부터 더 가까운 눈금까지 칸을 세어 봐." : "더 가까운 눈금의 숫자를 읽어.",
          "'약'을 붙여 그 길이로 말해.",
        ],
        reveal: from > 0 ? `띠의 끝이 ${from + ans} 눈금에 더 가까워. ${from}부터 ${from + ans}까지 ${ans}칸이라서 약 ${ans} cm야.` : `띠의 끝이 ${ans} 눈금에 더 가까워. 그래서 약 ${ans} cm야.`,
      };
    },
    story: (r, lv): Draft => {
      const e = int(r, 5, 12);
      const under = r() < 0.5;
      return {
        format: "story",
        say: under
          ? `자룡이가 크레파스를 쟀더니 끝이 ${e} cm 눈금에 조금 못 미쳤어. ${e - 1} cm보다는 ${e} cm에 훨씬 가까워. 크레파스는 약 몇 cm일까?`
          : `자룡이가 크레파스를 쟀더니 끝이 ${e} cm 눈금을 조금 넘었어. ${e + 1} cm보다는 ${e} cm에 훨씬 가까워. 크레파스는 약 몇 cm일까?`,
        text: under ? `${e} cm에 조금 못 미침. 약 몇 cm?` : `${e} cm를 조금 넘음. 약 몇 cm?`,
        scene: null,
        choices: lv === 1 ? shuffled(r, [String(e), String(under ? e - 1 : e + 1)]) : null,
        answer: String(e),
        traps: { [String(under ? e - 1 : e + 1)]: "3-4-3:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 어느 눈금에 더 가까운지 들어 봐.",
          "'약 몇 cm'는 더 가까운 눈금으로 말하는 거야.",
          "조금 모자라거나 조금 넘어도, 가까운 눈금을 읽어.",
          "가까운 눈금이 답이야.",
        ],
        reveal: `${e} cm에 더 가까우니까 약 ${e} cm야.`,
      };
    },
    think: [
      (r) => {
        const whole = int(r, 4, 8);
        return strategy(r, {
          scene: { kind: "ruler", from: 0, to: whole + 0.8, max: 12 },
          say: `띠의 끝이 ${josa(whole, "과", "와")} ${whole + 1} 사이에서 ${whole + 1}에 더 가까워. 길이를 어떻게 말할까?`,
          text: "두 눈금 사이에서 끝났을 때는?",
          good: "더 가까운 눈금을 읽어 '약'을 붙여요",
          bad: "늘 작은 눈금을 읽어요",
          trap: "3-4-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 늘 작은 쪽을 읽으면 많이 모자랄 때도 있어.",
            "끝이 어느 눈금에 더 가까운지 봐.",
            "가까운 쪽으로 말하면 실제 길이와 가장 비슷해.",
            "가까운 눈금을 쓰는 방법을 골라.",
          ],
          reveal: `끝이 ${whole + 1}에 더 가까우니까 약 ${whole + 1} cm라고 해.`,
        });
      },
      (r) => {
        const whole = int(r, 4, 8);
        return mistake(r, {
          scene: { kind: "ruler", from: 0, to: whole + 0.2, max: 12 },
          intro: "자룡이가 띠의 길이를 어림했어.",
          right: `"${whole}에 더 가까우니까 약 ${whole} cm야."`,
          wrong: `"${josa(whole, "을", "를")} 넘었으니까 약 ${whole + 1} cm야."`,
          check: "띠의 끝이 어느 눈금에 더 가까운지 봐.",
          revealRight: `끝이 ${whole}에 더 가까워. 약 ${whole} cm. 자룡이 말이 맞아.`,
          revealWrong: `조금 넘었어도 ${whole}에 더 가까워. 약 ${whole} cm야.`,
        });
      },
    ],
  },

  // ── 3-5-1 기준을 정해 분류 (오개념 a 사람마다 답이 다른 기준으로 나눔) ──
  "3-5-1": {
    calc: (r, lv): Draft => {
      if (lv === 3) {
        const good = pick(r, ["색깔", "모양", "크기"]);
        const [bad1, bad2] = ["예쁜 것과 안 예쁜 것", "좋아하는 것과 싫어하는 것"];
        return {
          format: "choose",
          say: "조각들을 나누려고 해. 누가 나누어도 똑같이 나뉘는 기준은 무엇일까?",
          text: "누가 나누어도 똑같이 나뉘는 기준은?",
          scene: { kind: "tokens", items: tokensByColor(r, [3, 2, 3]) },
          choices: shuffled(r, [good, bad1, bad2]),
          answer: good,
          traps: { [bad1]: "3-5-1:a", [bad2]: "3-5-1:a" },
          fastSeconds: FAST_CHOOSE,
          hints: [
            "괜찮아, 다시 생각해 볼까? 사람마다 생각이 다를 수 있는 기준이 있어.",
            "예쁜지, 좋은지는 사람마다 달라.",
            "눈으로 보고 누구나 똑같이 말할 수 있는 기준을 찾아봐.",
            "분명한 기준을 골라.",
          ],
          reveal: `${josa(good, "은", "는")} 누가 봐도 똑같이 나눌 수 있어. 예쁜 것, 좋아하는 것은 사람마다 달라.`,
        };
      }
      const colors = shuffled(r, COLORS).slice(0, int(r, 2, 3));
      const items = tokensByColor(r, colors.map(() => int(r, 1, 3)), colors);
      const by = lv === 1 ? "색깔" : pick(r, ["색깔", "모양"]);
      const ans = by === "색깔" ? kinds(items.map((t) => t.color)) : kinds(items.map((t) => t.shape));
      return {
        format: lv === 1 ? "choose" : "number",
        say: `조각들을 ${by}에 따라 나누면 몇 가지로 나뉠까?`,
        text: `${by}에 따라 나누면 몇 가지?`,
        scene: { kind: "tokens", items },
        choices: lv === 1 ? ["1", "2", "3"] : null,
        answer: String(ans),
        traps: {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 조각을 다시 볼까?",
          `${josa(by, "만", "만")} 보고, 크기나 다른 것은 생각하지 마.`,
          `서로 다른 ${josa(by, "이", "가")} 몇 가지 나오는지 하나씩 짚어 봐.`,
          "나온 가짓수가 답이야.",
        ],
        reveal: `${by}에 따라 나누면 ${ans}가지로 나뉘어.`,
      };
    },
    story: (r, lv): Draft => {
      const [crit, ok] = byLevel(
        lv,
        pick(r, [["색깔", true], ["모양", true]] as [string, boolean][]),
        pick(r, [["색깔", true], ["귀여운 것과 안 귀여운 것", false]] as [string, boolean][]),
        pick(r, [["멋진 것과 안 멋진 것", false], ["재미있는 것과 재미없는 것", false], ["크기", true]] as [string, boolean][]),
      );
      const yes = "좋은 기준이에요";
      const no = "사람마다 달라서 좋은 기준이 아니에요";
      return {
        format: "story",
        say: `자룡이가 장난감을 '${crit}'${particle(crit, "으로", "로")} 나누려고 해. 좋은 분류 기준일까?`,
        text: `'${crit}'${particle(crit, "으로", "로")} 나누기, 좋은 기준일까?`,
        scene: null,
        choices: [yes, no],
        answer: ok ? yes : no,
        traps: ok ? {} : { [yes]: "3-5-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 다시 생각해 볼까? 친구가 나눠도 똑같이 나뉠까?",
          "좋은 기준은 누가 나누어도 결과가 같아.",
          "눈으로 보고 누구나 똑같이 말할 수 있는지 생각해 봐.",
          "그 기준으로 친구와 내가 똑같이 나눌 수 있는지 보고 골라.",
        ],
        reveal: ok ? `${josa(crit, "은", "는")} 누가 나누어도 똑같아서 좋은 기준이야.` : "그 기준은 사람마다 생각이 달라서 결과가 달라져. 좋은 기준이 아니야.",
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "tokens", items: tokensByColor(r, [2, 3, 2]) },
          say: "좋은 분류 기준은 어떤 것일까?",
          text: "좋은 분류 기준은?",
          good: "누가 나누어도 똑같이 나뉘는 기준이에요",
          bad: "내 마음에 드는지로 나누는 기준이에요",
          trap: "3-5-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 내 마음과 친구 마음은 같을까?",
            "기준이 분명하면 누가 해도 결과가 같아.",
            "색깔, 모양, 크기는 누구나 똑같이 볼 수 있어.",
            "분명한 기준을 말한 것을 골라.",
          ],
          reveal: "좋은 기준은 누가 나누어도 결과가 같은 분명한 기준이야. 색깔·모양·크기처럼.",
        }),
      (r) =>
        mistake(r, {
          scene: { kind: "tokens", items: tokensByColor(r, [2, 2, 3]) },
          intro: "자룡이가 조각을 나눌 기준을 말했어.",
          right: '"모양에 따라 나눌래. 누가 해도 똑같아."',
          wrong: '"예쁜 것과 안 예쁜 것으로 나눌래. 누가 해도 똑같아."',
          check: "그 기준이 사람마다 다를 수 있는지 생각해 봐.",
          revealRight: "모양은 누가 봐도 같아서 좋은 기준이야. 자룡이 말이 맞아.",
          revealWrong: "예쁜지는 사람마다 달라. 누가 해도 똑같지 않아.",
        }),
    ],
  },

  // ── 3-5-2 분류하고 개수 세기 (오개념 a 두 번 세거나 빠뜨림) ──
  "3-5-2": {
    calc: (r, lv): Draft => {
      const counts = shuffled(r, lv === 1 ? [2, 3, 4] : [int(r, 2, 4), int(r, 3, 5), int(r, 4, 6)]);
      const items = tokensByColor(r, counts);
      if (lv === 3) {
        const color = pick(r, COLORS);
        const shape = pick(r, SHAPES);
        const n = items.filter((t) => t.color === color && t.shape === shape).length;
        return {
          format: "number",
          say: `${color} ${josa(SHAPE_KO[shape], "은", "는")} 몇 개일까?`,
          text: `${color} ${josa(SHAPE_KO[shape], "은", "는")} 몇 개?`,
          scene: { kind: "tokens", items },
          choices: null,
          answer: String(n),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 조각을 다시 볼까? 두 가지를 함께 봐야 해.",
            `먼저 ${josa(color, "을", "를")} 찾고, 그중에서 ${SHAPE_KO[shape]}만 골라.`,
            "센 조각에 하나씩 표시하며 세어 봐.",
            "표시한 수가 답이야. 하나도 없을 수도 있어.",
          ],
          reveal: `${color}이면서 ${SHAPE_KO[shape]}인 조각은 ${n}개야.`,
        };
      }
      const i = int(r, 0, 2);
      const color = COLORS[i];
      const n = counts[i];
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${color} 조각은 몇 개일까?`,
        text: `${color} 조각은 몇 개?`,
        scene: { kind: "tokens", items },
        choices: lv === 1 ? numChoices(r, n, [n + 1, n - 1], 1, 30) : null,
        answer: String(n),
        traps: { [String(n + 1)]: "3-5-2:a", [String(n - 1)]: "3-5-2:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 세어 볼까? 모양과 크기는 상관없어.",
          `${color} 조각만 찾아봐.`,
          "센 조각에 하나씩 표시하며 세면 빠뜨리거나 두 번 세지 않아.",
          "표시한 수가 답이야.",
        ],
        reveal: `${color} 조각은 ${n}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const counts = shuffled(r, lv === 1 ? [2, 3, 5] : lv === 2 ? [3, 4, 5] : [4, 5, 6]);
      const items = tokensByColor(r, counts);
      const askMost = r() < 0.6;
      const pickIdx = counts.indexOf(askMost ? Math.max(...counts) : Math.min(...counts));
      const second = counts.indexOf([...counts].sort((a, b) => a - b)[1]); // 가운데 수: 하나를 더 세거나 빠뜨리면 헷갈리는 색
      return {
        format: "story",
        say: `자룡이네 반 친구들이 좋아하는 색깔 조각을 하나씩 골랐어. 가장 ${askMost ? "많이" : "적게"} 고른 색깔은 무엇일까?`,
        text: `가장 ${askMost ? "많이" : "적게"} 고른 색깔은?`,
        scene: { kind: "tokens", items },
        choices: [...COLORS],
        answer: COLORS[pickIdx],
        traps: lv === 3 ? { [COLORS[second]]: "3-5-2:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 조각을 다시 볼까? 색깔별로 나눠 세어 봐.",
          "한 색깔씩 표시하며 세면 빠뜨리지 않아.",
          "세 색깔의 수를 비교해 봐.",
          `가장 ${askMost ? "큰" : "작은"} 수의 색깔을 골라.`,
        ],
        reveal: `${COLORS.map((c, k) => `${c} ${counts[k]}개`).join(", ")}. 가장 ${askMost ? "많은" : "적은"} 색깔은 ${josa(COLORS[pickIdx], "이야", "야")}.`,
      };
    },
    think: [
      (r) =>
        strategy(r, {
          scene: { kind: "tokens", items: tokensByColor(r, [4, 3, 5]) },
          say: "조각을 빠짐없이, 두 번 세지 않고 세려면 어떻게 할까?",
          text: "빠짐없이 세는 방법은?",
          good: "센 것에 표시하며 세요",
          bad: "눈으로 한 번 훑어보며 세요",
          trap: "3-5-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 훑어보면 어디까지 셌는지 잊기 쉬워.",
            "센 것과 안 센 것을 구별할 수 있어야 해.",
            "하나 셀 때마다 무언가를 해 두면 좋아.",
            "표시하는 방법을 골라.",
          ],
          reveal: "센 것에 표시하며 세면 빠뜨리거나 두 번 세지 않아.",
        }),
      (r) => {
        const counts = [int(r, 3, 5), int(r, 2, 4), int(r, 2, 4)];
        const items = tokensByColor(r, counts);
        const n = counts[0];
        return mistake(r, {
          scene: { kind: "tokens", items },
          intro: "자룡이가 빨강 조각을 셌어.",
          right: `"빨강은 ${n}개야."`,
          wrong: `"빨강은 ${n + 1}개야."`,
          check: "빨강 조각에 하나씩 표시하며 세어 봐.",
          revealRight: `빨강 조각은 ${n}개. 자룡이 말이 맞아.`,
          revealWrong: `하나를 두 번 셌어. 빨강 조각은 ${n}개야.`,
        });
      },
    ],
  },

  // ── 3-6-1 2·5·10씩 묶어 세기 (오개념 a 묶음 수와 전체 수를 헷갈림) ──
  "3-6-1": {
    calc: (r, lv): Draft => {
      const each = pick(r, [2, 5, 10]);
      const groups = each === 10 ? int(r, 2, 5) : int(r, 2, lv === 1 ? 4 : 6);
      const thing = pick(r, THINGS);
      const n = each * groups;
      if (lv === 3) {
        return {
          format: "number",
          say: `${thing} ${n}개를 ${each}개씩 묶으면 몇 묶음이 될까?`,
          text: `${n}개를 ${each}개씩 묶으면 몇 묶음?`,
          scene: n <= 20 ? { kind: "objects", thing, count: n, layout: "row" } : null,
          choices: null,
          answer: String(groups),
          traps: {},
          fastSeconds: FAST_STORY,
          hints: [
            `괜찮아, 다시 생각해 볼까? ${each}개씩 묶음을 하나씩 만들어 봐.`,
            `${each}씩 뛰어 세면서 손가락을 하나씩 펴 봐.`,
            `${josa(n, "이", "가")} 될 때까지 뛰어 세.`,
            "편 손가락 수가 묶음 수야.",
          ],
          reveal: `${[...Array(groups)].map((_, k) => each * (k + 1)).join(", ")}. ${each}씩 ${groups}번이라서 ${groups}묶음이야.`,
        };
      }
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${each}개씩 묶여 있어. 모두 몇 개일까? ${each}씩 뛰어 세어 봐.`,
        text: `${each}개씩 묶음, 모두 몇 개?`,
        scene: { kind: "equal_groups", thing, groups, each },
        choices: lv === 1 ? numChoices(r, n, [groups, n + each, n - each], 1, 100) : null,
        answer: String(n),
        traps: { [String(groups)]: "3-6-1:a" },
        fastSeconds: FAST_MANIPULATE,
        hints: [
          "괜찮아, 다시 볼까? 묶음의 수가 아니라 모두 몇 개인지 물었어.",
          `한 묶음에 ${each}개씩이야.`,
          `묶음을 하나씩 짚으며 ${each}씩 뛰어 세어 봐.`,
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `${[...Array(groups)].map((_, k) => each * (k + 1)).join(", ")}. 모두 ${n}개야.`,
      };
    },
    story: (r, lv): Draft => {
      const each = pick(r, [2, 5, 10]);
      const groups = each === 10 ? int(r, 2, 5) : int(r, 2, lv === 1 ? 4 : 7);
      const [what, unit] = each === 2 ? ["양말", "켤레"] : each === 5 ? ["손가락", "손"] : ["달걀", "줄"];
      const n = each * groups;
      return {
        format: "story",
        say:
          each === 2
            ? `양말 한 켤레는 2짝이야. 양말 ${groups}켤레는 모두 몇 짝일까?`
            : each === 5
              ? `한 손에는 손가락이 5개 있어. 손 ${groups}개의 손가락은 모두 몇 개일까?`
              : `달걀이 한 줄에 10개씩 ${groups}줄 있어. 달걀은 모두 몇 개일까?`,
        text: `${what} ${each}씩 ${groups}${unit}. 모두?`,
        scene: null,
        choices: lv === 1 ? numChoices(r, n, [groups, n + each], 1, 100) : null,
        answer: String(n),
        traps: { [String(groups)]: "3-6-1:a" },
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 묶음 하나에 몇 개씩인지 들어.",
          `${each}씩 묶어 세면 빨라.`,
          `${each}씩 ${groups}번 뛰어 세어 봐.`,
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `${each}씩 ${groups}번 뛰어 세면 ${josa(n, "이야", "야")}.`,
      };
    },
    think: [
      (r) => {
        const each = pick(r, [2, 5]);
        return strategy(r, {
          scene: { kind: "equal_groups", thing: pick(r, THINGS), groups: 4, each },
          say: `${each}개씩 묶어 세면 왜 편할까?`,
          text: `${each}개씩 묶어 세면 좋은 까닭은?`,
          good: `${each}씩 뛰어 세면 하나씩 세는 것보다 빨라요`,
          bad: "묶음 수만 세면 모두 몇 개인지 알 수 있어요",
          trap: "3-6-1:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 묶음 수와 모두의 수는 같을까?",
            `한 묶음에 ${each}개씩 들어 있어.`,
            "묶음마다 여러 개를 한꺼번에 셀 수 있어.",
            "빨리 세는 까닭을 골라.",
          ],
          reveal: `${each}씩 뛰어 세면 한 번에 ${each}개씩 세어서 빨라. 묶음 수는 모두의 수와 달라.`,
        });
      },
      (r) => {
        const groups = int(r, 3, 6);
        return mistake(r, {
          scene: { kind: "equal_groups", thing: pick(r, THINGS), groups, each: 5 },
          intro: "자룡이가 모두 몇 개인지 말했어.",
          right: `"5씩 ${groups}번 뛰어 세면 ${josa(5 * groups, "이야", "야")}."`,
          wrong: `"묶음이 ${groups}개니까 ${groups}개야."`,
          check: "한 묶음에 몇 개씩 있는지 봐.",
          revealRight: `5씩 ${groups}묶음은 ${5 * groups}개. 자룡이 말이 맞아.`,
          revealWrong: `${groups}개는 묶음의 수야. 모두는 5씩 뛰어 세서 ${5 * groups}개야.`,
        });
      },
    ],
  },

  // ── 3-6-2 몇의 몇 배 (오개념 a 3의 4배를 3+4로 생각) ──
  "3-6-2": {
    calc: (r, lv): Draft => {
      const a = int(r, 2, lv === 1 ? 4 : 6);
      const b = int(r, 2, lv === 1 ? 4 : 5);
      const thing = pick(r, THINGS);
      return {
        format: lv === 1 ? "choose" : "number",
        say: `${a}의 ${b}배는 얼마일까?`,
        text: `${a}의 ${b}배는?`,
        scene: lv === 3 ? null : { kind: "equal_groups", thing, groups: b, each: a },
        choices: lv === 1 ? numChoices(r, a * b, [a + b, a * b + a], 1, 100) : null,
        answer: String(a * b),
        traps: a + b !== a * b ? { [String(a + b)]: "3-6-2:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          `괜찮아, 다시 생각해 볼까? ${a}의 ${b}배는 ${a}에 ${josa(b, "을", "를")} 더하는 게 아니야.`,
          `${a}씩 묶음이 ${b}번 있다는 뜻이야.`,
          `${a}씩 ${b}번 뛰어 세어 봐.`,
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `${a}의 ${b}배는 ${a}씩 ${b}묶음이라서 ${josa(a * b, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 2, lv === 1 ? 4 : 6);
      const b = int(r, 2, lv === 1 ? 3 : 5);
      return {
        format: "story",
        say: `자룡이는 사탕이 ${a}개 있어. 친구는 자룡이의 ${b}배만큼 있어. 친구의 사탕은 몇 개일까?`,
        text: `자룡이 ${a}개, 친구는 ${b}배. 친구는?`,
        scene: lv === 1 ? { kind: "equal_groups", thing: "쿠키", groups: b, each: a } : null,
        choices: lv === 1 ? numChoices(r, a * b, [a + b, a * b + a], 1, 100) : null,
        answer: String(a * b),
        traps: a + b !== a * b ? { [String(a + b)]: "3-6-2:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? '몇 배'가 무슨 뜻인지 생각해 봐.",
          `${b}배는 자룡이 사탕만큼씩 ${b}번이라는 뜻이야.`,
          `${a}씩 ${b}번 뛰어 세어 봐.`,
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `${a}의 ${b}배는 ${a}씩 ${b}번이라서 ${a * b}개야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 3, 5);
        const b = int(r, 3, 4);
        return strategy(r, {
          scene: { kind: "equal_groups", thing: pick(r, THINGS), groups: b, each: a },
          say: `${a}의 ${b}배는 무슨 뜻일까?`,
          text: `${a}의 ${b}배는?`,
          good: `${josa(a, "을", "를")} ${b}번 더한 거예요`,
          bad: `${a}에 ${josa(b, "을", "를")} 더한 거예요`,
          trap: "3-6-2:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 그림의 묶음을 봐.",
            `한 묶음에 ${a}개씩, 묶음이 ${b}개야.`,
            "같은 묶음이 몇 번 있는지가 '배'야.",
            "같은 수를 여러 번 더하는 것을 골라.",
          ],
          reveal: `${a}의 ${b}배는 ${josa(a, "을", "를")} ${b}번 더한 ${josa(a * b, "이야", "야")}.`,
        });
      },
      (r) => {
        const a = int(r, 3, 5);
        const b = int(r, 3, 4);
        return mistake(r, {
          scene: null,
          intro: `자룡이가 ${a}의 ${b}배를 구했어.`,
          right: `"${plusRepeat(a, b)} = ${josa(a * b, "이야", "야")}."`,
          wrong: `"${a} + ${b} = ${josa(a + b, "이야", "야")}."`,
          check: "배는 같은 수를 여러 번 더하는 거라는 걸 떠올려 봐.",
          revealRight: `${josa(a, "을", "를")} ${b}번 더하면 ${a * b}. 자룡이 말이 맞아.`,
          revealWrong: `${a}의 ${b}배는 ${josa(a, "을", "를")} ${b}번 더한 거야. ${josa(a * b, "이야", "야")}.`,
        });
      },
    ],
  },

  // ── 3-6-3 곱셈식 (오개념 a 3×4를 3+4로 계산, b 묶음 수와 묶음 안 개수를 바꿔 씀) ──
  "3-6-3": {
    calc: (r, lv): Draft => {
      const a = int(r, 2, lv === 3 ? 6 : 5);
      let b = int(r, 2, 5);
      if (lv === 1 && b === a) b = a === 5 ? 4 : a + 1;
      if (lv === 1) {
        const right = `${a} × ${b}`;
        const plus = `${a} + ${b}`;
        return {
          format: "choose",
          say: `${josa(plusRepeat(a, b), "을", "를")} 곱셈식으로 나타내면 어느 것일까?`,
          text: `${plusRepeat(a, b)} = ?`,
          scene: { kind: "number_sentence", text: plusRepeat(a, b) },
          choices: shuffled(r, [right, plus, `${b} × ${b}`]),
          answer: right,
          traps: { [plus]: "3-6-3:a" },
          fastSeconds: FAST_STORY,
          hints: [
            "괜찮아, 다시 볼까? 같은 수가 몇 번 더해졌는지 세어 봐.",
            `더해진 수는 ${josa(a, "이야", "야")}. 몇 번 더해졌을까?`,
            "같은 수 × 더한 횟수로 써.",
            "곱하기 기호(×)가 있는 식을 골라.",
          ],
          reveal: `${josa(a, "을", "를")} ${b}번 더했으니 ${right}.`,
        };
      }
      const story = lv === 3;
      return {
        format: "number",
        say: story ? `${a}씩 ${b}묶음을 곱셈식으로 나타내고 계산해 봐. 얼마일까?` : `${a} × ${josa(b, "은", "는")} 얼마일까?`,
        text: story ? `${a}씩 ${b}묶음 = ${a} × ${b} = □` : `${a} × ${b} = □`,
        scene: story ? { kind: "equal_groups", thing: pick(r, THINGS), groups: b, each: a } : { kind: "number_sentence", text: `${a} × ${b}` },
        choices: null,
        answer: String(a * b),
        traps: a + b !== a * b ? { [String(a + b)]: "3-6-3:a" } : {},
        fastSeconds: FAST_MANIPULATE,
        hints: [
          `괜찮아, 다시 생각해 볼까? ${a} × ${josa(b, "은", "는")} ${a}에 ${josa(b, "을", "를")} 더하는 게 아니야.`,
          `${a} × ${josa(b, "은", "는")} ${josa(a, "을", "를")} ${b}번 더한 거야.`,
          `${a}씩 ${b}번 뛰어 세어 봐.`,
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `${a} × ${josa(b, "은", "는")} ${josa(a, "을", "를")} ${b}번 더한 ${josa(a * b, "이야", "야")}.`,
      };
    },
    story: (r, lv): Draft => {
      const a = int(r, 2, lv === 1 ? 4 : 6);
      const b = int(r, 2, lv === 1 ? 4 : 5);
      const thing = pick(r, ["쿠키", "귤", "사과"] as Thing[]);
      return {
        format: "story",
        say: `접시 ${b}개에 ${josa(thing, "이", "가")} ${a}${COUNTER_WORD[thing]}씩 있어. 곱셈식으로 나타내면 ${a} × ${josa(b, "이야", "야")}. ${josa(thing, "은", "는")} 모두 몇 개일까?`,
        text: `${a}개씩 ${b}접시 = ${a} × ${b}. 모두?`,
        scene: lv === 3 ? null : { kind: "equal_groups", thing, groups: b, each: a },
        choices: lv === 1 ? numChoices(r, a * b, [a + b, a * b + a], 1, 100) : null,
        answer: String(a * b),
        traps: a + b !== a * b ? { [String(a + b)]: "3-6-3:a" } : {},
        fastSeconds: FAST_STORY,
        hints: [
          "괜찮아, 이야기를 다시 들어 볼까? 접시마다 같은 수만큼 있어.",
          `${a} × ${josa(b, "은", "는")} ${josa(a, "을", "를")} ${b}번 더한 거야.`,
          `${a}씩 ${b}번 뛰어 세어 봐.`,
          "마지막에 말한 수가 답이야.",
        ],
        reveal: `${a} × ${b} = ${a * b}. 모두 ${a * b}개야.`,
      };
    },
    think: [
      (r) => {
        const a = int(r, 3, 5);
        const b = int(r, 3, 4);
        return strategy(r, {
          scene: { kind: "number_sentence", text: `${a} × ${b}` },
          say: `${a} × ${josa(b, "을", "를")} 어떻게 계산할까?`,
          text: `${a} × ${b}, 어떻게 계산할까?`,
          good: `${josa(a, "을", "를")} ${b}번 더해요`,
          bad: `${josa(a, "과", "와")} ${josa(b, "을", "를")} 더해요`,
          trap: "3-6-3:a",
          hints: [
            "괜찮아, 다시 생각해 보자. 곱셈은 같은 수를 여러 번 더하는 거야.",
            `${a} × ${josa(b, "은", "는")} ${a}씩 ${b}묶음이야.`,
            "묶음을 그려 보면 알 수 있어.",
            "여러 번 더하는 방법을 골라.",
          ],
          reveal: `${a} × ${josa(b, "은", "는")} ${plusRepeat(a, b)} = ${josa(a * b, "이야", "야")}.`,
        });
      },
      (r) => {
        const a = int(r, 3, 6);
        const b = int(r, 2, 4);
        return mistake(r, {
          scene: { kind: "equal_groups", thing: pick(r, THINGS), groups: b, each: a },
          intro: "자룡이가 그림을 곱셈식으로 나타냈어.",
          right: `"${a}씩 ${b}묶음이니까 ${a} × ${b} = ${josa(a * b, "이야", "야")}."`,
          wrong: `"${a}씩 ${b}묶음이니까 ${a} + ${b} = ${josa(a + b, "이야", "야")}."`,
          check: "곱셈식의 값을 뛰어 세기로 확인해 봐.",
          revealRight: `${a}씩 ${b}번 뛰어 세면 ${a * b}. 자룡이 말이 맞아.`,
          revealWrong: `${a}씩 ${b}묶음은 ${a} × ${b}. ${josa(a, "을", "를")} ${b}번 더해서 ${josa(a * b, "이야", "야")}.`,
        });
      },
    ],
  },
};
