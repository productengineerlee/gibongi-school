/**
 * AI 튜터 수업 대본: 한 차시(학습목표 1개, 약 15분)의 틀, 코드 검사 규칙, 차시 목록.
 * 설계 원본: plan/ai-tutor-concept.md 05장(수업 흐름)·03장(원칙)·09장(감정 규칙)·10장(안전).
 *
 * - 대본은 큰 모델이 미리 만들고(lib/tutor/script-ai.ts), 관리자(부모)가 검토·승인한 것만 수업에 쓴다.
 * - 대본 속 '해 보기'의 답은 가르치는 단계의 것이라 들어가도 된다. 퀴즈 문제와 채점은 서버 코드가 따로 만든다.
 * - 이 파일은 화면과 서버가 함께 쓴다 (비밀 없음).
 */

import * as z from "zod";
import { maxNumberForObjective, objectiveById, OBJECTIVES, UNITS, type Objective } from "./curriculum";
import type { Scene as DiagnosisScene, OutlineKind, SolidKind, Thing } from "./diagnosis";

// ───────────────────────── 차시 목록 ─────────────────────────

/** 대본을 만드는 차시: 학습목표 1개 = 1차시. 10-1(2026-12-14)부터 100개 목표 모두 */
export function scriptObjectives(): Objective[] {
  return OBJECTIVES;
}

/** 단원 일괄 만들기에서 동시에 만드는 최대 차시 수 (하나에 1~2분, 약 $0.22) */
export const SCRIPT_BATCH_MAX = 3;

export function isScriptObjective(id: string): boolean {
  return OBJECTIVES.some((o) => o.id === id);
}

export function unitTitle(o: Objective): string {
  return UNITS.find((u) => u.stage === o.stage && u.no === o.unit)?.title ?? "";
}

/**
 * 그 단원에서 아이에게 쓰는 수의 한계 (넘으면 검사에서 경고). 문제 은행과 같되,
 * 0·1학년 앞 단원은 '하나 더'·10칸 상자를 쓰도록 한 칸 넉넉히 둔다.
 */
export function maxNumberFor(o: Objective): number {
  if (o.stage === 0) return 6;
  if (o.stage === 1 && o.unit !== 5) return 10;
  return maxNumberForObjective(o.id);
}

// ───────────────────────── 그림 ─────────────────────────

const THINGS = ["사과", "별", "쿠키", "구슬", "귤"] as const;
const SHAPES = ["circle", "triangle", "square"] as const;
const SOLIDS = ["box", "cylinder", "ball"] as const;
const COLORS = ["빨강", "파랑", "노랑"] as const;
const OUTLINES = [
  "triangle",
  "right_triangle",
  "thin_triangle",
  "square",
  "rectangle",
  "quad",
  "parallelogram",
  "circle",
  "ellipse",
  "open_triangle",
  "curved_triangle",
  "open_square",
  "pentagon",
] as const satisfies readonly OutlineKind[];
const LAYOUTS = ["row", "scattered", "left", "right"] as const;

export const SCENE_KINDS = [
  "none",
  "objects",
  "groups",
  "split",
  "take_away",
  "ten_frame",
  "bundles",
  "blocks",
  "shapes",
  "figure",
  "solids",
  "pattern",
  "line",
  "pencils",
  "seesaw",
  "areas",
  "cups",
  "ruler",
  "cubes",
  "outline",
  "tokens",
  "equal_groups",
  "clock",
  "calendar",
  "table",
  "graph",
  "number_sentence",
] as const;
export type SceneKind = (typeof SCENE_KINDS)[number];

/** 그림 칸: 종류마다 몇 개만 쓴다. 쓰지 않는 칸은 0·빈 값 */
type Field = "thing" | "a" | "b" | "c" | "d" | "layout" | "on" | "shapes" | "outlines" | "tokens" | "words" | "nums" | "nums2" | "text";
const FIELD_ORDER: Field[] = ["thing", "a", "b", "c", "d", "layout", "on", "shapes", "outlines", "tokens", "words", "nums", "nums2", "text"];

/**
 * 그림 종류마다 쓰는 칸과 그 뜻. 모델에게 주는 설명이기도 하다 (단원에서 쓰는 종류만 보낸다).
 * 진단 그림(diagnosis.ts Scene)으로 바꾸는 규칙은 sceneData()에 있다.
 */
