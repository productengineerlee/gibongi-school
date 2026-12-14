/**
 * AI 튜터의 Claude 호출 공용: 클라이언트, 모델 가격, 사용량 기록.
 * 서버에서만 쓴다. API 키는 환경 변수 ANTHROPIC_API_KEY (.env.local / Vercel)에만 둔다.
 */

import Anthropic from "@anthropic-ai/sdk";
import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { ParentGate } from "./server";

export const MODELS = {
  /** 미리 만드는 대본: 품질 우선 */
  script: "claude-opus-5-5",
  /** 수업 중 자룡이 말 (맞춤 힌트, 아이 글에 답하기): 싸고 빠르게 */
  chat: "claude-haiku-5-5",
  /** 부모 보고서 요약 문장: 가끔, 글 품질 우선 */
  report: "claude-sonnet-5-5",
} as const;

/** 100만 토큰당 달러 (2026-11 기준). 대체 모델로 처리된 경우를 위해 이전 모델도 둔다. */
const PRICES: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
export function anthropic(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

export type Usage = { model: string; input: number; output: number; cacheRead: number; cacheWrite: number; costUsd: number };

export function usageOf(msg: BetaMessage): Usage {
  const u = msg.usage;
  const input = u.input_tokens ?? 0;
  const output = u.output_tokens ?? 0;
  const cacheRead = u.cache_read_input_tokens ?? 0;
  const cacheWrite = u.cache_creation_input_tokens ?? 0;
  const p = PRICES[msg.model] ?? PRICES[MODELS.script];
  const costUsd = (input * p.input + output * p.output + cacheRead * p.cacheRead + cacheWrite * p.cacheWrite) / 1_000_000;
  return { model: msg.model, input, output, cacheRead, cacheWrite, costUsd };
}

/** 사용 기록 남기기. 기록이 실패해도 본 작업은 막지 않는다. */
export async function recordUsage(
  gate: Extract<ParentGate, { ok: true }>,
  entry: { purpose: string; objectiveId?: string; childId?: string; usage: Usage | null; model: string; error?: string },
): Promise<void> {
  const u = entry.usage;
  await gate.supabase.from("tutor_usage").insert({
    purpose: entry.purpose,
    objective_id: entry.objectiveId ?? null,
    child_id: entry.childId ?? null,
    model: u?.model ?? entry.model,
    input_tokens: u?.input ?? 0,
    output_tokens: u?.output ?? 0,
    cache_read_tokens: u?.cacheRead ?? 0,
    cache_write_tokens: u?.cacheWrite ?? 0,
    cost_usd: u?.costUsd ?? 0,
    ok: !entry.error,
    error: entry.error?.slice(0, 300) ?? null,
    created_by: gate.email,
  });
}

function lowCredit(e: unknown): boolean {
  return e instanceof Anthropic.APIError && /credit balance/i.test(e.message);
}

/** 다시 해도 소용없는 오류 (키·권한·크레딧): 여러 개를 이어 만들 때 바로 멈춘다 */
export function aiErrorFatal(e: unknown): boolean {
  return e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError || lowCredit(e);
}

/** 사람이 읽을 오류 문장 (키·내부 내용은 드러내지 않는다) */
export function aiErrorMessage(e: unknown): string {
  if (lowCredit(e)) return "API 크레딧이 모자라요. Anthropic 콘솔의 Plans & Billing에서 충전한 뒤 다시 해 주세요.";
  if (e instanceof Anthropic.AuthenticationError) return "API 키가 맞지 않아요. .env.local의 ANTHROPIC_API_KEY를 확인해 주세요.";
  if (e instanceof Anthropic.PermissionDeniedError) return "이 API 키로는 이 모델을 쓸 수 없어요.";
  if (e instanceof Anthropic.RateLimitError) return "요청이 너무 많아요. 잠시 뒤 다시 해 주세요.";
  if (e instanceof Anthropic.BadRequestError) return `요청이 거절됐어요: ${e.message.slice(0, 200)}`;
  if (e instanceof Anthropic.APIConnectionError) return "Claude에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.";
  if (e instanceof Anthropic.APIError) return `Claude 오류 (${e.status ?? "?"}). 잠시 뒤 다시 해 주세요.`;
  return e instanceof Error ? e.message : "알 수 없는 오류예요.";
}
