/**
 * AI 튜터 적응형 진단 (3문항 묶음 경로 방식).
 * 설계 원본: plan/ai-tutor-curriculum.md 08장. 규칙을 고칠 때는 문서와 함께 고친다.
 *
 * 흐름: 준비 운동 1 → 묶음 3개(묶음마다 단계를 오르내림) → 마무리 1 = 10문항.
 * 문항 생성·채점·길 바꾸기는 모두 코드가 한다 (AI 없음).
 *
 * 주의: DiagnosisItem에는 정답(answer)이 들어 있다. 화면에는 publicItem()으로 정답을 뺀 것만 보낸다.
 */

import { allPrerequisites, objectiveById, OBJECTIVES, orderOf, type StageId } from "./curriculum";

// ───────────────────────── 문항 모양 ─────────────────────────

export type Thing = "사과" | "별" | "쿠키" | "구슬" | "귤";
export type ShapeKind = "circle" | "triangle" | "square";
export type SolidKind = "box" | "cylinder" | "ball";

/** 화면이 그릴 장면. 그림·조작 컴포넌트는 개발 4단계에서 만든다. */
export type Scene =
  | { kind: "objects"; thing: Thing; count: number; layout: "row" | "scattered" }
  | { kind: "groups"; thing: Thing; left: number; right: number; spread: "left" | "right" }
  | { kind: "split"; thing: Thing; total: number; known: number }
  | { kind: "take_away"; thing: Thing; total: number; removed: number }
  | { kind: "ten_frame"; filled: number }
  | { kind: "bundles"; tens: number; ones: number }
  | { kind: "shapes"; options: { shape: ShapeKind; rotation: number }[] }
  | { kind: "solids"; options: SolidKind[] }
  | { kind: "pencils"; lengths: [number, number]; offsets: [number, number] }
  | { kind: "clock"; hour: number; minute: number }
  | { kind: "pattern"; seq: ShapeKind[] }
  | { kind: "number_sentence"; text: string }
  /** 한 줄로 선 물건. mark번째(0부터)를 동그라미로 표시. 왼쪽이 '앞' */
  | { kind: "line"; things: Thing[]; mark: number }
  /** 모양 하나를 크게 (보기 버튼이 아니라 그림으로 보여 줄 때) */
  | { kind: "figure"; shape: ShapeKind; rotation: number }
  /** 시소: 양쪽 물건(그림 글자)과 내려간 쪽 */
  | { kind: "seesaw"; left: string; right: string; down: "left" | "right" }
  /** 두 판(가·나)의 넓이 비교: 가로·세로 칸 수. grid면 칸 선을 그린다 */
  | { kind: "areas"; a: [number, number]; b: [number, number]; grid: boolean }
  /** 두 그릇(가·나): 너비(1~3)와 물 높이(1~5) */
  | { kind: "cups"; a: { width: number; level: number }; b: { width: number; level: number } }
  /** 수 모형: 백 모형(판)·십 모형(막대)·일 모형(낱개) 수 */
  | { kind: "blocks"; hundreds: number; tens: number; ones: number }
  /** 자(0~max cm) 위에 띠 하나: from~to cm (소수 한 자리까지) */
  | { kind: "ruler"; from: number; to: number; max: number }
  /** 쌓기나무: 앞줄·뒷줄의 칸별 높이(왼쪽부터). mark = 빨간 쌓기나무 하나 */
  | { kind: "cubes"; front: number[]; back: number[]; mark: { row: "front" | "back"; col: number; level: number } | null }
  /** 도형 윤곽 1~3개 (예가 아닌 도형·칠교 조각 포함) */
  | { kind: "outline"; items: { shape: OutlineKind; rotation: number }[] }
  /** 분류할 조각들: 모양·색·크기 */
  | { kind: "tokens"; items: { shape: ShapeKind; color: TokenColor; big: boolean }[] }
  /** 똑같은 묶음: groups개 묶음에 each개씩 */
  | { kind: "equal_groups"; thing: Thing; groups: number; each: number }
  /** 표: 첫 줄은 제목 칸. 빈 칸은 "?"로 쓴다. rowHead = 각 줄 첫 칸도 제목 칸 (덧셈표·곱셈표) */
  | { kind: "table"; rows: string[][]; rowHead: boolean }
  /** ○ 그래프: 항목마다 아래부터 ○를 쌓는다 (칸 수 max) */
  | { kind: "graph"; labels: string[]; counts: number[]; max: number }
  /** 달력 한 달: start = 1일의 요일(0 일요일), days = 날수, mark = 동그라미 친 날 */
  | { kind: "calendar"; month: number; start: number; days: number; mark: number[] };

export type OutlineKind =
  | "triangle"
  | "right_triangle"
  | "thin_triangle"
  | "square"
  | "rectangle"
  | "quad"
  | "parallelogram"
  | "circle"
  | "ellipse"
  | "open_triangle"
  | "curved_triangle"
  | "open_square"
  | "pentagon";
export type TokenColor = "빨강" | "파랑" | "노랑";

export type ItemFormat = "count" | "number" | "choose" | "story" | "mistake" | "strategy";

export type DiagnosisItem = {
  /** 묶음 번호 + 칸, 예: "A1.2". 준비 운동 "warmup", 마무리 "finish" */
  slotId: string;
  objectiveId: string;
  /** 계산 문항인지, 이해 확인(생각) 문항인지 */
  target: "calc" | "think";
  format: ItemFormat;
  /** 자룡이가 소리로 읽어 주는 말 */
  say: string;
  /** 짧은 글 모드에서 보여 줄 문장 */
  text: string;
  scene: Scene | null;
  /** 고르기 문항의 선택지 (화면 표시용 값). 없으면 숫자 입력 */
  choices: string[] | null;
  /** 정답 (서버만) */
  answer: string;
  /** 알려진 실수 답 → 오개념 번호 (서버만) */
  traps: Record<string, string>;
  /** 이 시간(초) 안에 맞히면 '빠름'. 자룡이 말이 끝난 뒤부터 잰다 */
  fastSeconds: number;
};

export type PublicItem = Omit<DiagnosisItem, "answer" | "traps">;

export function publicItem(item: DiagnosisItem): PublicItem {
  const rest: Partial<DiagnosisItem> = { ...item };
  delete rest.answer;
  delete rest.traps;
  return rest as PublicItem;
}

// ───────────────────────── 난수 ─────────────────────────

export type Rand = () => number;