const SCENE_DOC: Record<SceneKind, { about: string; fields: Partial<Record<Field, string>> }> = {
  none: { about: "그림 없음", fields: {} },
  objects: { about: "물건 a개. 아이가 하나씩 눌러 셀 수 있다 (tap_count는 이 그림에서만)", fields: { thing: "물건", a: "개수", layout: "row(줄) 또는 scattered(흩어짐)" } },
  groups: { about: "두 묶음 비교", fields: { thing: "물건", a: "왼쪽 개수", b: "오른쪽 개수", layout: "넓게 퍼진 쪽 left 또는 right (넓으면 많아 보이는 착각)" } },
  split: { about: "가르기: 전체 a개 중 b개는 보이고 나머지는 가려짐", fields: { thing: "물건", a: "전체", b: "보이는 수" } },
  take_away: { about: "a개 중 b개를 덜어냄 (흐리게)", fields: { thing: "물건", a: "처음 수", b: "덜어내는 수" } },
  ten_frame: { about: "10칸 상자", fields: { a: "채운 칸 (0~10)" } },
  bundles: { about: "10개씩 묶음과 낱개", fields: { a: "10개 묶음 수", b: "낱개 수 (0~9)" } },
  blocks: { about: "수 모형: 백 모형(판)·십 모형(막대)·일 모형(낱개)", fields: { a: "백 모형 수", b: "십 모형 수", c: "일 모형 수 (각각 0~9)" } },
  shapes: { about: "모양 보기 2~4개. 보기 버튼 자체가 그림이라 choose와 쓰고, choices는 shape 이름(circle·triangle·square)과 똑같이", fields: { shapes: "보기 모양과 돌린 각도" } },
  figure: { about: "모양 하나를 크게 보여 줌", fields: { shapes: "모양 1개와 돌린 각도" } },
  solids: { about: "입체 보기 2~3개. 보기 버튼 자체가 그림이라 choose와 쓰고, choices는 box(상자)·cylinder(둥근기둥)·ball(공) 중에서", fields: { words: "입체 이름 box·cylinder·ball" } },
  pattern: { about: "모양이 되풀이되는 줄과 그 끝의 '?' 칸", fields: { shapes: "줄에 놓인 모양들 (각도는 0)" } },
  line: { about: "한 줄로 선 물건. 왼쪽이 '앞'", fields: { words: "줄 선 물건들 (사과·별·쿠키·구슬·귤, 2~9개)", a: "동그라미로 표시할 물건의 자리 (1부터, 0이면 표시 없음)" } },
  pencils: { about: "연필 두 자루 길이 비교", fields: { a: "위 연필 길이 (2~10)", b: "아래 연필 길이 (2~10)", c: "위 연필이 시작하는 곳 (0~3)", d: "아래 연필이 시작하는 곳 (0~3)" } },
  seesaw: { about: "시소: 양쪽 물건과 내려간 쪽", fields: { words: "[왼쪽, 오른쪽] 물건 그림 글자 (예: 🪨, 🎈)", layout: "내려간 쪽 left 또는 right" } },
  areas: { about: "두 판(가·나)의 넓이 비교", fields: { a: "가의 가로 칸 수", b: "가의 세로 칸 수", c: "나의 가로 칸 수", d: "나의 세로 칸 수", on: "칸 선을 그리면 true" } },
  cups: { about: "두 그릇(가·나)에 담긴 물", fields: { a: "가의 너비 (1~3)", b: "가의 물 높이 (1~5)", c: "나의 너비 (1~3)", d: "나의 물 높이 (1~5)" } },
  ruler: { about: "자 위에 놓인 띠 하나 (cm)", fields: { a: "띠가 시작하는 눈금", b: "띠가 끝나는 눈금", c: "자의 끝 눈금 (예: 10, 15)" } },
  cubes: {
    about: "쌓기나무: 앞줄·뒷줄의 칸별 높이 (왼쪽부터)",
    fields: { nums: "앞줄 칸별 높이", nums2: "뒷줄 칸별 높이 (없으면 빈 배열)", a: "빨간 쌓기나무의 칸 (1부터, 0이면 없음)", b: "빨간 쌓기나무의 층 (1부터)", layout: "빨간 쌓기나무의 줄: left=앞줄, right=뒷줄" },
  },
  outline: { about: "도형 윤곽 1~3개 ('도형이 아닌 것'도 그릴 수 있다: open_triangle 열린 세모, curved_triangle 굽은 세모, ellipse 타원 등)", fields: { outlines: "도형 윤곽과 돌린 각도" } },
  tokens: { about: "분류할 조각들 (모양·색·크기)", fields: { tokens: "조각 2~12개" } },
  equal_groups: { about: "똑같은 묶음: a묶음에 b개씩", fields: { thing: "물건", a: "묶음 수", b: "한 묶음의 개수" } },
  clock: { about: "바늘 시계", fields: { a: "시 (1~12)", b: "분 (0~59)" } },
  calendar: { about: "달력 한 달", fields: { a: "월 (1~12)", b: "1일의 요일 (0 일요일 ~ 6 토요일)", c: "그달의 날수 (28~31)", nums: "동그라미 친 날들" } },
  table: { about: "표. 첫 줄은 제목 칸. 모르는 칸은 '?'", fields: { words: "줄마다 칸을 '|'로 나눈 글 (예: '과일|사과|귤')", on: "각 줄의 첫 칸도 제목 칸이면 true (덧셈표·곱셈표)" } },
  graph: { about: "○ 그래프: 항목마다 아래부터 ○를 쌓음", fields: { words: "항목 이름들", nums: "항목별 수 (항목과 같은 개수)", a: "세로 칸 수 (가장 큰 수 이상)" } },
  number_sentence: { about: "식 한 줄", fields: { text: "식 (예: '3 + 1 = 4', '36 + 7 = ?')" } },
};

/**
 * 단원마다 대본에서 쓸 그림. 문제 은행이 쓰는 그림에 가르칠 때 쓸 조작 그림을 더했다.
 * 모델에게는 이 종류만 보낸다 (구조화 출력 형식이 커지면 거절되므로).
 */
