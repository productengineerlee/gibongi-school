"use server";

import { revalidatePath } from "next/cache";
import { markAttendFor } from "@/lib/attend/server";
import { checkPassword } from "@/lib/supabase/password";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";
import { addedPoints, findReward, newlyReached, OX_SIZES, pickQuestions, roundScore, type OxChoice } from "@/lib/ox/game";
import {
  answerToChoice,
  checkPin,
  clientQuestion,
  closeRound,
  createRound,
  getRound,
  hashPin,
  insertAnswer,
  insertCoupon,
  loadBalance,
  loadHistory,
  loadSettings,
  questionById,
  questionPool,
  roundAnswers,
  saveSettings,
  type OxClientQuestion,
} from "@/lib/ox/store";

/**
 * O,X 퀴즈 서버 액션. 채점·점수·쿠폰은 모두 여기서 정한다. 화면은 정답을 미리 받지 않는다.
 * 아이가 말한 이유는 AI에 보내지 않고 글자로만 저장한다.
 * 놀이 중에는 revalidatePath를 하지 않는다 (화면이 다시 그려져 결과가 사라지지 않게). 페이지는 열 때마다 새로 읽는다.
 */

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });

export type OxStart = { ok: true; roundId: string; size: number; mode: "normal" | "retry"; questions: OxClientQuestion[] } | Fail;

/** 도전 시작. retryOf가 있으면 그 도전에서 틀린 문제만 다시 푼다 (점수 없음) */
export async function startOxRound(childId: string, size: number, retryOf?: string): Promise<OxStart> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(childId)) return fail("아이를 찾지 못했어요.");
  const child = await getChild(gate, childId);
  if (!child) return fail("아이를 찾지 못했어요.");

  const { settings, tableMissing } = await loadSettings(gate);
  if (tableMissing) return fail("퀴즈 표가 아직 없어요. supabase/tutor/13_ox_quiz.sql을 실행해 주세요.");

  let ids: number[];
  let mode: "normal" | "retry" = "normal";
  if (retryOf) {
    if (!isUuid(retryOf)) return fail("다시 풀 도전을 찾지 못했어요.");
    const prev = await getRound(gate, retryOf);
    if (!prev || prev.child_id !== child.id || !prev.finished_at) return fail("다시 풀 도전을 찾지 못했어요.");
    ids = (await roundAnswers(gate, prev.id)).filter((a) => !a.correct).map((a) => a.question_id);
    if (!ids.length) return fail("틀린 문제가 없어요.");
    mode = "retry";
  } else {
    if (!OX_SIZES.some((s) => s.size === size)) return fail("10, 20, 30문제 중에서 골라 주세요.");
    ids = pickQuestions(questionPool(settings.showSensitive), await loadHistory(gate, child.id), size);
  }

  // 문제가 모자라면 있는 만큼만 낸다. 보너스는 고른 도전 크기로 준다.
  const round = await createRound(gate, child.id, mode === "retry" ? ids.length : size, mode, ids);
  if (!round) return fail("도전을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.");
  const questions = ids.map((id) => questionById(id)).filter((q) => q !== null).map((q) => clientQuestion(q));
  return { ok: true, roundId: round.id, size: round.size, mode, questions };
}

export type OxReveal = { ok: true; correct: boolean; answer: OxChoice; explain: string; source: { title: string; url: string } } | Fail;

const REASON_MAX = 300;

/** 답 하나 채점. 이유(말한 글자 또는 고른 보기)를 함께 저장한다 */
export async function answerOx(roundId: string, questionId: number, choice: string, reasonText: string, reasonKind: string): Promise<OxReveal> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(roundId)) return fail("도전을 찾지 못했어요.");
  if (choice !== "O" && choice !== "X" && choice !== "T") return fail("O, X, 세모 중 하나를 골라 주세요.");
  const kind = reasonKind === "voice" || reasonKind === "choice" ? reasonKind : "none";
  const reason = reasonText.trim().replace(/\s+/g, " ").slice(0, REASON_MAX) || null;
  if (kind !== "none" && !reason) return fail("이유를 말하거나 골라 주세요.");

  const round = await getRound(gate, roundId);
  if (!round || round.finished_at) return fail("이미 끝난 도전이에요.");
  if (!round.question_ids.includes(questionId)) return fail("이 도전의 문제가 아니에요.");
  const q = questionById(questionId);
  if (!q) return fail("문제를 찾지 못했어요.");

  const answer = answerToChoice(q.answer);
  const correct = choice === answer;
  const saved = await insertAnswer(gate, round, { question_id: questionId, choice, correct, reason_text: reason, reason_kind: kind });
  if (saved === "error") return fail("답을 저장하지 못했어요. 다시 눌러 주세요.");
  if (saved === "duplicate") {
    // 두 번 눌렀을 때: 처음 낸 답으로 정답을 보여 준다
    const first = (await roundAnswers(gate, round.id)).find((a) => a.question_id === questionId);
    return { ok: true, correct: first?.correct ?? correct, answer, explain: q.explain, source: q.source };
  }
  return { ok: true, correct, answer, explain: q.explain, source: q.source };
}

export type OxFinish =
  | {
      ok: true;
      roundId: string;
      mode: "normal" | "retry";
      total: number;
      correct: number;
      score: number;
      added: number;
      balance: number;
      reached: { key: string; label: string; cost: number }[];
      wrong: number;
    }
  | Fail;