/** 같은 씨앗이면 같은 문항이 나온다 (기록 재현용) */
export function seededRand(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

/**
 * 받침에 따라 조사를 붙인다. 숫자는 한자어 읽기(일, 이, 삼 …, 십)의 끝소리로 판단한다.
 * 예: josa(5, "는", "은") → "5는", josa(3, "과", "와") → "3과", josa("별", "이", "가") → "별이"
 */
export function josa(word: string | number, withBatchim: string, withoutBatchim: string): string {
  const w = String(word).trim();
  const last = w.slice(-1);
  let batchim: boolean;
  let rieul: boolean; // ㄹ 받침 뒤에는 '으로'가 아니라 '로' (일로, 칠로, 색깔로)
  if (/[0-9]/.test(last)) {
    batchim = "013678".includes(last);
    rieul = "178".includes(last);
  } else {
    const code = last.charCodeAt(0) - 0xac00;
    batchim = code >= 0 && code < 11172 && code % 28 !== 0;
    rieul = batchim && code % 28 === 8;
  }
  if (withBatchim === "으로" && rieul) return w + withoutBatchim;
  return w + (batchim ? withBatchim : withoutBatchim);
}

const FAST_CHOOSE = 8;
const FAST_MANIPULATE = 15;
const FAST_STORY = 20;

const YES = "맞아";
const NO = "틀려";

// ───────────────────────── 문항 틀 ─────────────────────────

type Template = (r: Rand) => Omit<DiagnosisItem, "slotId">;

const countTemplate =
  (objectiveId: string, things: Thing[], lo: number, hi: number, layout: "row" | "scattered"): Template =>
  (r) => {
    const n = int(r, lo, hi);
    const thing = pick(r, things);
    return {
      objectiveId,
      target: "calc",
      format: "count",
      // 하나씩 세라고 시키지 않는다: 바로 아는지(강한 정답) 보려는 문항이다. 세는 아이는 눌러서 셀 수 있다
      say: `${josa(thing, "이", "가")} 모두 몇 개일까? 눌러서 세어 봐도 좋아.`,
      text: `${josa(thing, "은", "는")} 모두 몇 개?`,
      scene: { kind: "objects", thing, count: n, layout },
      choices: null,
      answer: String(n),
      // 목표마다 오개념 a = 하나 빠뜨림, b = 두 번 셈
      traps: { [String(n - 1)]: `${objectiveId}:a`, [String(n + 1)]: `${objectiveId}:b` },
      fastSeconds: FAST_MANIPULATE,
    };
  };

/** 자룡이 말이 맞는지 고르기. 절반은 맞게, 절반은 틀리게 말한다 */
function mistakeItem(r: Rand, objectiveId: string, scene: Scene | null, intro: string, right: string, wrong: string): Omit<DiagnosisItem, "slotId"> {
  const correct = r() < 0.5;
  const claim = correct ? right : wrong;
  return {
    objectiveId,
    target: "think",
    format: "mistake",
    say: `${intro} ${claim} 자룡이 말이 맞을까?`,
    text: `${claim} 맞을까?`,
    scene,
    choices: [YES, NO],
    answer: correct ? YES : NO,
    traps: {},
    fastSeconds: FAST_STORY,
  };
}

export const TEMPLATES: Record<string, Template> = {
  warmup: countTemplate("0-1-1", ["사과"], 3, 4, "row"),

  // ── 0단계 ──
  "A0.1": countTemplate("0-1-1", ["별"], 4, 5, "scattered"),
  "A0.2": (r) => {
    const few = int(r, 2, 3);
    const many = few + 2;
    const fewSide = pick(r, ["left", "right"] as const);
    const thing = pick(r, ["사과", "구슬"] as const);
    return {
      objectiveId: "0-1-3",
      target: "calc",
      format: "choose",
      say: `${josa(thing, "이", "가")} 더 많은 쪽은 어느 쪽일까?`,
      text: "더 많은 쪽은?",
      scene: { kind: "groups", thing, left: fewSide === "left" ? few : many, right: fewSide === "left" ? many : few, spread: fewSide },
      choices: ["왼쪽", "오른쪽"],
      answer: fewSide === "left" ? "오른쪽" : "왼쪽",
      traps: { [fewSide === "left" ? "왼쪽" : "오른쪽"]: "0-1-3:a" },
      fastSeconds: FAST_CHOOSE,
    };
  },
  "A0.3": (r) => {
    const n = int(r, 3, 4);
    return mistakeItem(r, "0-1-1", { kind: "objects", thing: "사과", count: n, layout: "row" }, `자룡이가 사과를 세었어.`, `"${n}개야!"`, `한 개를 두 번 세서 "${n + 1}개야!"`);
  },

  "B0.1": (r) => {
    const total = int(r, 4, 5);
    const known = int(r, 1, total - 1);
    return {
      objectiveId: "0-1-4",
      target: "calc",
      format: "number",
      say: `${josa(total, "은", "는")} ${josa(known, "과", "와")} 몇으로 가를 수 있을까?`,
      text: `${josa(total, "은", "는")} ${josa(known, "과", "와")} □`,
      scene: { kind: "split", thing: "구슬", total, known },
      choices: null,
      answer: String(total - known),
      traps: {},
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "B0.2": (r) => {
    const options = shuffled(r, [
      { shape: "circle" as const, rotation: 0 },
      { shape: "triangle" as const, rotation: pick(r, [90, 180]) },
      { shape: "square" as const, rotation: 0 },
    ]);
    return {
      objectiveId: "0-1-6",
      target: "calc",
      format: "choose",
      say: "이 중에서 세모는 어느 것일까?",
      text: "세모를 찾아봐",
      scene: { kind: "shapes", options },
      choices: options.map((o) => o.shape),
      answer: "triangle",
      traps: {},
      fastSeconds: FAST_CHOOSE,
    };
  },
  "B0.3": (r) => {
    const n = int(r, 2, 4);
    return {
      objectiveId: "0-1-5",
      target: "think",
      format: "strategy",
      say: `${n}보다 하나 더 큰 수는 ${josa(n + 1, "이야", "야")}. 이걸 어떻게 알 수 있을까?`,
      text: `${n}보다 하나 더 큰 수, 어떻게 알까?`,
      scene: { kind: "objects", thing: "별", count: n, layout: "row" },
      choices: ["처음부터 다시 세어요", `${n} 다음 수를 말해요`],
      answer: `${n} 다음 수를 말해요`,
      traps: { "처음부터 다시 세어요": "0-1-5:a" },
      fastSeconds: FAST_STORY,
    };
  },

  // ── 1단계 ──
  "A1.1": countTemplate("1-1-2", ["사과", "별"], 6, 9, "scattered"),
  "A1.2": (r) => {
    const a = int(r, 2, 9);
    let b = int(r, 2, 9);
    while (b === a) b = int(r, 2, 9);
    return {
      objectiveId: "1-1-6",
      target: "calc",
      format: "choose",
      say: `${josa(a, "과", "와")} ${b} 중에서 더 큰 수는 무엇일까?`,
      text: `${a}, ${b} 중 더 큰 수는?`,
      scene: null,
      choices: [String(a), String(b)],
      answer: String(Math.max(a, b)),
      traps: {},
      fastSeconds: FAST_CHOOSE,
    };
  },
  "A1.3": (r) => {
    const a = int(r, 2, 6);
    const b = int(r, 1, Math.min(3, 9 - a));
    return {
      objectiveId: "1-3-2",
      target: "think",
      format: "story",
      say: `사과 ${a}개가 있었는데, ${b}개를 더 받았어. 사과는 모두 몇 개일까?`,
      text: `사과 ${a}개, ${b}개 더. 모두 몇 개?`,
      scene: { kind: "objects", thing: "사과", count: a, layout: "row" },
      choices: null,
      answer: String(a + b),
      traps: { [String(a - b)]: "1-3-7:a" },
      fastSeconds: FAST_STORY,
    };
  },

  "B1.1": (r) => {
    const total = int(r, 6, 9);
    const known = int(r, 1, total - 1);
    return {
      objectiveId: "1-3-1",
      target: "calc",
      format: "number",
      say: `${josa(total, "은", "는")} ${josa(known, "과", "와")} 몇으로 가를 수 있을까?`,
      text: `${josa(total, "은", "는")} ${josa(known, "과", "와")} □`,
      scene: { kind: "split", thing: "구슬", total, known },
      choices: null,
      answer: String(total - known),
      traps: {},
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "B1.2": (r) => {
    const n = int(r, 3, 9);
    return {
      objectiveId: "1-1-4",
      target: "calc",
      format: "number",
      say: `${n}보다 1 작은 수는 무엇일까?`,
      text: `${n}보다 1 작은 수는?`,
      scene: null,
      choices: null,
      answer: String(n - 1),
      traps: { [String(n + 1)]: "1-1-4:a", [String(n - 2)]: "1-1-4:a" },
      fastSeconds: FAST_CHOOSE,
    };
  },
  "B1.3": (r) => {
    const a = int(r, 3, 6);
    const b = int(r, 2, 3);
    const right = Array.from({ length: b }, (_, i) => a + 1 + i);
    const wrong = Array.from({ length: b }, (_, i) => a + i);
    return mistakeItem(
      r,
      "1-3-3",
      { kind: "number_sentence", text: `${a} + ${b}` },
      `자룡이가 ${a} + ${josa(b, "을", "를")} 이어 세기로 했어.`,
      `"${a} 다음부터 ${right.join(", ")}! 그래서 ${josa(a + b, "이야", "야")}."`,
      `"${wrong.join(", ")}! 그래서 ${josa(a + b - 1, "이야", "야")}."`,
    );
  },

  "C1.1": (r) => {
    const total = int(r, 4, 9);
    const removed = int(r, 1, total - 1);
    const thing = pick(r, ["쿠키", "사과"] as const);
    return {
      objectiveId: "1-3-5",
      target: "calc",
      format: "number",
      say: `${thing} ${total}개 중에서 ${removed}개를 먹었어. 몇 개 남았을까?`,
      text: `${total} − ${removed} = □`,
      scene: { kind: "take_away", thing, total, removed },
      choices: null,
      answer: String(total - removed),
      traps: { [String(total - removed + 1)]: "1-3-5:a", [String(total - removed - 1)]: "1-3-5:a" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "C1.2": (r) => {
    const k = int(r, 2, 4);
    return {
      objectiveId: "1-1-5",
      target: "calc",
      format: "number",
      say: `접시에 쿠키 ${k}개가 있었는데, 모두 먹었어. 접시에 쿠키가 몇 개 남았을까?`,
      text: "남은 쿠키는 몇 개?",
      scene: { kind: "take_away", thing: "쿠키", total: k, removed: k },
      choices: null,
      answer: "0",
      traps: {},
      fastSeconds: FAST_CHOOSE,
    };
  },
  "C1.3": (r) => {
    const total = int(r, 5, 8);
    const part = int(r, 1, 3);
    const askLeft = r() < 0.5;
    return {
      objectiveId: "1-3-7",
      target: "think",
      format: "choose",
      say: askLeft
        ? `구슬이 ${total}개 있었는데, ${part}개를 친구에게 줬어. 몇 개 남았을까? 더하기로 풀까, 빼기로 풀까?`
        : `구슬이 ${total}개 있었는데, ${part}개를 더 받았어. 모두 몇 개일까? 더하기로 풀까, 빼기로 풀까?`,
      text: askLeft ? `${total}개에서 ${part}개를 줬어. 몇 개 남았을까?` : `${total}개에 ${part}개를 더 받았어. 모두 몇 개?`,
      scene: { kind: "objects", thing: "구슬", count: total, layout: "row" },
      choices: ["더하기", "빼기"],
      answer: askLeft ? "빼기" : "더하기",
      traps: (askLeft ? { 더하기: "1-3-7:a" } : {}) as Record<string, string>,
      fastSeconds: FAST_STORY,
    };
  },

  "D1.1": (r) => {
    const filled = int(r, 3, 9);
    return {
      objectiveId: "1-5-1",
      target: "calc",
      format: "number",
      say: `10칸 상자에 구슬이 ${filled}개 있어. 몇 개를 더 놓으면 10개가 될까?`,
      text: `${josa(filled, "과", "와")} □를 모으면 10`,
      scene: { kind: "ten_frame", filled },
      choices: null,
      answer: String(10 - filled),
      traps: {},
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "D1.2": (r) => {
    const tens = int(r, 1, 4);
    const ones = int(r, 1, 9);
    return {
      objectiveId: "1-5-4",
      target: "calc",
      format: "number",
      say: `10개씩 묶음이 ${tens}개, 낱개가 ${ones}개 있어. 모두 몇 개일까?`,
      text: `10개씩 묶음 ${tens}개와 낱개 ${ones}개`,
      scene: { kind: "bundles", tens, ones },
      choices: null,
      answer: String(tens * 10 + ones),
      traps: { [`${tens}0${ones}`]: "1-5-4:a", [String(ones * 10 + tens)]: "1-5-4:b" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "D1.3": (r) => {
    const n = int(r, 31, 49);
    return {
      objectiveId: "1-5-3",
      target: "think",
      format: "strategy",
      say: `구슬 ${n}개를 세려고 해. 어떻게 세면 더 빠르고 틀리지 않을까?`,
      text: `구슬 ${n}개, 어떻게 셀까?`,
      scene: { kind: "objects", thing: "구슬", count: n, layout: "scattered" },
      choices: ["하나씩 끝까지 세요", "10개씩 묶어서 세요"],
      answer: "10개씩 묶어서 세요",
      traps: {},
      fastSeconds: FAST_STORY,
    };
  },

  "E1.1": (r) => {
    const long = int(r, 7, 9);
    const short = long - int(r, 1, 2);
    const longFirst = r() < 0.5;
    // 짧은 연필을 오른쪽으로 밀어 놓아 끝이 더 멀리 나가 보이게 한다 (끝을 맞추지 않으면 틀린다)
    const lengths: [number, number] = longFirst ? [long, short] : [short, long];
    const offsets: [number, number] = longFirst ? [0, 3] : [3, 0];
    return {
      objectiveId: "1-4-1",
      target: "calc",
      format: "choose",
      say: "두 연필 중에서 더 긴 연필은 어느 것일까?",
      text: "더 긴 연필은?",
      scene: { kind: "pencils", lengths, offsets },
      choices: ["위", "아래"],
      answer: longFirst ? "위" : "아래",
      traps: { [longFirst ? "아래" : "위"]: "1-4-1:a" },
      fastSeconds: FAST_CHOOSE,
    };
  },
  "E1.2": (r) => {
    const options = shuffled(r, ["box", "cylinder", "ball"] as const);
    return {
      objectiveId: "1-2-1",
      target: "calc",
      format: "choose",
      say: "어느 쪽으로 밀어도 잘 굴러가는 모양은 어느 것일까?",
      text: "어느 쪽으로나 잘 굴러가는 모양은?",
      scene: { kind: "solids", options },
      choices: [...options],
      answer: "ball",
      traps: {},
      fastSeconds: FAST_CHOOSE,
    };
  },
  "E1.3": (r) => {
    const a = int(r, 5, 9);
    const b = int(r, 1, a - 2);
    return {
      objectiveId: "1-3-4",
      target: "think",
      format: "story",
      say: `자룡이는 별을 ${a}개, 친구는 ${b}개 가지고 있어. 자룡이가 몇 개 더 많을까?`,
      text: `자룡이 ${a}개, 친구 ${b}개. 몇 개 더 많아?`,
      scene: { kind: "groups", thing: "별", left: a, right: b, spread: "left" },
      choices: null,
      answer: String(a - b),
      traps: { [String(a + b)]: "1-3-7:a" },
      fastSeconds: FAST_STORY,
    };
  },

  // ── 2단계 ──
  "A2.1": (r) => {
    const tens = int(r, 5, 9);
    const ones = int(r, 1, 9);
    return {
      objectiveId: "2-1-2",
      target: "calc",
      format: "number",
      say: `10개씩 묶음이 ${tens}개, 낱개가 ${ones}개 있어. 모두 몇 개일까?`,
      text: `10개씩 묶음 ${tens}개와 낱개 ${ones}개`,
      scene: { kind: "bundles", tens, ones },
      choices: null,
      answer: String(tens * 10 + ones),
      traps: { [`${tens}0${ones}`]: "2-1-2:b", [String(ones * 10 + tens)]: "2-1-2:a" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "A2.2": (r) => {
    // 십의 자리는 1 차이, 낱개는 작은 수 쪽이 더 크게 (예: 58과 61)
    const t = int(r, 3, 8);
    const small = t * 10 + int(r, 6, 9);
    const big = (t + 1) * 10 + int(r, 0, 3);
    const choices = shuffled(r, [String(small), String(big)]);
    return {
      objectiveId: "2-1-4",
      target: "calc",
      format: "choose",
      say: `${josa(choices[0], "과", "와")} ${choices[1]} 중에서 더 큰 수는 무엇일까?`,
      text: `${choices[0]}, ${choices[1]} 중 더 큰 수는?`,
      scene: null,
      choices,
      answer: String(big),
      traps: { [String(small)]: "2-1-4:a" },
      fastSeconds: FAST_CHOOSE,
    };
  },
  "A2.3": (r) => {
    const a = int(r, 3, 6);
    const b = int(r, 2, 3);
    const c = int(r, 1, 3);
    return {
      objectiveId: "2-2-1",
      target: "think",
      format: "story",
      say: `쿠키가 ${a}개 있었어. 엄마가 ${b}개를 더 주셨고, 친구에게 ${c}개를 줬어. 쿠키는 몇 개일까?`,
      text: `쿠키 ${a}개, ${b}개 받고, ${c}개 줬어. 몇 개?`,
      scene: null,
      choices: null,
      answer: String(a + b - c),
      traps: { [String(a + b + c)]: "1-3-7:a" },
      fastSeconds: FAST_STORY,
    };
  },

  "B2.1": (r) => {
    const a = int(r, 1, 9);
    const c = int(r, 1, 8);
    const nums = shuffled(r, [a, 10 - a, c]);
    return {
      objectiveId: "2-2-3",
      target: "calc",
      format: "number",
      say: `${nums[0]} 더하기 ${nums[1]} 더하기 ${josa(nums[2], "은", "는")} 얼마일까?`,
      text: `${nums[0]} + ${nums[1]} + ${nums[2]} = □`,
      scene: { kind: "number_sentence", text: `${nums[0]} + ${nums[1]} + ${nums[2]}` },
      choices: null,
      answer: String(10 + c),
      traps: {},
      fastSeconds: FAST_STORY,
    };
  },
  "B2.2": (r) => {
    const a = int(r, 6, 9);
    const b = int(r, 11 - a, 9);
    return {
      objectiveId: "2-4-1",
      target: "calc",
      format: "number",
      say: `${a} 더하기 ${josa(b, "은", "는")} 얼마일까?`,
      text: `${a} + ${b} = □`,
      scene: { kind: "number_sentence", text: `${a} + ${b}` },
      choices: null,
      answer: String(a + b),
      traps: { [String(a + b - 1)]: "1-3-3:b" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "B2.3": (r) => {
    const a = int(r, 7, 9);
    const b = int(r, 11 - a, 7);
    return {
      objectiveId: "2-4-1",
      target: "think",
      format: "strategy",
      say: `${a} 더하기 ${josa(b, "을", "를")} 할 때, 어떤 방법이 가장 쉬울까?`,
      text: `${a} + ${b}, 어떻게 할까?`,
      scene: { kind: "number_sentence", text: `${a} + ${b}` },
      choices: ["처음부터 하나씩 세요", `${a}에서 이어 세요`, `${josa(a, "을", "를")} 10으로 만들어요`],
      answer: `${josa(a, "을", "를")} 10으로 만들어요`,
      traps: { "처음부터 하나씩 세요": "2-4-1:b" },
      fastSeconds: FAST_STORY,
    };
  },

  "C2.1": (r) => {
    const n = int(r, 11, 17);
    const b = int(r, (n % 10) + 1, 9);
    return {
      objectiveId: "2-4-2",
      target: "calc",
      format: "number",
      say: `${n} 빼기 ${josa(b, "은", "는")} 얼마일까?`,
      text: `${n} − ${b} = □`,
      scene: { kind: "number_sentence", text: `${n} − ${b}` },
      choices: null,
      answer: String(n - b),
      traps: { [String(10 + (b - (n % 10)))]: "2-4-2:a" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "C2.2": (r) => {
    const hour = int(r, 1, 12);
    return {
      objectiveId: "2-3-2",
      target: "calc",
      format: "number",
      say: "시계가 몇 시를 가리키고 있을까?",
      text: "몇 시일까?",
      scene: { kind: "clock", hour, minute: 0 },
      choices: null,
      answer: String(hour),
      traps: { "12": "2-3-2:a" },
      fastSeconds: FAST_CHOOSE,
    };
  },
  "C2.3": (r) => {
    const n = int(r, 11, 16);
    const b = int(r, (n % 10) + 1, 9);
    const wrong = 10 + (b - (n % 10));
    return mistakeItem(
      r,
      "2-4-2",
      { kind: "number_sentence", text: `${n} − ${b}` },
      `자룡이가 ${n} − ${josa(b, "을", "를")} 풀었어.`,
      `"${n}에서 ${josa(n % 10, "을", "를")} 빼서 10, 또 ${josa(b - (n % 10), "을", "를")} 빼서 ${josa(n - b, "이야", "야")}."`,
      `"${b} − ${n % 10} = ${josa(b - (n % 10), "이니까", "니까")} ${josa(wrong, "이야", "야")}."`,
    );
  },

  "D2.1": (r) => {
    const tens = int(r, 2, 8);
    const ones = int(r, 1, 5);
    const b = int(r, 1, 9 - ones);
    const a = tens * 10 + ones;
    return {
      objectiveId: "2-6-1",
      target: "calc",
      format: "number",
      say: `${a} 더하기 ${josa(b, "은", "는")} 얼마일까?`,
      text: `${a} + ${b} = □`,
      scene: { kind: "number_sentence", text: `${a} + ${b}` },
      choices: null,
      answer: String(a + b),
      traps: { [String(a + b * 10)]: "2-6-1:a" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "D2.2": (r) => {
    const unit = pick(r, [
      ["circle", "triangle"],
      ["square", "circle", "circle"],
      ["triangle", "square", "circle"],
    ] as ShapeKind[][]);
    const shown = [...unit, ...unit, ...unit.slice(0, unit.length - 1)];
    const answer = unit[unit.length - 1];
    return {
      objectiveId: "2-5-1",
      target: "calc",
      format: "choose",
      say: "규칙에 따라 늘어놓았어. 다음에 올 모양은 무엇일까?",
      text: "다음에 올 모양은?",
      scene: { kind: "pattern", seq: shown },
      choices: ["circle", "triangle", "square"],
      answer,
      traps: { [shown[shown.length - 1]]: "2-5-1:a" },
      fastSeconds: FAST_STORY,
    };
  },
  "D2.3": (r) => {
    const tens = int(r, 1, 3);
    const ones = int(r, 1, 4);
    const a = tens * 10 + ones;
    const b = int(r, 1, 9 - ones);
    const dogs = int(r, 2, 3);
    return {
      objectiveId: "2-6-3",
      target: "think",
      format: "story",
      say: `사과가 ${a}개, 귤이 ${b}개 있어. 강아지 ${dogs}마리가 보고 있어. 과일은 모두 몇 개일까?`,
      text: `사과 ${a}개, 귤 ${b}개, 강아지 ${dogs}마리. 과일은 모두 몇 개?`,
      scene: null,
      choices: null,
      answer: String(a + b),
      traps: { [String(a + b + dogs)]: "2-6-3:a" },
      fastSeconds: FAST_STORY,
    };
  },

  // ── 3단계 (2학년 1학기) ──
  "A3.1": (r) => {
    // 백 a개, 십 b개, 일 c개. 십이나 일의 자리가 0인 수를 자주 낸다 (빈 자리 0 확인)
    const a = int(r, 2, 9);
    const zero = pick(r, ["tens", "ones", "none"] as const);
    const b = zero === "tens" ? 0 : int(r, 1, 9);
    const c = zero === "ones" ? 0 : int(r, 1, 9);
    const n = a * 100 + b * 10 + c;
    const traps: Record<string, string> = {};
    if (b === 0) traps[`${a}${c}`] = "3-1-3:a";
    if (c === 0) traps[`${a}${b}`] = "3-1-3:a";
    return {
      objectiveId: "3-1-3",
      target: "calc",
      format: "number",
      say: `100이 ${a}개, 10이 ${b}개, 1이 ${c}개인 수는 얼마일까?`,
      text: `100이 ${a}개, 10이 ${b}개, 1이 ${c}개인 수는?`,
      scene: null,
      choices: null,
      answer: String(n),
      traps,
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "A3.2": (r) => {
    const o1 = int(r, 4, 9);
    const o2 = int(r, 10 - o1, 9);
    const t1 = int(r, 1, 5);
    const t2 = int(r, 1, 8 - t1);
    const a = t1 * 10 + o1;
    const b = t2 * 10 + o2;
    return {
      objectiveId: "3-3-1",
      target: "calc",
      format: "number",
      say: `${a} 더하기 ${josa(b, "은", "는")} 얼마일까?`,
      text: `${a} + ${b} = □`,
      scene: { kind: "number_sentence", text: `${a} + ${b}` },
      choices: null,
      answer: String(a + b),
      traps: { [String(a + b - 10)]: "3-3-1:a", [`${t1 + t2}${o1 + o2}`]: "3-3-1:b" },
      fastSeconds: FAST_STORY,
    };
  },
  "A3.3": (r) => {
    const o1 = int(r, 5, 9);
    const o2 = int(r, 10 - o1, 9);
    const t1 = int(r, 1, 4);
    const t2 = int(r, 1, 4);
    const a = t1 * 10 + o1;
    const b = t2 * 10 + o2;
    return mistakeItem(
      r,
      "3-3-1",
      { kind: "number_sentence", text: `${a} + ${b}` },
      `자룡이가 ${a} + ${josa(b, "을", "를")} 풀었어.`,
      `"낱개끼리 ${o1 + o2}, 10을 묶음으로 올려서 ${josa(a + b, "이야", "야")}."`,
      `"낱개끼리 ${o1 + o2}, 묶음끼리 ${t1 + t2}… 그래서 ${josa(a + b - 10, "이야", "야")}."`,
    );
  },

  "B3.1": (r) => {
    const t1 = int(r, 3, 9);
    const t2 = int(r, 1, t1 - 1);
    const o1 = int(r, 0, 7);
    const o2 = int(r, o1 + 1, 9);
    const a = t1 * 10 + o1;
    const b = t2 * 10 + o2;
    return {
      objectiveId: "3-3-3",
      target: "calc",
      format: "number",
      say: `${a} 빼기 ${josa(b, "은", "는")} 얼마일까?`,
      text: `${a} − ${b} = □`,
      scene: { kind: "number_sentence", text: `${a} − ${b}` },
      choices: null,
      answer: String(a - b),
      traps: { [String((t1 - t2) * 10 + (o2 - o1))]: "3-3-3:a", [String((t1 - t2) * 10 + (10 + o1 - o2))]: "3-3-3:b" },
      fastSeconds: FAST_STORY,
    };
  },
  "B3.2": (r) => {
    // 백의 자리는 1 차이, 낮은 자리는 작은 수 쪽이 더 크게 (예: 298과 301)
    const h = int(r, 1, 8);
    const small = h * 100 + int(r, 60, 99);
    const big = (h + 1) * 100 + int(r, 0, 30);
    const choices = shuffled(r, [String(small), String(big)]);
    return {
      objectiveId: "3-1-6",
      target: "calc",
      format: "choose",
      say: `${josa(choices[0], "과", "와")} ${choices[1]} 중에서 더 큰 수는 무엇일까?`,
      text: `${choices[0]}, ${choices[1]} 중 더 큰 수는?`,
      scene: null,
      choices,
      answer: String(big),
      traps: { [String(small)]: "3-1-6:a" },
      fastSeconds: FAST_CHOOSE,
    };
  },
  "B3.3": (r) => {
    const t = int(r, 1, 4);
    const a = t * 10 + 9;
    const b = int(r, 1, 3) * 10 + int(r, 2, 8);
    const easy = `${josa(a, "을", "를")} ${t + 1}0으로 만들어 더하고 1을 빼요`;
    return {
      objectiveId: "3-3-4",
      target: "think",
      format: "strategy",
      say: `${a} 더하기 ${josa(b, "을", "를")} 할 때, 어떤 방법이 가장 편할까?`,
      text: `${a} + ${b}, 어떻게 할까?`,
      scene: { kind: "number_sentence", text: `${a} + ${b}` },
      choices: ["처음부터 하나씩 세요", `${a}에서 ${josa(b, "을", "를")} 하나씩 이어 세요`, easy],
      answer: easy,
      traps: { "처음부터 하나씩 세요": "3-3-4:a" },
      fastSeconds: FAST_STORY,
    };
  },

  "C3.1": (r) => {
    const n = int(r, 2, 5);
    const k = pick(r, [3, 4, 5].filter((x) => x !== n));
    const sum = Array.from({ length: k }, () => n).join(" + ");
    const right = `${n} × ${k}`;
    // 함정: 더하기로 씀, 묶음 수를 하나 잘못 셈
    const choices = shuffled(r, [right, `${n} + ${k}`, `${n} × ${k + 1}`]);
    return {
      objectiveId: "3-6-3",
      target: "calc",
      format: "choose",
      say: `${josa(sum, "을", "를")} 곱셈식으로 나타내면 어느 것일까?`,
      text: `${josa(sum, "을", "를")} 곱셈식으로?`,
      scene: { kind: "number_sentence", text: sum },
      choices,
      answer: right,
      traps: { [`${n} + ${k}`]: "3-6-3:a" },
      fastSeconds: FAST_STORY,
    };
  },
  "C3.2": (r) => {
    // 10씩 뛰어 세기에서 몇백을 넘는 칸 (예: 170, 180, 190, □)
    const h = int(r, 1, 8);
    const start = h * 100 + 70;
    const seq = [start, start + 10, start + 20];
    return {
      objectiveId: "3-1-5",
      target: "calc",
      format: "number",
      say: `10씩 뛰어 세고 있어. ${seq.join(", ")}, 그다음 수는 무엇일까?`,
      text: `${seq.join(", ")}, □ (10씩)`,
      scene: { kind: "number_sentence", text: `${seq.join(", ")}, □` },
      choices: null,
      answer: String((h + 1) * 100),
      traps: { [`${h}100`]: "3-1-5:a" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "C3.3": (r) => {
    const a = int(r, 12, 28);
    const add = int(r, 5, 9) + int(r, 0, 1) * 10;
    const b = a + add;
    return {
      objectiveId: "3-3-6",
      target: "think",
      format: "story",
      say: `구슬이 ${a}개 있었는데, 친구에게 몇 개를 더 받아서 ${b}개가 됐어. 몇 개를 받았을까?`,
      text: `구슬 ${a}개 → 몇 개 받아서 → ${b}개. 몇 개 받았을까?`,
      scene: null,
      choices: null,
      answer: String(add),
      traps: { [String(a + b)]: "3-3-6:a" },
      fastSeconds: FAST_STORY,
    };
  },

  // ── 4단계 (2학년 2학기) ──
  "A4.1": (r) => {
    const a = pick(r, [3, 4, 6, 7, 8, 9]);
    const b = int(r, 3, 9);
    const objectiveId = a === 3 || a === 6 ? "4-2-2" : a === 4 || a === 8 ? "4-2-3" : "4-2-4";
    return {
      objectiveId,
      target: "calc",
      format: "number",
      say: `${a} 곱하기 ${josa(b, "은", "는")} 얼마일까?`,
      text: `${a} × ${b} = □`,
      scene: { kind: "number_sentence", text: `${a} × ${b}` },
      choices: null,
      answer: String(a * b),
      traps: { [String(a * b + a)]: "4-2-1:a", [String(a * b - a)]: "4-2-1:a", [String(a + b)]: "3-6-3:a" },
      fastSeconds: FAST_CHOOSE,
    };
  },
  "A4.2": (r) => {
    const a = int(r, 1, 9);
    const b = int(r, 1, 9);
    const c = int(r, 1, 9);
    return {
      objectiveId: "4-1-2",
      target: "calc",
      format: "number",
      say: `1000이 ${a}개, 100이 0개, 10이 ${b}개, 1이 ${c}개인 수는 얼마일까?`,
      text: `1000이 ${a}개, 100이 0개, 10이 ${b}개, 1이 ${c}개인 수는?`,
      scene: null,
      choices: null,
      answer: String(a * 1000 + b * 10 + c),
      traps: { [`${a}${b}${c}`]: "4-1-2:a" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "A4.3": (r) => {
    const per = int(r, 3, 8);
    const bags = int(r, 3, 6);
    const thing = pick(r, ["사탕", "구슬", "쿠키"] as const);
    return {
      objectiveId: "4-2-7",
      target: "think",
      format: "story",
      say: `한 봉지에 ${josa(thing, "이", "가")} ${per}개씩 들어 있어. ${bags}봉지에는 ${josa(thing, "이", "가")} 모두 몇 개 있을까?`,
      text: `${per}개씩 ${bags}봉지. 모두 몇 개?`,
      scene: null,
      choices: null,
      answer: String(per * bags),
      traps: { [String(per + bags)]: "4-2-7:a" },
      fastSeconds: FAST_STORY,
    };
  },

  "B4.1": (r) => {
    const hour = int(r, 1, 11);
    const mark = int(r, 1, 11);
    const minute = mark * 5;
    const right = `${hour}시 ${minute}분`;
    const wrongMark = `${hour}시 ${mark}분`;
    const choices = shuffled(r, [right, wrongMark, `${hour + 1}시 ${minute}분`]);
    return {
      objectiveId: "4-4-1",
      target: "calc",
      format: "choose",
      say: "시계가 몇 시 몇 분을 가리키고 있을까?",
      text: "몇 시 몇 분일까?",
      scene: { kind: "clock", hour, minute },
      choices,
      answer: right,
      traps: { [wrongMark]: "4-4-1:a" },
      fastSeconds: FAST_STORY,
    };
  },
  "B4.2": (r) => {
    const m = int(r, 1, 3);
    const cm = int(r, 1, 9) * 10;
    return {
      objectiveId: "4-3-1",
      target: "calc",
      format: "number",
      say: `${m} m ${cm} cm는 몇 cm일까?`,
      text: `${m} m ${cm} cm = □ cm`,
      scene: { kind: "number_sentence", text: `${m} m ${cm} cm = □ cm` },
      choices: null,
      answer: String(m * 100 + cm),
      traps: { [`${m}0${cm}`]: "4-3-1:a", [`${m}${cm / 10}`]: "4-3-1:a" },
      fastSeconds: FAST_MANIPULATE,
    };
  },
  "B4.3": (r) => {
    const hour = int(r, 1, 11);
    const mark = int(r, 2, 10);
    return mistakeItem(
      r,
      "4-4-1",
      { kind: "clock", hour, minute: mark * 5 },
      `자룡이가 시계를 읽었어. 긴바늘이 ${josa(mark, "을", "를")} 가리키고 있어.`,
      `"긴바늘이 ${josa(mark, "이니까", "니까")} ${mark * 5}분, 그래서 ${hour}시 ${mark * 5}분이야."`,
      `"긴바늘이 ${josa(mark, "이니까", "니까")} ${mark}분, 그래서 ${hour}시 ${mark}분이야."`,
    );
  },
};

// ───────────────────────── 묶음 은행 ─────────────────────────

export type ModuleId = "A0" | "B0" | "A1" | "B1" | "C1" | "D1" | "E1" | "A2" | "B2" | "C2" | "D2" | "A3" | "B3" | "C3" | "A4" | "B4";

export type DiagnosisModule = { id: ModuleId; stage: StageId };

/** 단계마다 쓰는 순서대로 */
export const MODULES: DiagnosisModule[] = [
  { id: "A0", stage: 0 },
  { id: "B0", stage: 0 },
  { id: "A1", stage: 1 },
  { id: "B1", stage: 1 },
  { id: "C1", stage: 1 },
  { id: "D1", stage: 1 },
  { id: "E1", stage: 1 },
  { id: "A2", stage: 2 },
  { id: "B2", stage: 2 },
  { id: "C2", stage: 2 },
  { id: "D2", stage: 2 },
  { id: "A3", stage: 3 },
  { id: "B3", stage: 3 },
  { id: "C3", stage: 3 },
  { id: "A4", stage: 4 },
  { id: "B4", stage: 4 },
];

export const FIRST_MODULE: ModuleId = "A1";
export const MODULES_PER_DIAGNOSIS = 3;
const LOWEST: StageId = 0;
const HIGHEST: StageId = 4;

export function moduleById(id: ModuleId): DiagnosisModule {
  const m = MODULES.find((x) => x.id === id);
  if (!m) throw new Error(`알 수 없는 묶음: ${id}`);
  return m;
}

const FIRST_STAGE: StageId = moduleById(FIRST_MODULE).stage;

export function makeItem(slotId: string, seed: number): DiagnosisItem {
  const t = TEMPLATES[slotId];
  if (!t) throw new Error(`알 수 없는 문항 칸: ${slotId}`);
  return { slotId, ...t(seededRand(seed)) };
}

export function makeModuleItems(id: ModuleId, seed: number): DiagnosisItem[] {
  return [1, 2, 3].map((k) => makeItem(`${id}.${k}`, seed * 31 + k));
}

// ───────────────────────── 채점 ─────────────────────────

export type Response = {
  /** 아이가 고르거나 입력한 답. 답하지 않았으면 null ("모르겠어" 포함) */
  given: string | null;
  /** 자룡이 말이 끝난 뒤부터 답할 때까지 걸린 초 */
  seconds: number;
  /** 세기 문항에서 하나씩 눌러 셌는지 (바로 알았으면 false) */
  countedOneByOne?: boolean;
  /** "싫어"·"그만" 버튼 */
  refused?: boolean;
};

export type Verdict = "strong" | "weak" | "wrong";

export type Judged = {
  slotId: string;
  objectiveId: string;
  target: "calc" | "think";
  stage: StageId;
  verdict: Verdict;
  /** 알려진 실수 답이면 오개념 번호 */
  misconceptionId: string | null;
  seconds: number;
  refused: boolean;
};

const normalize = (s: string) => s.trim().replace(/\s+/g, "");

export function judge(item: DiagnosisItem, res: Response): Judged {
  const given = res.given === null ? null : normalize(res.given);
  const correct = given !== null && given === normalize(item.answer);
  let verdict: Verdict = "wrong";
  if (correct) {
    // 생각 문항은 빠르기를 따지지 않는다
    const fast = item.target === "think" || (res.seconds <= item.fastSeconds && !res.countedOneByOne);
    verdict = fast ? "strong" : "weak";
  }
  return {
    slotId: item.slotId,
    objectiveId: item.objectiveId,
    target: item.target,
    stage: objectiveById(item.objectiveId).stage,
    verdict,
    // 함정 답도 띄어쓰기를 빼고 비교한다 ("6시 6분", "처음부터 하나씩 세요")
    misconceptionId: !correct && given !== null ? (Object.entries(item.traps).find(([k]) => normalize(k) === given)?.[1] ?? null) : null,
    seconds: res.seconds,
    refused: res.refused ?? false,
  };
}

// ───────────────────────── 길 바꾸기 ─────────────────────────

export type ModuleResult = { moduleId: ModuleId; items: Judged[] };

export type Move = "up" | "same" | "down";

export function moduleMove(result: ModuleResult): Move {
  const correct = result.items.filter((j) => j.verdict !== "wrong").length;
  const strong = result.items.filter((j) => j.verdict === "strong").length;
  if (correct === 3 && strong >= 2) return "up";
  if (correct >= 2) return "same";
  return "down";
}

/** 그 단계의 첫 묶음 (사후 진단은 처음 진단의 경계 단계에서 시작한다) */
export function firstModuleOf(stage: number): ModuleId {
  return (MODULES.find((m) => m.stage === stage) ?? moduleById(FIRST_MODULE)).id;
}

/** 다음 묶음. 묶음 3개를 다 썼으면 null (마무리 문항으로). first: 첫 묶음 (사후 진단은 다를 수 있다) */
export function nextModule(done: ModuleResult[], first: ModuleId = FIRST_MODULE): ModuleId | null {
  if (done.length === 0) return first;
  if (done.length >= MODULES_PER_DIAGNOSIS) return null;
  const last = done[done.length - 1];
  const stage = moduleById(last.moduleId).stage;
  const move = moduleMove(last);
  const target = (move === "up" ? Math.min(stage + 1, HIGHEST) : move === "down" ? Math.max(stage - 1, LOWEST) : stage) as StageId;
  const used = new Set(done.map((d) => d.moduleId));
  const unusedIn = (s: number) => MODULES.find((m) => m.stage === s && !used.has(m.id))?.id ?? null;
  // 목표 단계에 남은 묶음이 없으면: 같은 단계 → 한 단계 아래 → 한 단계 위 순으로 찾는다
  return unusedIn(target) ?? unusedIn(stage) ?? unusedIn(stage - 1) ?? unusedIn(stage + 1);
}

export type StopReason = "wrong_streak" | "refused" | "hesitation";

/** 지친 신호: 연속 3문항 오답·무응답, "싫어/그만" 2번, 30초 넘게 머뭇거림 2번 */
export function stopReason(judged: Judged[]): StopReason | null {
  if (judged.filter((j) => j.refused).length >= 2) return "refused";
  const tail = judged.slice(-3);
  if (tail.length === 3 && tail.every((j) => j.verdict === "wrong")) return "wrong_streak";
  if (judged.filter((j) => j.seconds > 30).length >= 2) return "hesitation";
  return null;
}

export function shouldStopEarly(judged: Judged[]): boolean {
  return stopReason(judged) !== null;
}

/**
 * 마무리 문항: 정답 2개 이상을 받은 묶음 중 가장 높은 단계에서, 맞힌 계산 문항을 숫자만 바꿔 다시 낸다.
 * 없으면 준비 운동(사과 3~4개 세기)과 같은 쉬운 세기.
 */
export function finishSlot(done: ModuleResult[]): string {
  const good = done
    .filter((d) => d.items.filter((j) => j.verdict !== "wrong").length >= 2)
    .sort((a, b) => moduleById(b.moduleId).stage - moduleById(a.moduleId).stage);
  for (const d of good) {
    const hit = d.items.find((j) => j.verdict !== "wrong" && j.target === "calc");
    if (hit) return hit.slotId;
  }
  return "warmup";
}

export function makeFinishItem(done: ModuleResult[], seed: number): DiagnosisItem {
  const item = makeItem(finishSlot(done), seed);
  return { ...item, slotId: "finish" };
}

// ───────────────────────── 결과: 목표 상태와 출발점 ─────────────────────────

export type Level = "not_yet" | "practicing" | "can";
export type Evidence = "confirmed" | "inferred" | "unknown";
export type Status = { level: Level; evidence: Evidence };
export type ObjectiveStatus = { calc: Status; think: Status; misconceptions: string[] };

const UNKNOWN: Status = { level: "not_yet", evidence: "unknown" };

/**
 * 진단 결과로 모든 학습목표의 상태를 만든다 (준비 운동·마무리 문항은 넣지 않는다).
 * - 계산 문항: 강한 정답 → 할 수 있어요, 약한 정답 → 연습 중, 오답 → 아직 (확인됨)
 * - 생각 문항: 정답 → 할 수 있어요, 오답 → 연습 중 (한 문항으로 '아직'까지 내리지 않음)
 * - 맞힌 계산 문항의 선수 목표 중 확인되지 않은 것: 계산만 '추정됨-할 수 있어요'. 생각 목표는 추정하지 않는다.
 */
export function computeStatuses(done: ModuleResult[]): Map<string, ObjectiveStatus> {
  const out = new Map<string, ObjectiveStatus>(OBJECTIVES.map((ob) => [ob.id, { calc: UNKNOWN, think: UNKNOWN, misconceptions: [] }]));
  const judged = done.flatMap((d) => d.items);

  for (const j of judged) {
    const st = out.get(j.objectiveId)!;
    if (j.target === "calc") {
      st.calc = { level: j.verdict === "strong" ? "can" : j.verdict === "weak" ? "practicing" : "not_yet", evidence: "confirmed" };
    } else {
      st.think = { level: j.verdict === "wrong" ? "practicing" : "can", evidence: "confirmed" };
    }
    if (j.misconceptionId && !st.misconceptions.includes(j.misconceptionId)) st.misconceptions.push(j.misconceptionId);
  }

  for (const j of judged) {
    if (j.target !== "calc" || j.verdict === "wrong") continue;
    for (const p of allPrerequisites(j.objectiveId)) {
      const st = out.get(p)!;
      if (st.calc.evidence !== "confirmed") st.calc = { level: "can", evidence: "inferred" };
    }
  }
  return out;
}

export type StartPoint = {
  /** 아는 것과 모르는 것의 경계 단계 */
  boundaryStage: StageId;
  /** 첫 수업 목표. 경계를 못 찾았으면(가장 높은 단계까지 모두 통과) null */
  startObjective: string | null;
  /** 첫 수업들의 빠른 확인(1~2문제)에서 검증할 목표 (출발 목표보다 앞선 것 중 추정·미확인) */
  toVerify: string[];
  /** 가장 높은 단계(4단계)까지 모두 통과해 다른 날 두 번째 놀이가 필요한지 */
  needsSecondSession: boolean;
};

export function computeStartPoint(done: ModuleResult[], statuses: Map<string, ObjectiveStatus>): StartPoint {
  if (done.length === 0) {
    // 묶음을 하나도 못 끝냄 (바로 그만둠): 가장 쉬운 0단계 처음부터, 성공 경험부터 쌓는다
    return { boundaryStage: LOWEST, startObjective: OBJECTIVES[0].id, toVerify: [], needsSecondSession: false };
  }
  const visited = done.map((d) => ({ stage: moduleById(d.moduleId).stage, correct: d.items.filter((j) => j.verdict !== "wrong").length }));
  const imperfect = visited.filter((v) => v.correct < 3).map((v) => v.stage);
  const maxVisited = Math.max(...visited.map((v) => v.stage), FIRST_STAGE) as StageId;

  let boundaryStage: StageId;
  let needsSecondSession = false;
  if (imperfect.length > 0) {
    boundaryStage = Math.min(...imperfect) as StageId;
  } else if (maxVisited < HIGHEST) {
    boundaryStage = (maxVisited + 1) as StageId;
  } else {
    boundaryStage = HIGHEST;
    needsSecondSession = true;
  }

  const startObjective = needsSecondSession
    ? null
    : (OBJECTIVES.find((ob) => ob.stage === boundaryStage && statuses.get(ob.id)!.calc.level !== "can")?.id ?? null);

  const limit = startObjective ? orderOf(startObjective) : OBJECTIVES.length;
  const toVerify = OBJECTIVES.filter((ob, i) => {
    if (i >= limit) return false;
    const st = statuses.get(ob.id)!;
    return st.calc.evidence !== "confirmed" || st.think.evidence !== "confirmed";
  }).map((ob) => ob.id);

  return { boundaryStage, startObjective, toVerify, needsSecondSession };
}
