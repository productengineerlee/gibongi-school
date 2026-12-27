/**
 * AI 사용량 집계 (관리자 화면용). DB를 읽지 않는 순수 함수만 둔다.
 * 날짜는 서울 기준. 비용은 tutor_usage.cost_usd(호출마다 기록한 추정 비용)의 합이다.
 */

export type UsageIn = {
  purpose: string;
  model: string;
  child_id: string | null;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cost_usd: number | string;
  ok: boolean;
  error: string | null;
  created_at: string;
};

export const PURPOSE_LABEL: Record<string, string> = {
  hint: "맞춤 힌트",
  chat: "자룡이 대화",
  english_talk: "영어 친구",
  report: "보고서 요약",
  script: "대본 만들기",
  script_section: "대본 부분 다시 만들기",
};

/** 관리자가 누를 때만 쓰는 대본 만들기는 하루 예산에 세지 않는다 (supabase/tutor/07_stage7-6_budget_excludes_scripts.sql의 tutor_usage_today와 같게) */
export const OUTSIDE_BUDGET = new Set(["script", "script_section"]);

export type PurposeLine = { purpose: string; label: string; calls: number; failed: number; costUsd: number; inputTokens: number; outputTokens: number; cacheRead: number };
export type DayLine = { day: string; calls: number; failed: number; costUsd: number };

export type UsageReport = {
  today: string;
  todayCost: number;
  todayCalls: number;
  /** 하루 예산에 드는 오늘 비용 (대본 만들기 제외) */
  budgetCost: number;
  budgetUsd: number;
  /** 오늘 수업 AI를 쓴 아이 수와 가장 많이 쓴 아이의 호출 수 (아이별 하루 한도와 비교) */
  childrenToday: number;
  maxChildCalls: number;
  childLimit: number;
  byPurposeToday: PurposeLine[];
  byPurposeWeek: PurposeLine[];
  days: DayLine[];
  /** 최근 실패 (오류 문장, 횟수) */
  errors: { error: string; count: number }[];
};

const kstDayOf = (iso: string) => new Date(Date.parse(iso) + 9 * 3600 * 1000).toISOString().slice(0, 10);
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 24 * 3600 * 1000).toISOString().slice(0, 10);

function byPurpose(rows: UsageIn[]): PurposeLine[] {
  const m = new Map<string, PurposeLine>();
  for (const r of rows) {
    const p = m.get(r.purpose) ?? { purpose: r.purpose, label: PURPOSE_LABEL[r.purpose] ?? r.purpose, calls: 0, failed: 0, costUsd: 0, inputTokens: 0, outputTokens: 0, cacheRead: 0 };
    p.calls += 1;
    if (!r.ok) p.failed += 1;
    p.costUsd += Number(r.cost_usd) || 0;
    p.inputTokens += r.input_tokens;
    p.outputTokens += r.output_tokens;
    p.cacheRead += r.cache_read_tokens;
    m.set(r.purpose, p);
  }
  return [...m.values()].sort((a, b) => b.costUsd - a.costUsd || b.calls - a.calls);
}

/** rows: 최근 7일(서울 날짜, 오늘 포함) 기록 */
export function buildUsageReport(rows: UsageIn[], today: string, budgetUsd: number, childLimit: number): UsageReport {
  const first = addDays(today, -6);
  const week = rows.filter((r) => kstDayOf(r.created_at) >= first && kstDayOf(r.created_at) <= today);
  const todays = week.filter((r) => kstDayOf(r.created_at) === today);

  const perChild = new Map<string, number>();
  for (const r of todays) if (r.child_id && ["hint", "chat", "english_talk"].includes(r.purpose)) perChild.set(r.child_id, (perChild.get(r.child_id) ?? 0) + 1);

  const days: DayLine[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(first, i);
    const list = week.filter((r) => kstDayOf(r.created_at) === day);
    days.push({ day, calls: list.length, failed: list.filter((r) => !r.ok).length, costUsd: list.reduce((n, r) => n + (Number(r.cost_usd) || 0), 0) });
  }

  const errs = new Map<string, number>();
  for (const r of week) if (!r.ok && r.error) errs.set(r.error.slice(0, 120), (errs.get(r.error.slice(0, 120)) ?? 0) + 1);

  return {
    today,
    todayCost: todays.reduce((n, r) => n + (Number(r.cost_usd) || 0), 0),
    todayCalls: todays.length,
    budgetCost: todays.filter((r) => !OUTSIDE_BUDGET.has(r.purpose)).reduce((n, r) => n + (Number(r.cost_usd) || 0), 0),
    budgetUsd,
    childrenToday: perChild.size,
    maxChildCalls: Math.max(0, ...perChild.values()),
    childLimit,
    byPurposeToday: byPurpose(todays),
    byPurposeWeek: byPurpose(week),
    days,
    errors: [...errs].map(([error, count]) => ({ error, count })).sort((a, b) => b.count - a.count).slice(0, 8),
  };
}
