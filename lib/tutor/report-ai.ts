/**
 * 주간 보고서 요약 문장 (Sonnet 5.5). 서버에서만 쓴다. 설계 원본: plan/ai-tutor-concept.md 11·12장.
 *
 * - AI에는 집계 숫자와 학습목표·오개념 문장만 보낸다. 아이 별명, 아이가 쓴 말(걱정 이야기 내용)은 보내지 않는다.
 * - 끝난 주에만 만들고 tutor_reports에 저장해 다시 부르지 않는다. 이번 주는 코드 문장(templateSummary)을 쓴다.
 * - 서비스 하루 예산을 넘었거나, 거절·오류·검사 실패면 코드 문장으로 대신한다.
 * - 수업 중 AI 한도(아이별 하루 횟수)에는 세지 않도록 사용 기록에 아이를 붙이지 않는다.
 */

import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";
import { aiErrorMessage, anthropic, hasApiKey, MODELS, recordUsage, usageOf, type Usage } from "./ai";
import { dailyBudgetUsd } from "./chat-ai";
import { objectiveById } from "./curriculum";
import { templateSummary, type WeekReport } from "./reports";
import type { ParentGate } from "./server";

type Gate = Extract<ParentGate, { ok: true }>;

const SYSTEM = `너는 7세~초등 1학년 아이의 산수 AI 튜터 '자룡이'의 주간 기록을 부모님께 요약해 드리는 선생님이다.
받은 기록(JSON)만 보고, 부모님이 읽을 요약을 한국어 존댓말 3~4문장으로 쓴다.

# 규칙
- 기록에 있는 사실만 쓴다. 숫자는 기록 그대로 쓰고, 기록에 없는 일(아이의 기분, 집안 사정, 다른 아이와의 비교, 앞으로의 성적)은 지어내지 않는다.
- "몇 문제를 맞혔나"보다 "어떻게 생각했나"를 먼저 쓴다: 이치에 맞는 생각 고르기, 자룡이 실수 알아채기, 고른 방법, 힌트를 받고 끝까지 해낸 것.
- 헷갈린 생각(오개념)이 남아 있으면 부드럽게 알리고, 다음 수업에서 다시 다룬다고 쓴다. 해결된 것은 칭찬한다.
- AI 추정 원인은 확정처럼 쓰지 않는다. 쓰려면 "~였을 수 있어요"로 쓴다.
- 도전 문제는 진도와 상관없는 어려운 문제다. 있으면 도전한 것과 해낸 것을 칭찬하고, 못 푼 것을 걱정거리로 쓰지 않는다.
- 걱정 이야기 건수가 있으면 마지막 문장에 "보고서 아래의 걱정 이야기를 확인해 주세요"라고만 쓴다. 내용을 추측하지 않는다.
- 진단·치료·장애 같은 말, 아이를 낮추는 말, 이모지, 마크다운 기호(#, *, -), 링크를 쓰지 않는다.
- 아이 이름 대신 "아이"라고 쓴다.`;

const Schema = z.object({ summary: z.string().describe("부모님께 드리는 요약 3~4문장, 존댓말") });

const MAX_SUMMARY = 500;

/** AI 요약 검사: 길이, 기호, 링크, 피해야 할 말 */
export function checkSummary(text: string): string | null {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length < 20 || t.length > MAX_SUMMARY) return null;
  if (/[<>#*`]|https?:|www\./i.test(t)) return null;
  if (/진단명|장애|치료|ADHD|난독|지능|IQ|뒤처|부진/i.test(t)) return null;
  return t;
}

/** AI에 보낼 기록: 숫자와 학습목표·오개념 문장만 */
export function summaryFacts(r: WeekReport) {
  const calc = (id: string) => {
    try {
      return objectiveById(id).calc;
    } catch {
      return id;
    }
  };
  return {
    수업한날: r.playedDays,
    활동분: r.minutes,
    수업: r.lessons.map((l) => ({
      목표: l.calc,
      종류: l.kindLabel,
      결과: l.status,
      별: l.stars,
      혼자푼계산: l.calcTotal ? `${l.calcSolo}/${l.calcTotal}` : null,
      가장높은힌트단계: l.maxHint,
    })),
    새로끝낸목표: r.learned.map(calc),
    진도: `${r.progress.done}/${r.progress.total}`,
    생각고르기: { 횟수: r.thinking.choices, 맞는생각: r.thinking.sound },
    자룡이실수찾기: { 기회: r.thinking.doubtTotal, 알아챔: r.thinking.doubtFound },
    또다른방법: r.thinking.otherWays,
    하나씩세어푼비율: r.thinking.oneByOne === null ? null : Math.round(r.thinking.oneByOne * 100),
    오개념: r.misconceptions.map((m) => ({ 내용: m.text, 횟수: m.count, 해결: m.resolved })),
    AI추정원인: r.guesses.map((g) => g.text),
    복습: r.review,
    빠른확인: r.verify,
    도전문제: r.challenge.tried ? { 푼수: r.challenge.tried, 해낸수: r.challenge.stamps } : null,
    풀이를보여준문제: r.shown,
    힘들어서일찍마친날: r.tiredDays,
    시간이다된날: r.timeUpDays,
    걱정이야기건수: r.flags.length,
  };
}

async function budgetLeft(gate: Gate, childId: string): Promise<boolean> {
  if (!hasApiKey()) return false;
  const { data, error } = await gate.supabase.rpc("tutor_usage_today", { p_child: childId });
  const row = (Array.isArray(data) ? data[0] : data) as { total_cost_usd: number | string } | null | undefined;
  if (error || !row) return false;
  return Number(row.total_cost_usd) < dailyBudgetUsd();
}

export async function writeSummary(gate: Gate, report: WeekReport): Promise<{ text: string | null; model: string | null }> {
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
          system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: JSON.stringify(summaryFacts(report)) }],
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

export type WeekSummary = { text: string; by: "ai" | "code" } | null;

/**
 * 주간 보고서 요약. 끝난 주면 저장된 AI 요약을 쓰고, 없으면 한 번 만들어 저장한다. 이번 주나 실패하면 코드 문장.
 */
export async function weekSummary(gate: Gate, childId: string, report: WeekReport, now = new Date()): Promise<WeekSummary> {
  const fallback = templateSummary(report);
  if (!fallback) return null;
  const code = { text: fallback, by: "code" as const };
  if (report.week.toIso > now.toISOString()) return code;

  const { data: saved, error: readError } = await gate.supabase
    .from("tutor_reports")
    .select("body")
    .eq("child_id", childId)
    .eq("kind", "week")
    .eq("period_start", report.week.start)
    .maybeSingle();
  // 표가 아직 없으면(SQL 실행 전) AI를 부르지 않는다: 저장하지 못하면 열 때마다 비용이 든다
  if (readError) return code;
  if (saved) return { text: (saved as { body: string }).body, by: "ai" };
  if (!(await budgetLeft(gate, childId))) return code;

  const ai = await writeSummary(gate, report);
  if (!ai.text) return code;
  await gate.supabase
    .from("tutor_reports")
    .upsert({ child_id: childId, kind: "week", period_start: report.week.start, body: ai.text, model: ai.model }, { onConflict: "child_id,kind,period_start", ignoreDuplicates: true });
  return { text: ai.text, by: "ai" };
}