/** 도전 끝: 서버가 맞힌 수를 세어 점수를 매기고, 누적 점수에 한 번만 더한다 */
export async function finishOxRound(roundId: string): Promise<OxFinish> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(roundId)) return fail("도전을 찾지 못했어요.");
  const round = await getRound(gate, roundId);
  if (!round) return fail("도전을 찾지 못했어요.");

  const answers = (await roundAnswers(gate, round.id)).filter((a) => round.question_ids.includes(a.question_id));
  if (answers.length < round.question_ids.length) return fail("아직 안 푼 문제가 있어요.");
  const total = round.question_ids.length;
  const correct = answers.filter((a) => a.correct).length;
  const score = roundScore(correct, total);
  const added = round.mode === "retry" ? 0 : addedPoints(score, round.size);

  const before = (await loadBalance(gate, round.child_id)).balance;
  // 이미 닫힌 도전이면(두 번 누름) 점수를 다시 더하지 않는다
  const closedNow = !round.finished_at && (await closeRound(gate, round.id, { correct, score, added_points: added }));
  if (closedNow) await markAttendFor(gate, round.child_id);
  const balance = closedNow ? before + added : before;
  return {
    ok: true,
    roundId: round.id,
    mode: round.mode,
    total,
    correct,
    score,
    added: closedNow ? added : round.added_points,
    balance,
    reached: closedNow ? newlyReached(before, balance).map((r) => ({ key: r.key, label: r.label, cost: r.cost })) : [],
    wrong: total - correct,
  };
}

export type OxCouponResult = { ok: true; balance: number; label: string } | Fail;

/** 쿠폰 쓰기: 부모님 PIN이 맞고 점수가 충분하면 점수를 깎고 기록한다 */
export async function spendOxCoupon(childId: string, rewardKey: string, pin: string): Promise<OxCouponResult> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  const child = isUuid(childId) ? await getChild(gate, childId) : null;
  if (!child) return fail("아이를 찾지 못했어요.");
  const reward = findReward(rewardKey);
  if (!reward) return fail("보상을 찾지 못했어요.");

  const { settings, pinHash } = await loadSettings(gate);
  if (!settings.hasPin) return fail("부모님 화면에서 PIN을 먼저 정해 주세요.");
  if (!checkPin(gate.email, pin.trim(), pinHash)) return fail("PIN이 맞지 않아요.");

  const { balance } = await loadBalance(gate, child.id);
  if (balance < reward.cost) return fail(`점수가 ${reward.cost - balance}점 모자라요.`);
  if (!(await insertCoupon(gate, child.id, reward.key, reward.cost))) return fail("쿠폰을 쓰지 못했어요. 잠시 뒤에 다시 해 주세요.");
  return { ok: true, balance: balance - reward.cost, label: reward.label };
}

export type OxFormState = { error: string | null; saved?: boolean };

/**
 * 부모 화면: 쿠폰 PIN 정하기 (숫자 4자리).
 * 처음에는 계정 비밀번호, 바꿀 때는 지금 PIN이나 계정 비밀번호가 맞아야 한다 (아이가 로그인된 기기에서 정하지 못하게).
 */
export async function setOxPin(_prev: OxFormState, form: FormData): Promise<OxFormState> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };
  const pin = String(form.get("pin") ?? "").trim();
  const again = String(form.get("pin2") ?? "").trim();
  if (!/^\d{4}$/.test(pin)) return { error: "PIN은 숫자 4자리로 정해 주세요." };
  if (pin !== again) return { error: "두 번 적은 PIN이 서로 달라요." };

  const { pinHash, tableMissing } = await loadSettings(gate);
  // 읽지 못했을 때 PIN이 없는 것으로 보고 바꾸지 않게 멈춘다.
  if (tableMissing) return { error: "지금은 PIN을 확인하지 못했어요. 잠시 뒤에 다시 해 주세요." };
  const password = String(form.get("password") ?? "");
  if (password) {
    const check = await checkPassword(gate.email, password);
    if (check === "wrong") return { error: "계정 비밀번호가 맞지 않아요." };
    if (check === "limited") return { error: "너무 여러 번 시도했어요. 잠시 뒤에 다시 해 주세요." };
    if (check !== "ok") return { error: "비밀번호를 확인하지 못했어요. 잠시 뒤에 다시 해 주세요." };
  } else if (!pinHash) return { error: "계정 비밀번호를 넣어 주세요." };
  else if (!checkPin(gate.email, String(form.get("current") ?? "").trim(), pinHash)) return { error: "지금 PIN이 맞지 않아요." };
  if (!(await saveSettings(gate, { pin_hash: hashPin(gate.email, pin) }))) return { error: "저장하지 못했어요. SQL 13을 실행했는지 확인해 주세요." };
  revalidatePath("/ox", "layout");
  return { error: null, saved: true };
}

/** 부모 화면: 무서운 주제 문제(귀신·죽음 등) 보이기 */
export async function setOxSensitive(_prev: OxFormState, form: FormData): Promise<OxFormState> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };
  const on = form.get("show_sensitive") === "on";
  if (!(await saveSettings(gate, { show_sensitive: on }))) return { error: "저장하지 못했어요. SQL 13을 실행했는지 확인해 주세요." };
  revalidatePath("/ox", "layout");
  return { error: null, saved: true };
}
