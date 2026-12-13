/**
 * AI 튜터 수업 대본: 한 차시(학습목표 1개, 약 15분)의 틀, 코드 검사 규칙, 차시 목록.
 * 설계 원본: plan/ai-tutor-concept.md 05장(수업 흐름)·03장(원칙)·09장(감정 규칙)·10장(안전).
 *
 * - 대본은 큰 모델이 미리 만들고(lib/tutor/script-ai.ts), 관리자(부모)가 검토·승인한 것만 수업에 쓴다.
 * - 대본 속 '해 보기'의 답은 가르치는 단계의 것이라 들어가도 된다. 퀴즈 문제와 채점은 서버 코드가 따로 만든다.
 * - 이 파일은 화면과 서버가 함께 쓴다 (비밀 없음).
 */

import * as z from "zod";
import { objectiveById, OBJECTIVES, UNITS, type Objective } from "./curriculum";
import type { Scene as DiagnosisScene } from "./diagnosis";

// ───────────────────────── 차시 목록 ─────────────────────────

/** 이번에 대본을 만드는 차시: 0단계 1단원 + 1학년 1단원 (학습목표 1개 = 1차시) */
export const SCRIPT_UNITS: { stage: 0 | 1; unit: number }[] = [
  { stage: 0, unit: 1 },
  { stage: 1, unit: 1 },
];

export function scriptObjectives(): Objective[] {
  return OBJECTIVES.filter((o) => SCRIPT_UNITS.some((u) => u.stage === o.stage && u.unit === o.unit));
}

export function isScriptObjective(id: string): boolean {
  return scriptObjectives().some((o) => o.id === id);
}

export function unitTitle(o: Objective): string {
  return UNITS.find((u) => u.stage === o.stage && u.no === o.unit)?.title ?? "";
}

/** 그 단원에서 아이에게 쓰는 수의 한계 (넘으면 검사에서 경고) */
export function maxNumberFor(o: Objective): number {
  return o.stage === 0 ? 6 : 10;
}

// ───────────────────────── 대본 틀 (구조화 출력 스키마) ─────────────────────────

const THINGS = ["사과", "별", "쿠키", "구슬", "귤"] as const;
const SHAPES = ["circle", "triangle", "square"] as const;

/** 수 범위는 스키마로 막지 않고(어기면 대본 전체를 버리게 됨) 코드 검사에서 표시한다 */
const n = () => z.number().int().min(0);

/**
 * 대본이 쓸 수 있는 그림. 진단에서 만든 그림 중 이 단원에 맞는 것만.
 * API의 구조화 출력은 형식이 크면 거절하므로, 종류별 형식 대신 칸 몇 개짜리 하나의 형식으로 둔다.
 * 화면에 그릴 때는 sceneData()로 진단 그림 형식으로 바꾼다.
 */
export const SceneSchema = z
  .object({
    kind: z.enum(["none", "objects", "groups", "split", "take_away", "ten_frame", "shapes", "number_sentence"]),
    thing: z.enum(THINGS),
    a: n().describe("objects: 개수 / groups: 왼쪽 묶음 수 / split: 전체 / take_away: 처음 수 / ten_frame: 채운 칸. 그 밖에는 0"),
    b: n().describe("groups: 오른쪽 묶음 수 / split: 보이는 수 / take_away: 덜어내는 수. 그 밖에는 0"),
    layout: z.enum(["row", "scattered", "left", "right"]).describe("objects: row(줄) 또는 scattered(흩어짐) / groups: 넓게 퍼진 쪽 left 또는 right"),
    shapes: z.array(z.object({ shape: z.enum(SHAPES), rotation: n() })).describe("shapes일 때 보기 2~4개. 아니면 빈 배열"),
    text: z.string().describe("number_sentence일 때 식 한 줄 (예: '3 + 1 = 4'). 아니면 빈 문자열"),
  })
  .describe("그림. 쓰지 않는 칸은 0·빈 값으로 둔다");
