import { scryptSync, timingSafeEqual } from "node:crypto";
import { oxQuestions, type OxAnswer, type OxQuestion } from "@/content/ox-quiz/questions";
import { oxReasons, OX_REASON_UNSURE } from "@/content/ox-quiz/reasons";
import type { getParent } from "@/lib/tutor/server";
import type { OxChoice, SeenInfo } from "./game";

/**
 * O,X 퀴즈 서버 저장소. 모든 표는 RLS로 부모 이메일에 묶여 있고, 코드에서도 이메일로 한 번 더 거른다.
 * 표는 supabase/tutor/13_ox_quiz.sql.
 */

export type Gate = Extract<Awaited<ReturnType<typeof getParent>>, { ok: true }>;

/** 화면에 보내는 문제 (정답·해설 없음) */
export type OxClientQuestion = { id: number; statement: string; image: string | null; reasons: string[] };

export type OxSettings = { hasPin: boolean; showSensitive: boolean };

export type OxRoundRow = {
  id: string;
  child_id: string;
  size: number;
  mode: "normal" | "retry";
  question_ids: number[];
  correct: number | null;
  score: number | null;
  added_points: number;
  started_at: string;
  finished_at: string | null;
};

export type OxAnswerRow = {
  round_id: string;
  question_id: number;
  choice: OxChoice;
  correct: boolean;
  reason_text: string | null;
  reason_kind: "voice" | "choice" | "none";
  created_at: string;
};

const ROUND_COLUMNS = "id, child_id, size, mode, question_ids, correct, score, added_points, started_at, finished_at";
const ANSWER_COLUMNS = "round_id, question_id, choice, correct, reason_text, reason_kind, created_at";

export function questionById(id: number): OxQuestion | null {
  return oxQuestions.find((q) => q.id === id) ?? null;
}

export function answerToChoice(a: OxAnswer): OxChoice {
  return a === "△" ? "T" : a;
}