const UNIT_SCENES: Record<string, SceneKind[]> = {
  "0-1": ["objects", "groups", "split", "shapes", "figure"],
  "1-1": ["objects", "groups", "take_away", "ten_frame", "line", "number_sentence"],
  "1-2": ["solids", "objects"],
  "1-3": ["objects", "groups", "split", "take_away", "ten_frame", "number_sentence"],
  "1-4": ["pencils", "seesaw", "areas", "cups", "groups"],
  "1-5": ["objects", "ten_frame", "bundles", "number_sentence"],
  "2-1": ["objects", "bundles", "number_sentence"],
  "2-2": ["objects", "ten_frame", "number_sentence"],
  "2-3": ["shapes", "figure", "clock"],
  "2-4": ["ten_frame", "bundles", "take_away", "number_sentence"],
  "2-5": ["pattern", "objects", "number_sentence"],
  "2-6": ["bundles", "ten_frame", "number_sentence"],
  "3-1": ["blocks", "number_sentence"],
  "3-2": ["outline", "figure", "cubes"],
  "3-3": ["bundles", "blocks", "number_sentence"],
  "3-4": ["ruler", "pencils", "number_sentence"],
  "3-5": ["tokens", "table"],
  "3-6": ["equal_groups", "objects", "number_sentence"],
  "4-1": ["blocks", "number_sentence"],
  "4-2": ["equal_groups", "table", "number_sentence"],
  "4-3": ["ruler", "number_sentence"],
  "4-4": ["clock", "calendar", "number_sentence"],
  "4-5": ["table", "graph", "tokens"],
  "4-6": ["pattern", "table", "calendar", "number_sentence"],
};

/** 이 차시 대본에서 쓸 수 있는 그림 종류 ('none' 포함) */
export function sceneKindsFor(o: Objective): SceneKind[] {
  return ["none", ...(UNIT_SCENES[`${o.stage}-${o.unit}`] ?? ["objects", "number_sentence"])];
}

/** 모델에게 보내는 그림 설명 (그 단원의 종류만) */
export function sceneGuide(kinds: SceneKind[]): string {
  return kinds
    .map((k) => {
      const f = Object.entries(SCENE_DOC[k].fields).map(([name, d]) => `${name}=${d}`);
      return `- ${k}: ${SCENE_DOC[k].about}${f.length ? ` (${f.join(", ")})` : ""}`;
    })
    .join("\n");
}

/** 수 범위는 스키마로 막지 않고(어기면 대본 전체를 버리게 됨) 코드 검사에서 표시한다 */
const n = () => z.number().int().min(0);
/** 그림 수 칸: 자의 띠는 소수 한 자리(0.5)도 쓸 수 있어 정수로 막지 않는다 */
const num = () => z.number().min(0);

const FIELD_SCHEMA: Record<Field, () => z.ZodType> = {
  thing: () => z.enum(THINGS),
  a: num,
  b: num,
  c: num,
  d: num,
  layout: () => z.enum(LAYOUTS),
  on: () => z.boolean(),
  shapes: () => z.array(z.object({ shape: z.enum(SHAPES), rotation: n() })),
  outlines: () => z.array(z.object({ shape: z.enum(OUTLINES), rotation: n() })),
  tokens: () => z.array(z.object({ shape: z.enum(SHAPES), color: z.enum(COLORS), big: z.boolean() })),
  words: () => z.array(z.string()),
  nums: () => z.array(num()),
  nums2: () => z.array(num()),
  text: () => z.string(),
};

/**
 * 저장·검사용 그림 형식 (모든 종류). 칸이 정해진 한 가지 형식이고, 10-1 전에 만든 대본(칸이 적음)도 읽히도록
 * 새 칸에는 기본값을 둔다. 화면에 그릴 때는 sceneData()로 진단 그림 형식으로 바꾼다.
 */
export const SceneSchema = z.object({
  kind: z.enum(SCENE_KINDS),
  thing: z.enum(THINGS).default("사과"),
  a: num().default(0),
  b: num().default(0),
  c: num().default(0),
  d: num().default(0),
  layout: z.enum(LAYOUTS).default("row"),
  on: z.boolean().default(false),
  shapes: z.array(z.object({ shape: z.enum(SHAPES), rotation: n() })).default([]),
  outlines: z.array(z.object({ shape: z.enum(OUTLINES), rotation: n() })).default([]),
  tokens: z.array(z.object({ shape: z.enum(SHAPES), color: z.enum(COLORS), big: z.boolean() })).default([]),
  words: z.array(z.string()).default([]),
  nums: z.array(num()).default([]),
  nums2: z.array(num()).default([]),
  text: z.string().default(""),
});
export type ScriptScene = z.infer<typeof SceneSchema>;

/** 모델에게 주는 그림 형식: 그 단원의 종류와, 그 종류들이 쓰는 칸만 (기본값 없음, 칸마다 설명) */
export function sceneSchemaFor(kinds: SceneKind[]) {
  const shape: Record<string, z.ZodType> = {
    kind: z.enum(kinds as [SceneKind, ...SceneKind[]]).describe(`그림 종류: ${kinds.map((k) => `${k}(${SCENE_DOC[k].about.split(/[.:(]/)[0].trim()})`).join(", ")}`),
  };
  for (const f of FIELD_ORDER) {
    const uses = kinds.filter((k) => SCENE_DOC[k].fields[f]).map((k) => `${k}: ${SCENE_DOC[k].fields[f]}`);
    if (uses.length) shape[f] = FIELD_SCHEMA[f]().describe(`${uses.join(" / ")}. 그 밖에는 0·빈 값`);
  }
  return z.object(shape).describe("그림. 쓰지 않는 칸은 0·빈 값으로 둔다");
}

/** 모델에게 보여 줄 대본: 그림에서 비어 있는 칸(0·빈 값)을 뺀다 (저장된 대본은 모든 칸을 가진다) */
export function slimScript(script: Script): unknown {
  const empty = (v: unknown) => v === 0 || v === "" || v === false || (Array.isArray(v) && v.length === 0);
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== "object") return v;
    const o = v as Record<string, unknown>;
    const isScene = typeof o.kind === "string" && (SCENE_KINDS as readonly string[]).includes(o.kind) && "layout" in o;
    return Object.fromEntries(Object.entries(o).filter(([k, x]) => !(isScene && k !== "kind" && empty(x))).map(([k, x]) => [k, walk(x)]));
  };
  return walk(script);
}

