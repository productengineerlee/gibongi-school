/**
 * 결과보고서(단원·학기) 요약 문장 (Sonnet 5.5). 서버에서만 쓴다. 주간 요약(report-ai.ts)과 같은 방식.
 *
 * - AI에는 비교 결과(compare.ts가 정한 수준·변화·남은 과제)와 학습목표·오개념 문장만 보낸다. 아이 별명·아이가 쓴 말은 보내지 않는다.
 * - 판단은 코드가 이미 했다. AI는 그 사실을 부모님께 읽기 쉬운 문장으로 옮길 뿐이다.
 * - 한 번 만들면 tutor_result_reports에 저장해 다시 부르지 않는다. 표가 없거나(SQL 10 전), 예산을 넘었거나, 실패하면 코드 문장.
 */

import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";
import { aiErrorMessage, anthropic, hasApiKey, MODELS, recordUsage, usageOf, type Usage } from "./ai";
import { dailyBudgetUsd } from "./chat-ai";
import { checkSummary } from "./report-ai";
import type { ParentGate } from "./server";

type Gate = Extract<ParentGate, { ok: true }>;

export type ResultKind = "unit" | "term";

const COMMON = `
# 규칙
- 받은 기록(JSON)에 있는 사실만 쓴다. 수준·변화·남은 과제는 이미 서버 규칙으로 정해졌다. 다시 판단하거나 바꾸지 않는다.
- 숫자는 기록 그대로 쓴다. 기록에 없는 일(아이의 기분, 집안 사정, 다른 아이와의 비교, 앞으로의 성적)은 지어내지 않는다.
- 점수보다 "할 수 있게 된 것"과 "어떻게 생각하게 되었나"를 먼저 쓴다.
- 남은 과제나 헷갈림은 부드럽게 알리고, 다음 수업에서 다시 다룬다고 쓴다.
- 진단·치료·장애 같은 말, 아이를 낮추는 말, 이모지, 마크다운 기호(#, *, -), 링크를 쓰지 않는다.
- 아이 이름 대신 "아이"라고 쓴다.`;

const SYSTEM: Record<ResultKind, string> = {
  unit: `너는 7세~초등 1학년 아이의 산수 AI 튜터 '자룡이'의 단원 결과를 부모님께 요약해 드리는 선생님이다.
한 단원을 처음 진단 → 수업 → 단원 평가로 이어 본 기록을 받는다. 부모님이 읽을 요약을 한국어 존댓말 3~4문장으로 쓴다.
${COMMON}`,
  term: `너는 7세~초등 1학년 아이의 산수 AI 튜터 '자룡이'의 결과보고서를 부모님께 요약해 드리는 선생님이다.
처음 진단과, 같은 방식으로 다시 잰 숫자 놀이(사후 진단)를 단원별로 견준 기록을 받는다. 부모님이 읽을 요약을 한국어 존댓말 3~4문장으로 쓴다.
${COMMON}
- 이 시기 아이는 수업이 없어도 자란다. 변화를 모두 수업 덕분이라고 쓰지 않는다. 마지막 문장에 "자연스러운 성장도 함께예요" 같은 뜻을 짧게 담는다.
- '재지 않음'이나 '새로 확인'은 올라간 것으로 쓰지 않는다.
- '사후 진단'이라는 말 대신 '다시 재 본 숫자 놀이'라고 쓴다.`,
};

const Schema = z.object({ summary: z.string().describe("부모님께 드리는 요약 3~4문장, 존댓말") });

async function budgetLeft(gate: Gate, childId: string): Promise<boolean> {
  if (!hasApiKey()) return false;
  const { data, error } = await gate.supabase.rpc("tutor_usage_today", { p_child: childId });
  const row = (Array.isArray(data) ? data[0] : data) as { total_cost_usd: number | string } | null | undefined;
  if (error || !row) return false;
  return Number(row.total_cost_usd) < dailyBudgetUsd();
}

async function writeResultSummary(gate: Gate, kind: ResultKind, facts: unknown): Promise<{ text: string | null; model: string | null }> {
  let usage: Usage | null = null;
  let error: string | undefined;
  let text: string | null = null;
  let model: string | null = null;
  try {
    const msg = await anthropic()
      .beta.messages.stream(
        {
          model: MODELS.report,
          max_tokens: 4000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low", format: betaZodOutputFormat(Schema) },
          system: [{ type: "text", text: SYSTEM[kind], cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: JSON.stringify(facts) }],
        },
        { timeout: 30_000, maxRetries: 1 },
      )
      .finalMessage();
    usage = usageOf(msg);
    model = msg.model;
    if (msg.stop_reason === "refusal") error = "refusal";
    else if (!msg.parsed_output) error = `no_output:${msg.stop_reason}`;
    else {
      text = checkSummary((msg.parsed_output as z.infer<typeof Schema>).summary);
      if (!text) error = "guard";
    }
  } catch (e) {
    error = aiErrorMessage(e);
  }
  await recordUsage(gate, { purpose: "report", usage, model: MODELS.report, error });
  return { text, model };
}

export type ResultSummary = { text: string; by: "ai" | "code" };

/**
 * 결과보고서 요약. 저장된 AI 요약이 있으면 그것, 없으면 한 번 만들어 저장한다. 안 되면 코드 문장(fallback).
 * ref: 단원 결과는 '단원@마지막 평가 끝난 시각', 학기 결과는 사후 진단 id.
 */
export async function resultSummary(gate: Gate, childId: string, kind: ResultKind, ref: string, facts: unknown, fallback: string): Promise<ResultSummary> {
  const code = { text: fallback, by: "code" as const };
  const { data: saved, error: readError } = await gate.supabase
    .from("tutor_result_reports")
    .select("body")
    .eq("child_id", childId)
    .eq("kind", kind)
    .eq("ref", ref)
    .maybeSingle();
  // 표가 아직 없으면(SQL 10 전) AI를 부르지 않는다: 저장하지 못하면 열 때마다 비용이 든다
  if (readError) return code;
  if (saved) return { text: (saved as { body: string }).body, by: "ai" };
  if (!(await budgetLeft(gate, childId))) return code;

  const ai = await writeResultSummary(gate, kind, facts);
  if (!ai.text) return code;
  await gate.supabase
    .from("tutor_result_reports")
    .upsert({ child_id: childId, kind, ref, body: ai.text, model: ai.model }, { onConflict: "child_id,kind,ref", ignoreDuplicates: true });
  return { text: ai.text, by: "ai" };
}