export function clientQuestion(q: OxQuestion, rand: () => number = Math.random): OxClientQuestion {
  const base = [...(oxReasons[q.id] ?? [])];
  for (let i = base.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  return { id: q.id, statement: q.statement, image: q.image ?? null, reasons: [...base, OX_REASON_UNSURE] };
}

/** 이 부모 설정에서 낼 수 있는 문제 번호 */
export function questionPool(showSensitive: boolean): number[] {
  return oxQuestions.filter((q) => showSensitive || !q.sensitive).map((q) => q.id);
}

export async function loadSettings(gate: Gate): Promise<{ settings: OxSettings; pinHash: string | null; tableMissing: boolean }> {
  const { data, error } = await gate.supabase.from("ox_settings").select("pin_hash, show_sensitive").eq("parent_email", gate.email).maybeSingle();
  if (error) return { settings: { hasPin: false, showSensitive: false }, pinHash: null, tableMissing: true };
  const row = data as { pin_hash: string | null; show_sensitive: boolean } | null;
  return { settings: { hasPin: Boolean(row?.pin_hash), showSensitive: row?.show_sensitive ?? false }, pinHash: row?.pin_hash ?? null, tableMissing: false };
}

export async function saveSettings(gate: Gate, patch: { pin_hash?: string; show_sensitive?: boolean }): Promise<boolean> {
  const { error } = await gate.supabase
    .from("ox_settings")
    .upsert({ parent_email: gate.email, ...patch, updated_at: new Date().toISOString() }, { onConflict: "parent_email" });
  return !error;
}

/** PIN은 해시만 저장한다 (부모 이메일을 소금으로) */
export function hashPin(email: string, pin: string): string {
  return scryptSync(pin, `ox:${email}`, 32).toString("hex");
}

export function checkPin(email: string, pin: string, stored: string | null): boolean {
  if (!stored || !/^\d{4}$/.test(pin)) return false;
  const a = Buffer.from(hashPin(email, pin), "hex");
  const b = Buffer.from(stored, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * 아이 점수: O,X 퀴즈에서 얻은 점수 + 어린이 영어 점수(english) − 쓴 쿠폰.
 * 영어 점수를 읽지 못하면(표가 아직 없음 등) 0으로 본다.
 */
export async function loadBalance(gate: Gate, childId: string): Promise<{ earned: number; english: number; spent: number; balance: number }> {
  const [rounds, coupons, days] = await Promise.all([
    gate.supabase.from("ox_rounds").select("added_points").eq("parent_email", gate.email).eq("child_id", childId).not("finished_at", "is", null),
    gate.supabase.from("ox_coupons").select("cost").eq("parent_email", gate.email).eq("child_id", childId),
    gate.supabase.from("english_days").select("points").eq("parent_email", gate.email).eq("child_id", childId),
  ]);
  const english = ((days.data ?? []) as { points: number }[]).reduce((n, r) => n + r.points, 0);
  const earned = ((rounds.data ?? []) as { added_points: number }[]).reduce((n, r) => n + r.added_points, english);
  const spent = ((coupons.data ?? []) as { cost: number }[]).reduce((n, r) => n + r.cost, 0);
  return { earned, english, spent, balance: earned - spent };
}

export async function loadHistory(gate: Gate, childId: string): Promise<Map<number, SeenInfo>> {
  const { data } = await gate.supabase.from("ox_answers").select("question_id, correct").eq("parent_email", gate.email).eq("child_id", childId);
  const map = new Map<number, SeenInfo>();
  for (const r of (data ?? []) as { question_id: number; correct: boolean }[]) {
    const prev = map.get(r.question_id);
    map.set(r.question_id, { seen: true, everCorrect: Boolean(prev?.everCorrect || r.correct) });
  }
  return map;
}

export async function createRound(gate: Gate, childId: string, size: number, mode: "normal" | "retry", ids: number[]): Promise<OxRoundRow | null> {
  const { data, error } = await gate.supabase
    .from("ox_rounds")
    .insert({ parent_email: gate.email, child_id: childId, size, mode, question_ids: ids })
    .select(ROUND_COLUMNS)
    .single();
  if (error || !data) return null;
  return data as OxRoundRow;
}

export async function getRound(gate: Gate, roundId: string): Promise<OxRoundRow | null> {
  const { data } = await gate.supabase.from("ox_rounds").select(ROUND_COLUMNS).eq("id", roundId).eq("parent_email", gate.email).maybeSingle();
  return (data as OxRoundRow | null) ?? null;
}

export async function roundAnswers(gate: Gate, roundId: string): Promise<OxAnswerRow[]> {
  const { data } = await gate.supabase.from("ox_answers").select(ANSWER_COLUMNS).eq("round_id", roundId).eq("parent_email", gate.email);
  return (data ?? []) as OxAnswerRow[];
}

export async function insertAnswer(
  gate: Gate,
  round: OxRoundRow,
  row: { question_id: number; choice: OxChoice; correct: boolean; reason_text: string | null; reason_kind: "voice" | "choice" | "none" },
): Promise<"ok" | "duplicate" | "error"> {
  const { error } = await gate.supabase.from("ox_answers").insert({ parent_email: gate.email, round_id: round.id, child_id: round.child_id, ...row });
  if (!error) return "ok";
  return error.code === "23505" ? "duplicate" : "error";
}

/** 아직 끝나지 않은 도전만 닫는다. 이미 닫혔으면 false (점수를 두 번 더하지 않게) */
export async function closeRound(gate: Gate, roundId: string, result: { correct: number; score: number; added_points: number }): Promise<boolean> {
  const { data } = await gate.supabase
    .from("ox_rounds")
    .update({ ...result, finished_at: new Date().toISOString() })
    .eq("id", roundId)
    .eq("parent_email", gate.email)
    .is("finished_at", null)
    .select("id");
  return Boolean(data && data.length);
}

export async function insertCoupon(gate: Gate, childId: string, reward: string, cost: number): Promise<boolean> {
  const { error } = await gate.supabase.from("ox_coupons").insert({ parent_email: gate.email, child_id: childId, reward, cost });
  return !error;
}

export type OxCouponRow = { reward: string; cost: number; used_at: string };

export async function listCoupons(gate: Gate, childId: string): Promise<OxCouponRow[]> {
  const { data } = await gate.supabase
    .from("ox_coupons")
    .select("reward, cost, used_at")
    .eq("parent_email", gate.email)
    .eq("child_id", childId)
    .order("used_at", { ascending: false })
    .limit(50);
  return (data ?? []) as OxCouponRow[];
}

export async function recentRounds(gate: Gate, childId: string, limit = 20): Promise<OxRoundRow[]> {
  const { data } = await gate.supabase
    .from("ox_rounds")
    .select(ROUND_COLUMNS)
    .eq("parent_email", gate.email)
    .eq("child_id", childId)
    .not("finished_at", "is", null)
    .order("started_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as OxRoundRow[];
}

export async function answersForRounds(gate: Gate, roundIds: string[]): Promise<OxAnswerRow[]> {
  if (!roundIds.length) return [];
  const { data } = await gate.supabase.from("ox_answers").select(ANSWER_COLUMNS).eq("parent_email", gate.email).in("round_id", roundIds).order("created_at");
  return (data ?? []) as OxAnswerRow[];
}