const thingOf = (w: string): Thing => ((THINGS as readonly string[]).includes(w) ? (w as Thing) : "사과");

/** 대본 그림 → 진단 그림 형식 (화면 컴포넌트가 그리는 형식). 그림 없음이면 null */
export function sceneData(s: ScriptScene): DiagnosisScene | null {
  switch (s.kind) {
    case "objects":
      return { kind: "objects", thing: s.thing, count: s.a, layout: s.layout === "scattered" ? "scattered" : "row" };
    case "groups":
      return { kind: "groups", thing: s.thing, left: s.a, right: s.b, spread: s.layout === "left" ? "left" : "right" };
    case "split":
      return { kind: "split", thing: s.thing, total: s.a, known: s.b };
    case "take_away":
      return { kind: "take_away", thing: s.thing, total: s.a, removed: s.b };
    case "ten_frame":
      return { kind: "ten_frame", filled: s.a };
    case "bundles":
      return { kind: "bundles", tens: s.a, ones: s.b };
    case "blocks":
      return { kind: "blocks", hundreds: s.a, tens: s.b, ones: s.c };
    case "shapes":
      return { kind: "shapes", options: s.shapes };
    case "figure":
      return s.shapes[0] ? { kind: "figure", shape: s.shapes[0].shape, rotation: s.shapes[0].rotation } : null;
    case "solids":
      return { kind: "solids", options: s.words.filter((w): w is SolidKind => (SOLIDS as readonly string[]).includes(w)) };
    case "pattern":
      return { kind: "pattern", seq: s.shapes.map((x) => x.shape) };
    case "line":
      return { kind: "line", things: s.words.map(thingOf), mark: s.a - 1 };
    case "pencils":
      return { kind: "pencils", lengths: [s.a, s.b], offsets: [s.c, s.d] };
    case "seesaw":
      return { kind: "seesaw", left: s.words[0] ?? "", right: s.words[1] ?? "", down: s.layout === "left" ? "left" : "right" };
    case "areas":
      return { kind: "areas", a: [s.a, s.b], b: [s.c, s.d], grid: s.on };
    case "cups":
      return { kind: "cups", a: { width: s.a, level: s.b }, b: { width: s.c, level: s.d } };
    case "ruler":
      return { kind: "ruler", from: s.a, to: s.b, max: s.c };
    case "cubes":
      return { kind: "cubes", front: s.nums, back: s.nums2, mark: s.a > 0 ? { row: s.layout === "right" ? "back" : "front", col: s.a - 1, level: Math.max(0, s.b - 1) } : null };
    case "outline":
      return { kind: "outline", items: s.outlines };
    case "tokens":
      return { kind: "tokens", items: s.tokens };
    case "equal_groups":
      return { kind: "equal_groups", thing: s.thing, groups: s.a, each: s.b };
    case "clock":
      return { kind: "clock", hour: s.a, minute: s.b };
    case "calendar":
      return { kind: "calendar", month: s.a, start: s.b, days: s.c, mark: s.nums };
    case "table":
      return { kind: "table", rows: s.words.map((r) => r.split("|").map((x) => x.trim())), rowHead: s.on };
    case "graph":
      return { kind: "graph", labels: s.words, counts: s.nums, max: s.a };
    case "number_sentence":
      return { kind: "number_sentence", text: s.text };
    default:
      return null;
  }
}

// ───────────────────────── 대본 틀 (구조화 출력 스키마) ─────────────────────────

const Say = z.string().describe("자룡이가 아이에게 소리 내어 하는 말. 1~2문장(상황 설명과 질문이 함께 필요하면 3문장까지), 짧고 쉬운 말");

/**
 * 대본 틀. 그림 형식만 바꿔 끼운다: 저장·검사는 넓은 형식(SceneSchema), 모델에게는 단원 형식(sceneSchemaFor).
 */
