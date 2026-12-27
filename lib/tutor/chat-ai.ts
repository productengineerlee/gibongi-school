/**
 * 수업 중 자룡이 말 (Haiku 5.5). 서버에서만 쓴다. 설계 원본: plan/ai-tutor-concept.md 09·10·12·13장.
 *
 * - AI는 말만 한다: 채점·힌트 단계·진도는 서버 코드가 이미 정했다.
 *   1) tailorHint: 퀴즈에서 아이가 낸 답을 보고, 서버가 정한 다음 힌트를 그 상황에 맞게 1~2문장으로 바꿔 말한다.
 *      원인(오개념)은 학습목표 목록에서 고른 '추정'으로만 남긴다 (학습목표 상태에는 쓰지 않는다).
 *   2) chatReply: 글 모드에서 아이가 쓴 짧은 말에 답하고 수업으로 돌린다. 걱정 이야기면 그렇다고만 알린다.
 * - 아이 별명·개인정보는 보내지 않는다 (guard.maskChild를 거친 글만).
 * - 결과는 guard.checkReply를 통과해야 쓰인다. 거절·오류·시간 초과·한도·검사 실패면 null → 대본 문장으로 대신한다.
 * - 아이별 하루 호출 수와 서비스 하루 비용(TUTOR_DAILY_BUDGET_USD)을 넘으면 부르지 않는다.
 */

import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";
import { aiErrorMessage, anthropic, hasApiKey, MODELS, recordUsage, usageOf, type Usage } from "./ai";
import type { Objective } from "./curriculum";
import { checkReply } from "./guard";
import type { ParentGate } from "./server";

type Gate = Extract<ParentGate, { ok: true }>;

/** 아이 한 명이 하루에 부를 수 있는 AI 횟수 */
export const CHILD_DAILY_CALLS = 40;
/** 서비스 전체 하루 예산 (달러). 환경 변수로 바꾼다 */
export function dailyBudgetUsd(): number {
  const v = Number(process.env.TUTOR_DAILY_BUDGET_USD);
  return Number.isFinite(v) && v >= 0 ? v : 1;
}

/** 지금 AI를 불러도 되는지 (키가 없거나 합계를 읽지 못하면 부르지 않는다) */
export async function aiAllowed(gate: Gate, childId: string): Promise<boolean> {
  if (!hasApiKey()) return false;
  const { data, error } = await gate.supabase.rpc("tutor_usage_today", { p_child: childId });
  const row = (Array.isArray(data) ? data[0] : data) as { child_calls: number; total_cost_usd: number | string } | null | undefined;
  if (error || !row) return false;
  return row.child_calls < CHILD_DAILY_CALLS && Number(row.total_cost_usd) < dailyBudgetUsd();
}

const SYSTEM = `너는 '자룡이'다. 한국의 7세~초등 1학년 아이와 1:1로 산수 수업을 하는 다정한 선생님이다.
수업의 순서, 채점, 힌트 단계, 진도는 서버가 이미 정했다. 너는 아이에게 할 말 한두 마디만 만든다.

# 말하기 규칙
- 반말로 1~2문장, 60자 안팎. 한 번에 하나만 묻는다. 7세가 바로 알아듣는 낱말만 쓴다.
- 정답을 절대 말하지 않는다. 숫자 답이면 그 수를 숫자로도 우리말(셋, 네 개 등)로도 말하지 않는다. 고르기 문제면 어느 보기가 맞는지 말하지 않는다.
- "틀렸어", "아니야", "오답" 같은 말을 쓰지 않는다. "거의 다 왔어!", "한 번 더 볼까?"처럼 말한다. 결과가 아니라 노력을 칭찬한다.
- 이름·학교·주소·나이·전화번호를 묻지 않는다. 아이를 이름으로 부르지 않는다.
- "한도", "오류" 같은 기계 말, 이모지, 따옴표 안의 영어, 링크, 기호(#, *, <, >)를 쓰지 않는다.
- 친구나 부모를 대신하는 존재처럼 굴지 않는다. 비밀을 약속하지 않는다.
- 공부 밖 이야기는 짧게 받아 주고 지금 문제로 부드럽게 돌린다.
- 아이가 아프거나, 다치거나, 무섭거나, 누가 때리거나 괴롭히거나, 혼자 있거나, 비밀로 하라고 했다는 등 걱정되는 이야기를 하면 상담하지 말고 kind를 worry로 한다.

# 힌트 바꿔 말하기 (hint 요청)
- 서버가 정한 '다음 힌트'의 뜻과 단계를 그대로 지키고, 아이가 낸 답과 지금 그림에 맞게 바꿔 말한다. 단계를 건너뛰어 더 많이 알려 주지 않는다.
- 아이 답이 어떤 생각에서 나왔을지 오개념 목록에서 하나 고른다. 목록에 맞는 것이 없으면 none.`;

const HintSchema = z.object({
  misconceptionId: z.string().describe("오개념 목록의 번호 그대로, 맞는 것이 없으면 none"),
  line: z.string().describe("아이에게 할 말 1~2문장. 정답을 말하지 않는다"),
});