export type ScriptScene = z.infer<typeof SceneSchema>;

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
    case "shapes":
      return { kind: "shapes", options: s.shapes };
    case "number_sentence":
      return { kind: "number_sentence", text: s.text };
    default:
      return null;
  }
}

const Say = z.string().describe("자룡이가 아이에게 소리 내어 하는 말. 1~2문장, 짧고 쉬운 말");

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

export const ScriptSchema = z.object({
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
export type Script = z.infer<typeof ScriptSchema>;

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

export function sectionSchema(key: SectionKey) {
  return z.object({ value: ScriptSchema.shape[key] });
}

// ───────────────────────── 대본 속 글 하나하나 (검토·고치기용) ─────────────────────────

export type TextField = { path: string; label: string; value: string; kid: boolean };

/** 부모·관리자용 글(아이에게 말하지 않는 칸) */
const PARENT_KEYS = new Set(["newIdea", "sign", "intent", "homePlay", "misconceptionId", "answer"]);
/** 정해진 값 중에서 고르는 칸 (글이 아님): 검토 화면에 글로 펼치지 않고, 고치기도 막는다 */
const CHOICE_KEYS = new Set(["kind", "phase", "action", "thing", "layout", "shape"]);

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
    case "number_sentence":
      return numbersIn(scene.text);
    default:
      return [];
  }
}

function sceneProblems(scene: ScriptScene): string | null {
  if (scene.kind === "split" && scene.b > scene.a) return "가르기에서 보이는 수가 전체보다 커요";
  if (scene.kind === "take_away" && scene.b > scene.a) return "덜어내는 수가 전체보다 커요";
  if (scene.kind === "shapes" && (scene.shapes.length < 2 || scene.shapes.length > 4)) return "모양 보기는 2~4개여야 해요";
  if (scene.kind === "number_sentence" && !scene.text.trim()) return "식이 비어 있어요";
  if (scene.kind === "objects" && scene.a === 0) return "물건 그림에 물건이 없어요";
  return null;
}

/** 대본이 원칙을 지키는지 코드로 확인한다. error는 승인 전에 고쳐야 하고, warn은 읽어 보고 판단한다. */
export function lintScript(script: Script, objectiveId: string): LintIssue[] {
  const o = objectiveById(objectiveId);
  const max = maxNumberFor(o);
  const issues: LintIssue[] = [];

  for (const f of textFields(script)) {
    if (!f.kid) continue;
    for (const [re, msg] of BANNED) if (re.test(f.value)) issues.push({ path: f.path, level: "error", message: msg });
    const big = numbersIn(f.value).filter((x) => x > max);
    if (big.length) issues.push({ path: f.path, level: "warn", message: `이 단원 범위(${max}까지)를 넘는 수: ${big.join(", ")}` });
    if (f.label !== "차시 이름" && sentences(f.value) > 2) issues.push({ path: f.path, level: "warn", message: "아이에게 하는 말은 1~2문장이 좋아요" });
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
  }

  const steps = [...script.review.map((s, i) => [`review.${i}`, s] as const), ...script.steps.map((s, i) => [`steps.${i}`, s] as const)];
  for (const [path, s] of steps) {
    if (s.action === "choose" && (s.choices.length < 2 || s.choices.length > 4)) issues.push({ path, level: "error", message: "고르기는 보기가 2~4개여야 해요" });
    if (s.action === "choose" && !s.choices.includes(s.answer)) issues.push({ path, level: "error", message: "답이 보기 안에 없어요" });
    if (s.action !== "watch" && !s.answer) issues.push({ path, level: "error", message: "아이가 할 답이 비어 있어요" });
    if (s.action === "tap_count" && s.scene.kind !== "objects") issues.push({ path, level: "error", message: "눌러 세기는 물건 그림(objects)에서만 돼요" });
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