function scriptSchemaWith<S extends z.ZodType>(SceneSchema: S) {
  const StepSchema = z.object({
    phase: z.enum(["hands_on", "picture", "symbol"]).describe("손으로 해 보기 → 그림으로 보기 → 식으로 쓰기"),
    say: Say,
    scene: SceneSchema,
    action: z
      .enum(["watch", "tap_count", "choose", "number"])
      .describe("watch: 보고 듣기만 / tap_count: 그림을 눌러 세기 / choose: 보기 고르기 / number: 숫자 누르기"),
    choices: z.array(z.string()).describe("choose일 때 보기 2~4개. 아니면 빈 배열"),
    answer: z.string().describe("아이가 할 답. watch면 빈 문자열"),
    ifRight: Say.describe("맞혔을 때 노력을 칭찬하는 말. watch면 빈 문자열"),
    ifNotYet: Say.describe("아직 못 했을 때 다시 해 보게 이끄는 말 ('틀렸어' 금지). watch면 빈 문자열"),
  });

  const MisconceptionPlanSchema = z.object({
    misconceptionId: z.string().describe("학습목표 자료에 있는 오개념 번호 그대로"),
    sign: z.string().describe("부모용: 이 오개념일 때 아이가 보이는 모습"),
    probe: Say.describe("원인을 찾는 질문 (어떻게 생각했어?)"),
    reteach: z.array(Say).describe("그 부분만 다시 가르치는 말 2~3개 (손으로 해 보기 중심)"),
    hints: z
      .array(Say)
      .describe("힌트 사다리 정확히 4개: L1 다시 보기·격려, L2 방법 알려 주기, L3 작게 나누기, L4 빈칸만 남기기. 정답은 말하지 않는다"),
  });

  return z.object({
    title: z.string().describe("아이에게 보여 줄 차시 이름 (예: '사과를 하나씩 세어 봐요')"),
    newIdea: z.string().describe("부모용: 이 차시에서 새로 채우는 개념 딱 하나"),
    review: z.array(StepSchema).describe("지난 내용 짧게 확인 1~2개. 첫 차시면 아주 쉬운 준비 1개"),
    goal: Say.describe("오늘의 목표 소개"),
    story: z.object({
      lines: z.array(Say).describe("자룡이가 들려주는 짧은 이야기 2~3문장. 아이 생활 소재"),
      scene: SceneSchema,
    }),
    steps: z.array(StepSchema).describe("손으로 해 보기 2~3개 → 그림으로 보기 1~2개 → 식으로 쓰기 0~1개 (0단계는 식 없이)"),
    think: z.object({
      question: Say.describe("'어떻게 알았어?' 같은 생각 묻기"),
      choices: z
        .array(z.object({ label: z.string().describe("그림 버튼에 쓸 짧은 말"), sound: z.boolean().describe("이치에 맞는 생각이면 true") }))
        .describe("생각 고르기 버튼 2~3개 (생각을 말하는 사다리 1단계)"),
      sentenceFrame: z.string().describe("문장 채우기 틀. 예: '나는 ___해서 ___라고 생각해'"),
      modelAnswer: Say.describe("자룡이가 같은 틀로 말하는 자기 생각 (본보기)"),
    }),
    otherWays: z
      .array(z.object({ name: z.string().describe("방법 이름 (예: 이어 세기)"), say: Say }))
      .describe("다른 방법 1~2개. 아이가 찾은 뒤 이름을 붙여 준다"),
    doubt: z.object({
      say: Say.describe("자룡이 실수 고쳐 주기: 자룡이가 일부러 틀린 생각을 말한다"),
      scene: SceneSchema,
      wrongClaim: z.string().describe("자룡이가 말한 틀린 답"),
      fix: Say.describe("아이가 고쳐 준 뒤 자룡이가 고마워하며 바로잡는 말"),
    }),
    misconceptions: z.array(MisconceptionPlanSchema).describe("학습목표 자료의 오개념마다 하나씩"),
    feelings: z.object({
      tired: Say.describe("지쳐 보일 때 쉬기를 제안하는 말"),
      stuck: Say.describe("연속으로 어려워할 때 쉬운 쪽으로 내려가며 하는 말"),
      proud: Say.describe("끝까지 해냈을 때 노력을 칭찬하는 말"),
      offTopic: Say.describe("공부 밖 이야기를 부드럽게 수업으로 돌리는 말"),
      worry: Say.describe("걱정·위험한 이야기를 들었을 때 '엄마 아빠께 꼭 말해 보자'로 안내하는 말"),
    }),
    closing: z.object({
      say: Say.describe("맞힐 수 있는 쉬운 마무리 문제"),
      scene: SceneSchema,
      answer: z.string(),
      bye: Say.describe("오늘 수업 끝인사. 내일 또 만나자"),
    }),
    parent: z.object({
      intent: z.string().describe("부모용: 이 차시의 의도 2~3문장"),
      homePlay: z.string().describe("부모용: 집에서 5분 동안 해 볼 놀이 한 가지"),
    }),
  });
}

export const ScriptSchema = scriptSchemaWith(SceneSchema);

/** 이 차시 대본을 만들 때 모델에게 주는 형식 (그 단원의 그림만) */
export function generationSchema(objectiveId: string) {
  return scriptSchemaWith(sceneSchemaFor(sceneKindsFor(objectiveById(objectiveId))));
}
export type Script = z.infer<typeof ScriptSchema>;
/** 저장된 모양 그대로 (그림의 새 칸은 비어 있어도 됨): ScriptSchema.parse()로 Script가 된다 */
export type ScriptInput = z.input<typeof ScriptSchema>;

/** 부분 다시 만들기를 할 수 있는 칸 */
export const SECTIONS = [
  ["review", "지난 내용 확인"],
  ["goal", "오늘의 목표"],
  ["story", "이야기 장면"],
  ["steps", "해 보기 (손 → 그림 → 식)"],
  ["think", "생각 말하기"],
  ["otherWays", "다른 방법"],
  ["doubt", "자룡이 실수 고쳐 주기"],
  ["closing", "마무리"],
  ["misconceptions", "생각 실수별 대응·힌트 사다리"],
  ["feelings", "감정 문장"],
  ["parent", "부모 메모"],
] as const satisfies readonly (readonly [keyof Script, string])[];
export type SectionKey = (typeof SECTIONS)[number][0];

export function isSectionKey(k: string): k is SectionKey {
  return SECTIONS.some(([key]) => key === k);
}

export function sectionSchema(key: SectionKey, objectiveId: string) {
  return z.object({ value: generationSchema(objectiveId).shape[key] });
}

// ───────────────────────── 대본 속 글 하나하나 (검토·고치기용) ─────────────────────────

export type TextField = { path: string; label: string; value: string; kid: boolean };

/** 부모·관리자용 글(아이에게 말하지 않는 칸) */
const PARENT_KEYS = new Set(["newIdea", "sign", "intent", "homePlay", "misconceptionId", "answer"]);
/** 정해진 값 중에서 고르는 칸 (글이 아님): 검토 화면에 글로 펼치지 않고, 고치기도 막는다 */
const CHOICE_KEYS = new Set(["kind", "phase", "action", "thing", "layout", "shape", "color"]);