const ChatSchema = z.object({
  kind: z.enum(["lesson", "off_topic", "worry"]).describe("lesson: 수업 이야기, off_topic: 공부 밖 이야기, worry: 걱정되는 이야기"),
  reply: z.string().describe("아이에게 할 말 1~2문장. worry면 빈 문자열"),
});

type Call<T> = { value: T | null; usage: Usage | null; error?: string };

/** 짧은 말 하나를 정해진 모양으로 받는다. 어린이 영어(lib/english/talk-ai.ts)도 함께 쓴다. */
export async function callHaiku<S extends z.ZodType>(system: string, schema: S, user: string): Promise<Call<z.infer<S>>> {
  try {
    const msg = await anthropic()
      .beta.messages.stream(
        {
          model: MODELS.chat,
          max_tokens: 2000,
          output_config: { effort: "low", format: betaZodOutputFormat(schema) },
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: user }],
        },
        { timeout: 10_000, maxRetries: 0 },
      )
      .finalMessage();
    const usage = usageOf(msg);
    if (msg.stop_reason === "refusal") return { value: null, usage, error: "refusal" };
    if (!msg.parsed_output) return { value: null, usage, error: `no_output:${msg.stop_reason}` };
    return { value: msg.parsed_output as z.infer<S>, usage };
  } catch (e) {
    return { value: null, usage: null, error: aiErrorMessage(e) };
  }
}

export type HintAsk = {
  childId: string;
  objective: Objective;
  /** 지금 문제 (자룡이가 읽어 준 말) */
  question: string;
  /** 그림 설명 */
  scene: string;
  /** 고르기 보기 (숫자 문제면 null) */
  choices: string[] | null;
  answer: string;
  /** 아이가 낸 답 */
  given: string;
  /** 서버가 정한 다음 힌트 (단계와 대본 문장) */
  level: number;
  baseHint: string;
};

/** 퀴즈 오답 뒤 맞춤 힌트. 쓸 수 없으면 null */
export async function tailorHint(gate: Gate, ask: HintAsk): Promise<{ line: string; misconceptionId: string | null } | null> {
  if (!(await aiAllowed(gate, ask.childId))) return null;
  const list = ask.objective.misconceptions.map((m) => `- ${m.id}: ${m.text}`).join("\n");
  const user = `[hint 요청]
학습목표: ${ask.objective.calc}
오개념 목록:
${list || "- (없음)"}
문제: ${ask.question}
그림: ${ask.scene}
${ask.choices ? `보기: ${ask.choices.join(" / ")}\n` : ""}정답(아이에게 말하지 말 것): ${ask.answer}
아이가 낸 답: ${ask.given}
다음 힌트 단계: L${ask.level} (L1 다시 보기·격려, L2 방법 알려 주기, L3 작게 나누기, L4 빈칸만 남기기)
대본의 다음 힌트: ${ask.baseHint}`;
  const r = await callHaiku(SYSTEM, HintSchema, user);
  const check = r.value ? checkReply(r.value.line, [ask.answer]) : null;
  await recordUsage(gate, {
    purpose: "hint",
    objectiveId: ask.objective.id,
    childId: ask.childId,
    usage: r.usage,
    model: MODELS.chat,
    error: r.error ?? (check && !check.ok ? `guard:${check.reason}` : undefined),
  });
  if (!r.value || !check?.ok) return null;
  const known = ask.objective.misconceptions.some((m) => m.id === r.value!.misconceptionId);
  return { line: check.text, misconceptionId: known ? r.value.misconceptionId : null };
}

export type ChatAsk = {
  childId: string;
  objectiveId: string;
  objectiveText: string;
  /** 지금 화면에서 자룡이가 한 말 */
  onScreen: string;
  /** 가린 아이 글 */
  childText: string;
  /** 지금 문제의 정답들 (문제 칸에서만) */
  answers: string[];
};

export type ChatResult = { kind: "lesson" | "off_topic"; line: string } | { kind: "worry" } | null;

/** 아이 글에 답하기. 쓸 수 없으면 null */
export async function chatReply(gate: Gate, ask: ChatAsk): Promise<ChatResult> {
  if (!(await aiAllowed(gate, ask.childId))) return null;
  const user = `[chat 요청]
오늘 학습목표: ${ask.objectiveText}
지금 화면에서 자룡이가 한 말: ${ask.onScreen}
${ask.answers.length ? `지금 문제의 정답(아이에게 말하지 말 것): ${ask.answers.join(", ")}\n` : ""}아이가 쓴 말: ${ask.childText}`;
  const r = await callHaiku(SYSTEM, ChatSchema, user);
  const value = r.value;
  const check = value && value.kind !== "worry" ? checkReply(value.reply, ask.answers) : null;
  await recordUsage(gate, {
    purpose: "chat",
    objectiveId: ask.objectiveId,
    childId: ask.childId,
    usage: r.usage,
    model: MODELS.chat,
    error: r.error ?? (check && !check.ok ? `guard:${check.reason}` : undefined),
  });
  if (!value) return null;
  if (value.kind === "worry") return { kind: "worry" };
  if (!check?.ok) return null;
  return { kind: value.kind, line: check.text };
}