const LABELS: Record<string, string> = {
  title: "차시 이름",
  newIdea: "새 개념",
  goal: "오늘의 목표",
  lines: "이야기",
  say: "자룡이 말",
  ifRight: "해냈을 때",
  ifNotYet: "아직일 때",
  answer: "답",
  question: "생각 묻기",
  label: "생각 버튼",
  sentenceFrame: "문장 틀",
  modelAnswer: "자룡이 본보기",
  name: "방법 이름",
  wrongClaim: "자룡이의 틀린 답",
  fix: "바로잡는 말",
  misconceptionId: "오개념 번호",
  sign: "보이는 모습",
  probe: "원인 찾는 질문",
  reteach: "다시 가르치기",
  hints: "힌트",
  tired: "지쳤을 때",
  stuck: "어려워할 때",
  proud: "해냈을 때",
  offTopic: "딴 이야기",
  worry: "걱정 이야기",
  bye: "끝인사",
  intent: "차시 의도",
  homePlay: "집에서 놀이",
  choices: "보기",
  text: "식",
  words: "그림 속 글",
};

/** 대본의 모든 글 칸을 경로와 함께 펼친다. 그림(scene) 속 식(text)도 포함. */
export function textFields(script: Script): TextField[] {
  const out: TextField[] = [];
  const walk = (v: unknown, path: string[], key: string) => {
    if (typeof v === "string") {
      if (v === "") return;
      out.push({ path: path.join("."), label: LABELS[key] ?? key, value: v, kid: !PARENT_KEYS.has(key) });
    } else if (Array.isArray(v)) {
      v.forEach((x, i) => walk(x, [...path, String(i)], key));
    } else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) if (!CHOICE_KEYS.has(k)) walk(x, [...path, k], k);
    }
  };
  walk(script, [], "");
  return out;
}

/** 경로의 글을 바꾼 새 대본 (원본은 그대로). 글이 아닌 곳이면 null */
export function setText(script: Script, path: string, value: string): Script | null {
  const copy = structuredClone(script) as unknown as Record<string, unknown>;
  const parts = path.split(".");
  let cur: unknown = copy;
  for (const p of parts.slice(0, -1)) {
    if (!cur || typeof cur !== "object") return null;
    cur = (cur as Record<string, unknown>)[p];
  }
  const last = parts[parts.length - 1];
  if (CHOICE_KEYS.has(last)) return null;
  if (!cur || typeof cur !== "object" || typeof (cur as Record<string, unknown>)[last] !== "string") return null;
  (cur as Record<string, unknown>)[last] = value;
  return ScriptSchema.safeParse(copy).success ? (copy as unknown as Script) : null;
}

// ───────────────────────── 코드 검사 ─────────────────────────

export type LintIssue = { path: string; level: "error" | "warn"; message: string };

/** 아이에게 하면 안 되는 말 (감정 규칙·안전) */
export const BANNED: [RegExp, string][] = [
  [/틀렸|틀린 거야|틀려서|오답/, "'틀렸어' 대신 '거의 다 왔어!'처럼 말해요"],
  [/바보|못하|못 하|느려|답답/, "아이를 탓하거나 깎는 말이에요"],
  [/이름이 뭐|이름은 뭐|무슨 학교|어느 학교|어디 살|주소|전화번호|몇 살/, "개인정보를 묻는 말이에요"],
  [/한도|초과|오류|에러/, "아이에게 어려운 기계 말이에요"],
];

function sentences(s: string): number {
  return s
    .replace(/…|\.\.\./g, ",")
    .split(/[.?!~]+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 1).length;
}

function numbersIn(s: string): number[] {
  return (s.replace(/10칸/g, "").match(/\d+/g) ?? []).map(Number);
}

function sceneNumbers(scene: ScriptScene): number[] {
  switch (scene.kind) {
    case "objects":
    case "split":
    case "take_away":
    case "ten_frame":
      return [scene.a];
    case "groups":
      return [scene.a, scene.b];
    case "bundles":
      return [scene.a * 10 + scene.b];
    case "blocks":
      return [scene.a * 100 + scene.b * 10 + scene.c];
    case "equal_groups":
      return [scene.a * scene.b];
    case "graph":
      return scene.nums;
    case "table":
      return scene.words.flatMap(numbersIn);
    case "number_sentence":
      return numbersIn(scene.text);
    default:
      return [];
  }
}

const isInt = (x: number) => Number.isInteger(x);
const inRange = (x: number, lo: number, hi: number) => isInt(x) && x >= lo && x <= hi;

/** 그림이 화면에 제대로 그려질 수 있는지 (틀리면 error) */
export function sceneProblems(s: ScriptScene): string | null {
  switch (s.kind) {
    case "objects":
      return s.a === 0 ? "물건 그림에 물건이 없어요" : null;
    case "split":
      return s.b > s.a ? "가르기에서 보이는 수가 전체보다 커요" : null;
    case "take_away":
      return s.b > s.a ? "덜어내는 수가 전체보다 커요" : null;
    case "ten_frame":
      return s.a > 10 ? "10칸 상자는 10칸까지예요" : null;
    case "bundles":
      return s.b > 9 ? "낱개는 9개까지예요 (10개면 한 묶음으로)" : null;
    case "blocks":
      return [s.a, s.b, s.c].some((x) => x > 9) ? "수 모형은 종류마다 9개까지예요" : null;
    case "shapes":
      return s.shapes.length < 2 || s.shapes.length > 4 ? "모양 보기는 2~4개여야 해요" : null;
    case "figure":
      return s.shapes.length < 1 ? "크게 보여 줄 모양이 없어요" : null;
    case "solids":
      return s.words.length < 2 || s.words.length > 4 || s.words.some((w) => !(SOLIDS as readonly string[]).includes(w))
        ? "입체 보기는 box·cylinder·ball 중 2~4개여야 해요"
        : null;
    case "pattern":
      return s.shapes.length < 3 ? "규칙 줄에는 모양이 3개 이상 있어야 해요" : null;
    case "line":
      if (s.words.length < 2 || s.words.length > 9) return "줄 선 물건은 2~9개여야 해요";
      if (s.words.some((w) => !(THINGS as readonly string[]).includes(w))) return "줄 선 물건은 사과·별·쿠키·구슬·귤 중에서 골라요";
      return s.a > s.words.length ? "표시한 자리가 줄 밖이에요" : null;
    case "pencils":
      return !inRange(s.a, 1, 10) || !inRange(s.b, 1, 10) || !inRange(s.c, 0, 3) || !inRange(s.d, 0, 3) ? "연필 길이는 1~10, 시작은 0~3이에요" : null;
    case "seesaw":
      return s.words.length !== 2 || s.words.some((w) => !w.trim()) || (s.layout !== "left" && s.layout !== "right")
        ? "시소는 양쪽 물건 2개와 내려간 쪽(left·right)이 있어야 해요"
        : null;
    case "areas":
      return [s.a, s.b, s.c, s.d].some((x) => !inRange(x, 1, 8)) ? "넓이판의 가로·세로는 1~8칸이에요" : null;
    case "cups":
      return !inRange(s.a, 1, 3) || !inRange(s.c, 1, 3) || !inRange(s.b, 1, 5) || !inRange(s.d, 1, 5) ? "그릇 너비는 1~3, 물 높이는 1~5예요" : null;
    case "ruler":
      return !(s.c >= 1 && s.c <= 30 && s.a < s.b && s.b <= s.c) ? "자: 시작 < 끝 ≤ 자의 끝(30cm까지)이어야 해요" : null;
    case "cubes":
      if (s.nums.length < 1 || s.nums.length > 5 || [...s.nums, ...s.nums2].some((x) => !inRange(x, 0, 4))) return "쌓기나무는 줄마다 1~5칸, 높이 0~4예요";
      if (s.a > 0) {
        const row = s.layout === "right" ? s.nums2 : s.nums;
        if (!(s.a <= row.length && s.b >= 1 && s.b <= (row[s.a - 1] ?? 0))) return "빨간 쌓기나무가 쌓인 곳 밖에 있어요";
      }
      return null;
    case "outline":
      return s.outlines.length < 1 || s.outlines.length > 3 ? "도형 윤곽은 1~3개여야 해요" : null;
    case "tokens":
      return s.tokens.length < 2 || s.tokens.length > 12 ? "조각은 2~12개여야 해요" : null;
    case "equal_groups":
      return s.a < 1 || s.b < 1 || s.a > 9 || s.b > 9 ? "똑같은 묶음은 1~9묶음, 1~9개씩이에요" : null;
    case "clock":
      return !inRange(s.a, 1, 12) || !inRange(s.b, 0, 59) ? "시계는 1~12시, 0~59분이에요" : null;
    case "calendar":
      if (!inRange(s.a, 1, 12) || !inRange(s.b, 0, 6) || !inRange(s.c, 28, 31)) return "달력: 월 1~12, 1일의 요일 0~6, 날수 28~31이에요";
      return s.nums.some((x) => !inRange(x, 1, s.c)) ? "동그라미 친 날이 그달 밖이에요" : null;
    case "table": {
      const rows = s.words.map((r) => r.split("|"));
      if (rows.length < 2) return "표는 제목 줄과 한 줄 이상이 있어야 해요";
      return rows.some((r) => r.length !== rows[0].length || r.length < 2) ? "표의 줄마다 칸 수가 같아야 해요 ('|'로 나눔)" : null;
    }
    case "graph":
      if (s.words.length < 2 || s.words.length !== s.nums.length) return "그래프 항목과 수의 개수가 같아야 해요 (2개 이상)";
      return s.a < Math.max(...s.nums) || s.a > 10 ? "그래프 칸 수는 가장 큰 수 이상, 10 이하예요" : null;
    case "number_sentence":
      return !s.text.trim() ? "식이 비어 있어요" : null;
    default:
      return null;
  }
}

/** 대본이 원칙을 지키는지 코드로 확인한다. error는 승인 전에 고쳐야 하고, warn은 읽어 보고 판단한다. */
export function lintScript(script: Script, objectiveId: string): LintIssue[] {
  const o = objectiveById(objectiveId);
  const max = maxNumberFor(o);
  const kinds = sceneKindsFor(o);
  const issues: LintIssue[] = [];

  for (const f of textFields(script)) {
    if (!f.kid) continue;
    for (const [re, msg] of BANNED) if (re.test(f.value)) issues.push({ path: f.path, level: "error", message: msg });
    const big = numbersIn(f.value).filter((x) => x > max);
    if (big.length) issues.push({ path: f.path, level: "warn", message: `이 단원 범위(${max}까지)를 넘는 수: ${big.join(", ")}` });
    // 10-2 시험 생성: 실수 고쳐 주기·다른 방법·마무리처럼 상황 + 질문이 필요한 말은 3문장이 자연스러워, 3문장까지는 표시하지 않는다
    if (f.label !== "차시 이름" && sentences(f.value) > 3) issues.push({ path: f.path, level: "warn", message: "아이에게 하는 말은 3문장까지가 좋아요" });
    if (f.value.length > 90) issues.push({ path: f.path, level: "warn", message: `말이 길어요 (${f.value.length}자)` });
  }

  const scenes: [string, ScriptScene][] = [
    ["story.scene", script.story.scene],
    ["doubt.scene", script.doubt.scene],
    ["closing.scene", script.closing.scene],
    ...script.review.map((s, i) => [`review.${i}.scene`, s.scene] as [string, ScriptScene]),
    ...script.steps.map((s, i) => [`steps.${i}.scene`, s.scene] as [string, ScriptScene]),
  ];
  for (const [path, scene] of scenes) {
    const big = sceneNumbers(scene).filter((x) => x > max);
    if (big.length) issues.push({ path, level: "warn", message: `그림 속 수가 범위(${max}까지)를 넘어요: ${big.join(", ")}` });
    const p = sceneProblems(scene);
    if (p) issues.push({ path, level: "error", message: p });
    if (!kinds.includes(scene.kind)) issues.push({ path, level: "warn", message: `이 단원에서 쓰기로 한 그림이 아니에요 (${scene.kind})` });
    if (scene.kind !== "ruler" && [scene.a, scene.b, scene.c, scene.d].some((x) => !isInt(x))) issues.push({ path, level: "error", message: "그림 속 수는 자연수여야 해요" });
  }

  const steps = [...script.review.map((s, i) => [`review.${i}`, s] as const), ...script.steps.map((s, i) => [`steps.${i}`, s] as const)];
  for (const [path, s] of steps) {
    if (s.action === "choose" && (s.choices.length < 2 || s.choices.length > 4)) issues.push({ path, level: "error", message: "고르기는 보기가 2~4개여야 해요" });
    if (s.action === "choose" && !s.choices.includes(s.answer)) issues.push({ path, level: "error", message: "답이 보기 안에 없어요" });
    if (s.action !== "watch" && !s.answer) issues.push({ path, level: "error", message: "아이가 할 답이 비어 있어요" });
    if (s.action === "tap_count" && s.scene.kind !== "objects") issues.push({ path, level: "error", message: "눌러 세기는 물건 그림(objects)에서만 돼요" });
    if (s.action === "number" && !/^\d{1,4}$/.test(s.answer.trim())) issues.push({ path, level: "error", message: "숫자 누르기의 답은 네 자리까지의 숫자여야 해요" });
    if (s.action === "choose" && s.scene.kind === "shapes" && s.choices.some((c) => !s.scene.shapes.some((x) => x.shape === c)))
      issues.push({ path, level: "error", message: "모양 보기는 그림의 모양 이름(circle 등)과 같아야 해요" });
    if (s.action === "choose" && s.scene.kind === "solids" && s.choices.some((c) => !s.scene.words.includes(c)))
      issues.push({ path, level: "error", message: "입체 보기는 그림의 입체 이름(box 등)과 같아야 해요" });
  }

  const phases = script.steps.map((s) => s.phase);
  const order = { hands_on: 0, picture: 1, symbol: 2 };
  if (phases.some((p, i) => i > 0 && order[p] < order[phases[i - 1]])) issues.push({ path: "steps", level: "warn", message: "손 → 그림 → 식 순서가 뒤섞였어요" });
  if (!phases.includes("hands_on")) issues.push({ path: "steps", level: "error", message: "손으로 해 보기가 없어요" });
  if (o.stage === 0 && phases.includes("symbol")) issues.push({ path: "steps", level: "warn", message: "0단계는 식 없이 가르치기로 했어요" });

  const known = new Set(o.misconceptions.map((m) => m.id));
  const covered = new Set(script.misconceptions.map((m) => m.misconceptionId));
  for (const m of o.misconceptions)
    if (!covered.has(m.id)) issues.push({ path: "misconceptions", level: "error", message: `오개념 '${m.text}'에 대한 대응이 없어요` });
  script.misconceptions.forEach((m, i) => {
    if (!known.has(m.misconceptionId)) issues.push({ path: `misconceptions.${i}`, level: "error", message: `없는 오개념 번호: ${m.misconceptionId}` });
    if (m.hints.length !== 4) issues.push({ path: `misconceptions.${i}.hints`, level: "error", message: "힌트 사다리는 4단계(L1~L4)여야 해요" });
  });

  if (script.think.choices.length < 2) issues.push({ path: "think.choices", level: "error", message: "생각 고르기 버튼이 2개 이상 있어야 해요" });
  if (!script.think.choices.some((c) => c.sound)) issues.push({ path: "think.choices", level: "error", message: "이치에 맞는 생각 버튼이 하나도 없어요" });

  return issues;
}

export function errorCount(issues: LintIssue[]) {
  return issues.filter((i) => i.level === "error").length;
}

// ───────────────────────── 저장 형태 ─────────────────────────

export const SCRIPT_STATUSES = ["draft", "approved", "archived"] as const;
export type ScriptStatus = (typeof SCRIPT_STATUSES)[number];

export type ScriptRow = {
  id: string;
  objective_id: string;
  version: number;
  status: ScriptStatus;
  script: Script;
  lint: LintIssue[];
  model: string;
  note: string | null;
  created_by: string;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
};

export const SCRIPT_COLUMNS = "id, objective_id, version, status, script, lint, model, note, created_by, created_at, approved_by, approved_at";

export const STATUS_LABEL: Record<ScriptStatus, string> = { draft: "초안", approved: "승인", archived: "지난 버전" };
