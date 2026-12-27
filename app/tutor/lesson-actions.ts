"use server";

import { revalidatePath } from "next/cache";
import { markAttendFor } from "@/lib/attend/server";
import {
  afterBonus,
  beatLine,
  CHALLENGE_BYE,
  challengeBeats,
  closingAt,
  freshState,
  isScriptKind,
  isItemBeat,
  judgeBeat,
  lessonBeats,
  nextState,
  practiceBeats,
  PRACTICE_BYE,
  triesKey,
  type Beat,
  type BeatInput,
  type DoubtPart,
  type LessonState,
  type OutcomeResult,
  type PlayKind,
} from "@/lib/tutor/lesson";
import {
  approvedScript,
  scriptVersion,
  endSession,
  ensureSession,
  getLesson,
  insertItems,
  LESSON_COLUMNS,
  lessonItems,
  lessonScript,
  loadMastery,
  openLesson,
  saveItemAnswer,
  stopOpenLessons,
  solvedChallenges,
  stopPreviewLessons,
  tickSession,
  todayView,
  updateMastery,
  type LessonRow,
} from "@/lib/tutor/lesson-store";
import type { LessonKind } from "@/lib/tutor/progression";
import {
  applyLesson,
  applyReview,
  applyVerify,
  attempt,
  buildItem,
  isThinkTemplate,
  itemView,
  lessonOutcome,
  nextQuizSpec,
  outcomeLine,
  WARMUP_IN_LESSON,
  WARMUP_IN_PRACTICE,
  warmupSpecs,
  type ItemRow,
  type ItemSpec,
  type ItemView,
} from "@/lib/tutor/quiz";
import { hasBank } from "@/lib/tutor/items";
import { bonusCount, CHALLENGE_DAY_SIZE, challengeOutcome, challengeSpecs } from "@/lib/tutor/challenge";
import { hasChallenge } from "@/lib/tutor/challenge-items";
import { isScriptObjective, type Script } from "@/lib/tutor/script";
import { isAdmin } from "@/lib/tutor/script-store";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";
import { chatReply, CHILD_DAILY_CALLS, tailorHint } from "@/lib/tutor/chat-ai";
import { hasMasked, maskChild, worryIn } from "@/lib/tutor/guard";
import { objectiveById } from "@/lib/tutor/curriculum";
import { callName } from "@/lib/tutor/children";
import {
  calmMood,
  DEFAULT_STUCK,
  DEFAULT_TIRED,
  moodAction,
  noteMood,
  PAUSE_BYE,
  REST_ASK,
  REST_MORE,
  SLEEPY_BYE,
  SLEEPY_LEAD,
  SLEEPY_PRACTICE_BYE,
  STOP_LEAD,
  TIME_UP,
  type EndReason,
  type MoodSignal,
} from "@/lib/tutor/feelings";

/**
 * 수업 서버 액션. 오늘 할 것은 서버가 정하고(진도 엔진: 수업, 또는 수업이 없는 날의 복습 놀이),
 * 아이 답의 판정·힌트 단계·진행 위치·생각 기록·학습목표 갱신도 서버가 한다.
 * 화면은 단계 목록(beats)과 서버가 돌려준 말·위치·지금 문제(정답 없음)만 따른다.
 * 하루 수업 시간과 지친 신호(lib/tutor/feelings.ts)도 서버가 본다: 시간이 되거나 그만하기로 하면
 * 맞힐 수 있는 마무리 문제로 끝내고, 하던 자리는 남겨 두었다가 다음에 이어 한다.
 * 도전 문제(lib/tutor/challenge.ts)는 퀴즈를 빠르게 통과한 수업 끝의 보너스와, 선행 상한에 닿은 날의 도전 놀이로 낸다.
 * 도전 문제는 학습목표 상태를 바꾸지 않고, 맞힌 수만큼 도전 도장을 준다 (기록·보고서에만 쓴다).
 */

type Gate = Extract<Awaited<ReturnType<typeof getParent>>, { ok: true }>;

export type LessonStart =
  | {
      ok: true;
      lessonId: string;
      objectiveId: string;
      title: string;
      kind: PlayKind;
      beats: Beat[];
      at: number;
      part: DoubtPart | null;
      /** 문제 칸에 있으면 지금 문제 (정답 없음) */
      item: ItemView | null;
      preview: boolean;
      /** 끝 인사 */
      bye: string;
      /** 쉬기를 제안하는 말 ('그만할래'를 눌렀을 때) */
      tired: string;
      /** 지난번에 멈춘 수업을 이어 하는지 */
      resumed: boolean;
    }
  | { ok: false; error: string; reason?: StartFail };

type StartFail = "no_script" | "not_ready" | "time_up";

export type StepReply =
  | {
      ok: true;
      result: OutcomeResult;
      line: string;
      at: number;
      part: DoubtPart | null;
      item: ItemView | null;
      done: boolean;
      /** 끝났을 때 별 (1~3) */
      stars: number | null;
      /** 끝났을 때 오늘 목표를 해냈는지 (복습 놀이·퀴즈 없는 수업은 null) */
      passed: boolean | null;
      /** 쉬기를 물어봤다 (화면은 '조금 더 할래'·'그만할래'를 보인다) */
      rest: boolean;
      /** 끝났지만 하던 수업은 다음에 이어 한다 */
      paused: boolean;
      /** 끝 인사를 바꿀 때 (시간이 됨·그만함) */
      bye: string | null;
      /** 끝났을 때 도전 도장 수 (도전 문제를 풀지 않았으면 null) */
      stamps: number | null;
    }
  | { ok: false; error: string; at?: number; part?: DoubtPart | null; item?: ItemView | null };

const fail = (error: string, reason?: StartFail): LessonStart => ({ ok: false, error, reason });

type LessonShape = Pick<LessonRow, "kind" | "objective_id" | "seed"> & { state: Pick<LessonState, "warmup" | "quiz" | "bonus"> };

/** 수업 줄의 단계 목록 (시작할 때 정한 문제 칸 여부로 늘 같게 펼친다) */
function beatsOf(lesson: LessonShape, script: Script | null): Beat[] {
  if (lesson.kind === "challenge") return challengeBeats();
  if (!isScriptKind(lesson.kind) || !script) return practiceBeats();
  return lessonBeats(script, lesson.kind, { warmup: Boolean(lesson.state.warmup), quiz: Boolean(lesson.state.quiz), bonus: Boolean(lesson.state.bonus) });
}

/** 진행 표시(phase): 문제 칸은 문제 번호·힌트 단계까지 넣어, 같은 자리에서 한 번만 바뀌게 한다 */
function phaseOf(beats: Beat[], state: LessonState): string {
  const b = beats[state.at];
  if (!b) return "done";
  const here = isItemBeat(b) && state.item ? `${b.key}#${state.item.idx}.${state.item.hint}` : b.key;
  return state.rest ? `${here}!rest` : here;
}

/**
 * 일찍 마무리: 마무리 문제(맞힐 수 있는 쉬운 문제)로 건너뛰고, 지금 자리는 다음에 이어 하도록 남긴다.
 * 복습 놀이처럼 마무리 단계가 없으면 바로 끝낸다. 이미 마무리 중이면 그대로 둔다.
 */
function wrapUp(beats: Beat[], state: LessonState, reason: EndReason): { state: LessonState; lead: string } {
  const closing = closingAt(beats);
  const lead = reason === "time" ? SLEEPY_LEAD : STOP_LEAD;
  const base: LessonState = { ...state, rest: false, endReason: reason };
  if (closing < 0) return { state: { ...base, at: beats.length, part: null, item: null }, lead: "" };
  if (state.at >= closing || state.resume) return { state: base, lead: "" };
  return {
    state: { ...base, at: closing, part: null, item: null, resume: { at: state.at, part: state.part, item: state.item ?? null } },
    lead,
  };
}

/** 끝 인사: 일찍 마무리했으면 바꾼다 (null이면 대본 그대로) */
function byeFor(kind: PlayKind, state: LessonState, paused: boolean): string | null {
  if (!state.endReason) return null;
  if (!isScriptKind(kind)) return state.endReason === "time" ? SLEEPY_PRACTICE_BYE : PRACTICE_BYE;
  if (!paused) return null;
  return state.endReason === "time" ? SLEEPY_BYE : PAUSE_BYE;
}

/** 화면이 보내는 단계 열쇠 */
const stepKey = (b: Beat, item: { idx: number } | null | undefined) => (isItemBeat(b) ? `${b.key}#${item?.idx ?? -1}` : b.key);

/**
 * at부터 보며, 문제 칸이면 그 칸의 다음 문제를 고른다 (수업 시작 문제·도전 문제는 미리 넣어 둔 것, 퀴즈는 지금 만든다).
 * 낼 문제가 없는 칸은 건너뛴다 (보너스를 하지 않기로 했으면 도전 문제 칸도).
 */
function enter(beats: Beat[], at: number, rows: ItemRow[], lesson: LessonShape): { at: number; item: ItemSpec | null } {
  let i = at;
  while (i < beats.length && isItemBeat(beats[i])) {
    const b = beats[i];
    let spec: ItemSpec | null = null;
    if (b.kind === "items") spec = rows.find((r) => (r.purpose === "review" || r.purpose === "verify") && !r.verdict) ?? null;
    else if (b.kind === "bonus") spec = rows.find((r) => r.purpose === "challenge" && !r.verdict) ?? null;
    else if (isScriptKind(lesson.kind)) {
      spec = rows.find((r) => (r.purpose === "quiz" || r.purpose === "retry") && !r.verdict) ?? nextQuizSpec(lesson.kind, lesson.objective_id, rows, lesson.seed);
    }
    if (spec) return { at: i, item: spec };
    i += 1;
  }
  return { at: i, item: null };
}

function rowOf(rows: ItemRow[], idx: number | undefined): ItemRow | null {
  return idx === undefined ? null : (rows.find((r) => r.idx === idx) ?? null);
}

const blank = (s: ItemSpec): ItemRow => ({ ...s, given: null, seconds: null, countedOneByOne: false, hintLevel: 0, verdict: null, misconceptionId: null });

async function createLesson(
  gate: Gate,
  childId: string,
  o: { objectiveId: string; kind: PlayKind; script: { id: string; version: number; content: Script } | null; preview: boolean; warmup: (seed: number) => ItemSpec[] },
): Promise<LessonRow | null> {
  const seed = Math.floor(Math.random() * 2_000_000) + 1;
  const specs = o.warmup(seed);
  const quiz = isScriptKind(o.kind) && hasBank(o.objectiveId);
  const state = freshState(o.preview, { warmup: specs.length > 0, quiz, bonus: quiz && hasChallenge(o.objectiveId) });
  const shape: LessonShape = { kind: o.kind, objective_id: o.objectiveId, seed, state };
  const beats = beatsOf(shape, o.script?.content ?? null);
  // 첫 단계가 문제 칸이면 첫 문제를 정해 둔다
  const first = enter(beats, 0, specs.map(blank), shape);
  state.at = first.at;
  state.item = first.item ? { idx: first.item.idx, hint: 0 } : null;
  const sessionId = o.preview ? null : await ensureSession(gate, childId);
  const { data, error } = await gate.supabase
    .from("tutor_lessons")
    .insert({
      child_id: childId,
      session_id: sessionId,
      objective_id: o.objectiveId,
      script_id: o.script?.id ?? null,
      script_version: o.script?.version ?? null,
      kind: o.kind,
      seed,
      state,
      phase: phaseOf(beats, state),
    })
    .select(LESSON_COLUMNS)
    .single();
  if (error || !data) return null;
  const lesson = data as LessonRow;
  if (!(await insertItems(gate, lesson.id, specs))) return null;
  return lesson;
}

/**
 * 수업(또는 복습 놀이) 시작·이어 하기.
 * previewObjective: 관리자 미리보기 (진도와 상관없이 그 목표의 승인된 대본. 기록은 미리보기로 표시하고 진도·보고서에 쓰지 않는다)
 * previewVersion: 미리보기에서 승인 대신 그 버전(초안도)으로 — 승인 전에 수업으로 해 보기
 */
export async function startLesson(childId: string, previewObjective?: string, previewVersion?: number): Promise<LessonStart> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(childId)) return fail("아이를 찾지 못했어요.");
  const child = await getChild(gate, childId);
  if (!child) return fail("아이를 찾지 못했어요.");

  let lesson: LessonRow | null = null;
  let script: Script | null = null;
  let resumed = false;

  if (previewObjective) {
    if (!isScriptObjective(previewObjective)) return fail("대본 차시가 아니에요.");
    if (!(await isAdmin(gate))) return fail("미리보기는 관리자만 할 수 있어요.");
    const s = previewVersion ? await scriptVersion(gate, previewObjective, previewVersion) : await approvedScript(gate, previewObjective);
    if (!s) return fail(previewVersion ? `이 차시의 v${previewVersion} 대본이 없어요.` : "이 차시의 승인된 대본이 없어요.", "no_script");
    script = await lessonScript(gate, s.id);
    if (!script) return fail("수업 대본을 읽지 못했어요.");
    await stopPreviewLessons(gate, child.id);
    lesson = await createLesson(gate, child.id, { objectiveId: previewObjective, kind: "normal", script: { ...s, content: script }, preview: true, warmup: () => [] });
  } else {
    const today = await todayView(gate, child);
    if (!today.ok) return fail("수업 표가 아직 없어요. supabase/tutor/04_stage6_lessons.sql을 실행해 주세요.");
    const plan = today.plan;
    if (plan.kind === "needs_diagnosis") return fail("먼저 숫자 놀이를 해요.", "not_ready");
    if (today.minutesLeft <= 0) return fail(TIME_UP, "time_up");
    const { map } = await loadMastery(gate, child.id);

    if (plan.kind === "lesson" && today.script) {
      script = await lessonScript(gate, today.script.id);
      if (!script) return fail("수업 대본을 읽지 못했어요.");
      lesson = await openLesson(gate, child.id, { objectiveId: plan.objectiveId, scriptId: today.script.id });
      resumed = Boolean(lesson);
      if (!lesson) {
        await stopOpenLessons(gate, child.id);
        lesson = await createLesson(gate, child.id, {
          objectiveId: plan.objectiveId,
          kind: plan.lessonKind,
          script: { ...today.script, content: script },
          preview: false,
          warmup: (seed) => warmupSpecs(plan.verify, plan.reviews, map, seed, WARMUP_IN_LESSON),
        });
      }
    } else if (today.practiceItems > 0) {
      lesson = await openLesson(gate, child.id, "practice");
      resumed = Boolean(lesson);
      if (!lesson) {
        await stopOpenLessons(gate, child.id);
        const first = warmupSpecs(plan.verify, plan.reviews, map, 1, WARMUP_IN_PRACTICE)[0];
        lesson = await createLesson(gate, child.id, {
          objectiveId: first.objectiveId,
          kind: "practice",
          script: null,
          preview: false,
          warmup: (seed) => warmupSpecs(plan.verify, plan.reviews, map, seed, WARMUP_IN_PRACTICE),
        });
      }
    } else if (today.challenge) {
      const day = today.challenge;
      lesson = await openLesson(gate, child.id, "challenge");
      resumed = Boolean(lesson);
      if (!lesson) {
        await stopOpenLessons(gate, child.id);
        const solved = await solvedChallenges(gate, child.id);
        lesson = await createLesson(gate, child.id, {
          objectiveId: day.objectiveIds[0],
          kind: "challenge",
          script: null,
          preview: false,
          warmup: (seed) => challengeSpecs(day.objectiveIds, CHALLENGE_DAY_SIZE, 0, seed, solved),
        });
        if (!lesson) return fail("도전 놀이를 준비하지 못했어요. supabase/tutor/12_stage9-8_challenge.sql을 실행했는지 확인해 주세요.");
      }
    } else if (plan.kind === "lesson") {
      return fail("자룡이가 다음 수업을 준비하고 있어! 조금만 기다려 줘.", "no_script");
    } else {
      return fail("오늘은 할 놀이를 다 했어! 내일 또 만나!", "not_ready");
    }
  }
  if (!lesson) return fail("수업을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.");
  // 들어온 때부터 하루 시간을 잰다 (들어오기 전 시간은 더하지 않는다)
  if (!previewObjective) await tickSession(gate, child.id, new Date(), false);

  const beats = beatsOf(lesson, script);
  const state: LessonState = { ...freshState(), ...lesson.state };
  const rows = beats.some(isItemBeat) ? await lessonItems(gate, lesson.id) : [];
  const row = rowOf(rows, state.item?.idx);

  return {
    ok: true,
    lessonId: lesson.id,
    objectiveId: lesson.objective_id,
    title: script?.title ?? (lesson.kind === "challenge" ? "도전 놀이" : "복습 놀이"),
    kind: lesson.kind,
    beats,
    at: Math.min(state.at ?? 0, beats.length),
    part: state.part ?? null,
    item: row && beats[state.at] && isItemBeat(beats[state.at]) ? itemView(row) : null,
    preview: Boolean(state.preview),
    bye: script?.closing.bye ?? (lesson.kind === "challenge" ? CHALLENGE_BYE : PRACTICE_BYE),
    tired: script?.feelings.tired ?? DEFAULT_TIRED,
    resumed: resumed && (state.at ?? 0) > 0,
  };
}

/**
 * 한 단계 진행: 아이 답(또는 '다음')을 판정하고, 기록하고, 다음 위치(문제 칸이면 다음 문제)를 돌려준다.
 * at·key가 서버 위치와 다르면(두 번 누름, 다른 기기) 서버 위치를 돌려주고 아무것도 바꾸지 않는다.
 */
export async function lessonStep(lessonId: string, at: number, key: string, input: BeatInput): Promise<StepReply> {
  const gate = await getParent();
  if (!gate.ok) return { ok: false, error: "로그인이 필요해요." };
  if (!isUuid(lessonId) || !Number.isInteger(at)) return { ok: false, error: "수업을 찾지 못했어요." };

  const lesson = await getLesson(gate, lessonId);
  if (!lesson) return { ok: false, error: "수업을 찾지 못했어요." };
  // 아이가 답을 기다리는 동안이라, 서로 상관없는 읽기는 한꺼번에 한다
  const [child, loadedScript, storedItems] = await Promise.all([
    getChild(gate, lesson.child_id),
    isScriptKind(lesson.kind) && lesson.script_id ? lessonScript(gate, lesson.script_id) : null,
    lessonItems(gate, lesson.id),
  ]);
  if (!child) return { ok: false, error: "수업을 찾지 못했어요." };
  if (lesson.status !== "in_progress") return finishedReply(at);
  let script: Script | null = null;
  if (isScriptKind(lesson.kind)) {
    script = loadedScript;
    if (!script) return { ok: false, error: "수업 대본이 바뀌었어요. 처음 화면에서 다시 시작해 주세요." };
  }

  const beats = beatsOf(lesson, script);
  const loaded: LessonState = { ...freshState(), ...lesson.state };
  // 쉬기를 물어본 뒤 답 대신 문제를 풀면 '조금 더 할래'로 본다
  const state: LessonState = loaded.rest ? { ...loaded, rest: false, mood: { ...(loaded.mood ?? calmMood()), restOffered: true } } : loaded;
  const beat = beats[state.at];
  const rows = beats.some(isItemBeat) ? storedItems : [];
  const staleReply = (s: LessonState, list: ItemRow[]): StepReply => {
    const r = rowOf(list, s.item?.idx);
    return { ok: false, error: "stale", at: s.at, part: s.part, item: r && beats[s.at] && isItemBeat(beats[s.at]) ? itemView(r) : null };
  };
  if (!beat || state.at !== at || stepKey(beat, state.item) !== key) return staleReply(state, rows);

  const clean: BeatInput = {
    given: input.given === null ? null : String(input.given).slice(0, 80),
    seconds: Math.max(0, Math.min(3600, Number(input.seconds) || 0)),
    taps: input.taps === undefined ? undefined : Math.max(0, Math.min(99, Math.floor(Number(input.taps) || 0))),
  };
  const now = new Date();
  const lessonKind = lesson.kind as LessonKind;
  const tries = state.tries[triesKey(beat, state.part)] ?? 0;
  const part = state.part ?? "claim";

  let result: OutcomeResult;
  let line: string;
  let next: LessonState;
  let newRows = rows;
  /** 이번에 답한 문제 (끝났으면 finished) */
  let answered: { row: ItemRow; hint: number; misconceptionId: string | null; countedOneByOne: boolean; finished: ItemRow | null } | null = null;
  let scriptTrace: ReturnType<typeof judgeBeat>["trace"] = null;
  let quizFinished = false;
  /** 지친 신호로 볼 답 (듣기·다음은 없음) */
  let signal: MoodSignal | null = null;

  if (isItemBeat(beat)) {
    const row = rowOf(rows, state.item?.idx);
    if (!row || !state.item) return staleReply(state, rows);
    const item = buildItem(row);
    const counted = item.scene?.kind === "objects" && (clean.taps ?? 0) >= 2;
    const att = attempt(item, row.purpose, row.idx, state.item.hint, { given: clean.given, seconds: clean.seconds, countedOneByOne: counted });
    const misconceptionId = row.misconceptionId ?? att.misconceptionId;
    line = att.line;
    result = att.correct ? "right" : att.done ? "shown" : "not_yet";
    // 퀴즈 계산 문제에서 답을 냈는데 아직이면, 서버가 정한 다음 힌트를 AI가 아이 답에 맞게 바꿔 말한다 (안 되면 대본 힌트)
    let guess = state.item.guess ?? null;
    if (!att.done && clean.given !== null && (row.purpose === "quiz" || row.purpose === "retry") && item.target === "calc") {
      const ai = await tailorHint(gate, {
        childId: child.id,
        objective: objectiveById(row.objectiveId),
        question: item.say,
        scene: item.scene ? JSON.stringify(item.scene).slice(0, 300) : "없음",
        choices: item.choices,
        answer: item.answer,
        given: clean.given,
        level: att.hint,
        baseHint: att.line,
      });
      if (ai) {
        line = ai.line;
        guess = ai.misconceptionId ?? guess;
      }
    }
    signal = { finished: att.done, solved: att.correct, answered: clean.given !== null, seconds: clean.seconds };
    if (!att.done) {
      answered = { row, hint: att.hint, misconceptionId, countedOneByOne: counted, finished: null };
      next = { ...state, item: { idx: row.idx, hint: att.hint, guess } };
    } else {
      const finished: ItemRow = { ...row, given: clean.given, seconds: clean.seconds, countedOneByOne: counted, hintLevel: att.hint, verdict: att.verdict, misconceptionId };
      answered = { row, hint: att.hint, misconceptionId, countedOneByOne: counted, finished };
      newRows = rows.map((r) => (r.idx === row.idx ? finished : r));
      next = { ...state, item: null };
      // 같은 칸에 다음 문제가 없으면 다음 단계로
      const entered = enter(beats, state.at, newRows, lesson);
      if (entered.at !== state.at || !entered.item) {
        next.at = state.at + 1;
        next.part = null;
        if (beat.kind === "quiz") {
          quizFinished = true;
          next.outcome = lessonOutcome(lessonKind, newRows, state.sound ?? 0);
          next.bonusCount = state.bonus && !state.preview ? bonusCount(lesson.objective_id, next.outcome, newRows) : state.bonus ? 1 : 0;
          line = `${line} ${outcomeLine(next.outcome)}`;
        } else if (beat.kind === "bonus") {
          next.challenge = challengeOutcome(newRows);
          line = `${line} ${next.challenge.line}`;
        }
      }
    }
  } else {
    const outcome = judgeBeat(beat, clean, tries, part);
    result = outcome.result;
    line = outcome.line;
    scriptTrace = outcome.trace;
    next = nextState(state, beat, outcome);
    if (result === "right" || result === "not_yet" || result === "shown") {
      signal = { finished: outcome.advance, solved: result === "right", answered: clean.given !== null, seconds: clean.seconds };
    }
    if (outcome.trace?.sound === true && (beat.kind === "think" || (beat.kind === "doubt" && part === "claim"))) next.sound = (state.sound ?? 0) + 1;
    // 도전하기로 했으면 도전 문제를 지금 정해 넣는다 (넣지 못하면 도전 문제 칸을 건너뛴다)
    if (beat.kind === "bonus_ask" && result === "right") {
      const specs = challengeSpecs([lesson.objective_id], Math.max(1, state.bonusCount ?? 0), rows.length, lesson.seed, await solvedChallenges(gate, child.id));
      if (specs.length && (await insertItems(gate, lesson.id, specs))) newRows = [...rows, ...specs.map(blank)];
      else line = "도전 문제를 준비하지 못했어. 다음에 같이 도전하자!";
    }
  }

  // 보너스를 줄 만큼 빠르게 통과하지 않았으면 '도전해 볼래?'를 묻지 않고 건너뛴다
  if (beats[next.at]?.kind === "bonus_ask" && !((next.bonusCount ?? 0) > 0)) {
    next.at = afterBonus(beats, next.at);
    next.part = null;
  }

  // 지금(또는 다음) 단계가 문제 칸이면 다음 문제를 정한다. 퀴즈 문제는 지금 만들어 넣는다.
  let toInsert: ItemSpec[] = [];
  if (next.at < beats.length && isItemBeat(beats[next.at]) && !next.item) {
    const entered = enter(beats, next.at, newRows, lesson);
    next.at = entered.at;
    next.part = null;
    if (entered.item) {
      next.item = { idx: entered.item.idx, hint: 0 };
      if (!newRows.some((r) => r.idx === entered.item!.idx)) {
        toInsert = [entered.item];
        newRows = [...newRows, blank(entered.item)];
      }
    }
  }

  // 지친 신호와 하루 시간: 문제(단계)를 마친 자리에서만 마무리로 건너뛴다
  const moodBefore = state.mood ?? calmMood();
  const moodAfter = signal ? noteMood(moodBefore, signal) : moodBefore;
  next.mood = moodAfter;
  let rest = false;
  const used = state.preview ? 0 : await tickSession(gate, child.id, now);
  const timeUp = !state.preview && used >= child.daily_minutes * 60;
  const boundary = next.at !== state.at || Boolean(answered?.finished);
  if (next.at < beats.length) {
    const act = moodAction(moodBefore, moodAfter);
    if (timeUp && boundary) {
      const w = wrapUp(beats, next, "time");
      next = w.state;
      if (w.lead) line = `${line} ${w.lead}`;
    } else if (act === "rest" && beats[next.at].kind !== "closing" && !next.resume) {
      rest = true;
      next = { ...next, rest: true, mood: { ...moodAfter, restOffered: true } };
      line = `${line} ${script?.feelings.tired ?? DEFAULT_TIRED} ${REST_ASK}`;
    } else if (act === "stuck" && next.item) {
      line = `${line} ${script?.feelings.stuck ?? DEFAULT_STUCK}`;
    }
  }

  const done = next.at >= beats.length;
  // 일찍 마무리한 수업은 끝나도 닫지 않고, 남겨 둔 자리로 돌려 두었다가 다음에 이어 한다 (미리보기는 그냥 닫는다)
  const paused = done && Boolean(next.resume) && !state.preview;
  const saved: LessonState = paused ? { ...next, ...next.resume!, resume: null, rest: false, endReason: null, mood: calmMood() } : next;
  const outcome = next.outcome ?? null;
  const challenge = next.challenge ?? null;
  const finalResult = resultOf(lesson.kind, newRows, done, outcome, challenge);
  const status = !isScriptKind(lesson.kind) ? "passed" : outcome ? (outcome.passed ? "passed" : "not_passed") : "stopped";

  // 진행 위치 저장: 같은 위치·같은 문제·같은 힌트 단계에서 한 번만 (동시에 두 번 오면 하나만 바뀐다)
  const { data: updated, error } = await gate.supabase
    .from("tutor_lessons")
    .update({
      state: saved,
      phase: phaseOf(beats, saved),
      ...(quizFinished || (done && !paused) ? { result: finalResult } : {}),
      ...(done && !paused ? { status, finished_at: now.toISOString() } : {}),
    })
    .eq("id", lesson.id)
    .eq("status", "in_progress")
    .eq("phase", lesson.phase)
    .select("id");
  if (error) return { ok: false, error: "기록을 저장하지 못했어요." };
  if (!updated?.length) {
    const fresh = await getLesson(gate, lesson.id);
    return staleReply(fresh ? { ...freshState(), ...fresh.state } : state, await lessonItems(gate, lesson.id));
  }

  // 여기부터는 서로 다른 줄에 쓰므로 한꺼번에 보내고, 돌려주기 전에 모두 기다린다
  const writes: PromiseLike<unknown>[] = [];
  if (toInsert.length) writes.push(insertItems(gate, lesson.id, toInsert));
  if (answered) {
    writes.push(saveItemAnswer(gate, lesson.id, answered.row.idx, {
      given: clean.given,
      seconds: clean.seconds,
      countedOneByOne: answered.countedOneByOne,
      hintLevel: answered.hint,
      verdict: answered.finished?.verdict ?? null,
      misconceptionId: answered.misconceptionId,
      done: Boolean(answered.finished),
    }));
  }

  const finished = answered?.finished ?? null;
  if (!state.preview) {
    // 생각 기록
    if (scriptTrace) {
      writes.push(gate.supabase.from("tutor_traces").insert({
        child_id: lesson.child_id,
        lesson_id: lesson.id,
        objective_id: lesson.objective_id,
        kind: scriptTrace.kind,
        action: { beat: beat.key, part: beat.kind === "doubt" ? part : undefined, given: clean.given, seconds: Math.round(clean.seconds * 10) / 10, taps: clean.taps, tries, result },
        chosen: scriptTrace.chosen,
        sound: scriptTrace.sound,
        ladder_level: scriptTrace.ladderLevel,
      }));
    }
    if (finished) {
      const think = isThinkTemplate(finished.templateId);
      writes.push(gate.supabase.from("tutor_traces").insert({
        child_id: lesson.child_id,
        lesson_id: lesson.id,
        objective_id: finished.objectiveId,
        item_idx: finished.idx,
        kind: finished.purpose === "quiz" || finished.purpose === "retry" ? "quiz" : finished.purpose === "challenge" ? "challenge" : "probe",
        action: {
          purpose: finished.purpose,
          template: finished.templateId,
          level: finished.level,
          given: clean.given,
          seconds: Math.round(clean.seconds * 10) / 10,
          hint: finished.hintLevel,
          verdict: finished.verdict,
          // AI가 추정한 원인 (확정 아님, 학습목표 상태에는 쓰지 않는다)
          aiGuess: state.item?.guess ?? null,
        },
        chosen: clean.given,
        sound: think ? finished.verdict !== "wrong" : null,
        ladder_level: think ? 1 : null,
        misconception_id: finished.misconceptionId,
      }));

      // 학습목표 갱신: 빠른 확인은 문제마다, 복습은 그 목표의 2문제를 마쳤을 때
      if (finished.purpose === "verify") {
        writes.push(updateMastery(gate, lesson.child_id, (map) => applyVerify(map, finished, now)));
      } else if (finished.purpose === "review") {
        const group = newRows.filter((r) => r.purpose === "review" && r.objectiveId === finished.objectiveId);
        if (group.every((r) => r.verdict)) writes.push(updateMastery(gate, lesson.child_id, (map) => applyReview(map, finished.objectiveId, group, now)));
      }
    }
    if (quizFinished && outcome) {
      const misconceptions = newRows.filter((r) => (r.purpose === "quiz" || r.purpose === "retry") && r.misconceptionId).map((r) => r.misconceptionId!);
      writes.push(updateMastery(gate, lesson.child_id, (map) => {
        const m = map.get(lesson.objective_id);
        return m ? new Map(map).set(lesson.objective_id, applyLesson(m, lessonKind, outcome, misconceptions, now)) : map;
      }));
    }
  }
  await Promise.all(writes);
  if (done && !state.preview) {
    await endSession(gate, child.id, next.endReason ?? "done", now);
    await markAttendFor(gate, child.id);
  }
  // 수업 중에는 화면을 다시 만들지 않는다 (답이 늦어진다). 홈·부모 화면은 열 때마다 새로 읽는다.
  if (done) revalidatePath("/tutor", "layout");

  const nextRow = rowOf(newRows, next.item?.idx);
  return {
    ok: true,
    result,
    line,
    at: next.at,
    part: next.part,
    item: nextRow && !done && isItemBeat(beats[next.at]) ? itemView(nextRow) : null,
    done,
    stars: done && !paused ? (!isScriptKind(lesson.kind) ? 3 : (outcome?.stars ?? 3)) : null,
    passed: done && !paused ? (outcome ? outcome.passed : null) : null,
    rest,
    paused,
    bye: done ? (lesson.kind === "challenge" && !next.endReason ? CHALLENGE_BYE : byeFor(lesson.kind, next, paused)) : null,
    stamps: done && !paused && challenge ? challenge.stamps : null,
  };
}

/** 끝난 수업의 결과 (tutor_lessons.result). 도전 문제 결과는 진도와 따로 둔다 */
function resultOf(kind: PlayKind, rows: ItemRow[], done: boolean, outcome: LessonState["outcome"], challenge: LessonState["challenge"]) {
  const right = rows.filter((r) => r.verdict === "strong" || r.verdict === "weak").length;
  const ch = challenge ? { challenge: { tried: challenge.tried, stamps: challenge.stamps, solo: challenge.solo } } : {};
  if (kind === "practice") return { practice: true, right, total: rows.length };
  if (kind === "challenge") return { challengeDay: true, right, total: rows.length, ...ch };
  return outcome ? { scriptDone: done, ...outcome, ...ch } : { scriptDone: done, quiz: null };
}

const finishedReply = (at: number): StepReply => ({ ok: true, result: "ok", line: "", at, part: null, item: null, done: true, stars: null, passed: null, rest: false, paused: false, bye: null, stamps: null });

/**
 * 쉬기 고르기: '조금 더 할래'면 지금 문제를 계속하고, '그만할래'면 마무리 문제로 건너뛴다 (하던 자리는 다음에 이어 한다).
 * 아이가 언제든 '그만할래'를 누를 수 있다.
 */
export async function lessonRest(lessonId: string, choice: "more" | "stop"): Promise<StepReply> {
  const gate = await getParent();
  if (!gate.ok) return { ok: false, error: "로그인이 필요해요." };
  if (!isUuid(lessonId) || (choice !== "more" && choice !== "stop")) return { ok: false, error: "수업을 찾지 못했어요." };
  const lesson = await getLesson(gate, lessonId);
  const child = lesson ? await getChild(gate, lesson.child_id) : null;
  if (!lesson || !child) return { ok: false, error: "수업을 찾지 못했어요." };
  const state: LessonState = { ...freshState(), ...lesson.state };
  if (lesson.status !== "in_progress") return finishedReply(state.at);
  const script = isScriptKind(lesson.kind) && lesson.script_id ? await lessonScript(gate, lesson.script_id) : null;
  if (isScriptKind(lesson.kind) && !script) return { ok: false, error: "수업 대본이 바뀌었어요. 처음 화면에서 다시 시작해 주세요." };
  const beats = beatsOf(lesson, script);
  const now = new Date();
  if (!state.preview) await tickSession(gate, child.id, now);

  let next: LessonState;
  let line: string;
  if (choice === "more") {
    // 자룡이가 먼저 물어본 것이면 이번 수업에서 다시 묻지 않는다 (아이가 스스로 누른 '그만할래'는 세지 않는다)
    const m = state.mood ?? calmMood();
    next = { ...state, rest: false, mood: { ...m, streak: 0, slow: 0, restOffered: m.restOffered || Boolean(state.rest) } };
    line = REST_MORE;
  } else {
    const w = wrapUp(beats, state, "tired");
    next = w.state;
    line = w.lead || (next.at < beats.length ? STOP_LEAD : "");
  }
  const done = next.at >= beats.length;
  const paused = done && Boolean(next.resume) && !state.preview;
  const saved: LessonState = paused ? { ...next, ...next.resume!, resume: null, rest: false, endReason: null, mood: calmMood() } : next;
  const rows = beats.some(isItemBeat) ? await lessonItems(gate, lesson.id) : [];
  const stopResult = isScriptKind(lesson.kind)
    ? { scriptDone: false, quiz: null }
    : resultOf(lesson.kind, rows, true, null, lesson.kind === "challenge" ? challengeOutcome(rows) : null);

  const { data: updated, error } = await gate.supabase
    .from("tutor_lessons")
    .update({
      state: saved,
      phase: phaseOf(beats, saved),
      // 마무리 단계가 없는 복습 놀이는 여기서 끝난다 (푼 문제는 이미 학습목표에 들어갔다)
      ...(done && !paused ? { status: isScriptKind(lesson.kind) ? "stopped" : "passed", finished_at: now.toISOString(), result: stopResult } : {}),
    })
    .eq("id", lesson.id)
    .eq("status", "in_progress")
    .eq("phase", lesson.phase)
    .select("id");
  if (error) return { ok: false, error: "기록을 저장하지 못했어요." };
  const current: LessonState = updated?.length ? next : { ...freshState(), ...((await getLesson(gate, lesson.id))?.state ?? state) };
  if (done && !state.preview) {
    await endSession(gate, child.id, "tired", now);
    revalidatePath("/tutor", "layout");
  }
  const row = rowOf(rows, current.item?.idx);
  return {
    ok: true,
    result: "ok",
    line,
    at: current.at,
    part: current.part,
    item: row && !done && beats[current.at] && isItemBeat(beats[current.at]) ? itemView(row) : null,
    done,
    stars: null,
    passed: null,
    rest: false,
    paused,
    bye: done ? byeFor(lesson.kind, next, paused) : null,
    stamps: null,
  };
}

export type AskReply = { ok: true; line: string } | { ok: false; error: string };

const DEFAULT_OFF_TOPIC = "그렇구나! 그 이야기는 이따가 또 들려줘. 지금은 이 문제를 같이 해 볼까?";
const DEFAULT_WORRY = "그건 엄마 아빠께 꼭 말해 보자. 자룡이도 응원할게.";
const PRIVATE_LINE = "그런 건 자룡이한테 말하지 않아도 괜찮아. 우리 이 문제 같이 해 볼까?";
const CHAT_TIRED = "자룡이가 이야기를 많이 해서 조금 숨이 차. 지금은 이 문제를 같이 해 볼까?";

/**
 * 글 모드에서 아이가 자룡이에게 쓴 말에 답한다. 개인정보는 가리고, 걱정 이야기는 AI에 묻지 않고 고정 문장으로 답하며
 * 부모 화면에 표시한다. AI 답은 안전 검사를 통과해야 쓰고, 아니면 대본 문장으로 대신한다. 수업 진행은 바뀌지 않는다.
 */
export async function askJaryong(lessonId: string, text: string): Promise<AskReply> {
  const gate = await getParent();
  if (!gate.ok) return { ok: false, error: "로그인이 필요해요." };
  if (!isUuid(lessonId) || typeof text !== "string") return { ok: false, error: "수업을 찾지 못했어요." };
  const lesson = await getLesson(gate, lessonId);
  const child = lesson ? await getChild(gate, lesson.child_id) : null;
  if (!lesson || !child) return { ok: false, error: "수업을 찾지 못했어요." };
  if (lesson.status !== "in_progress") return { ok: false, error: "수업이 끝났어요." };
  const script = isScriptKind(lesson.kind) && lesson.script_id ? await lessonScript(gate, lesson.script_id) : null;
  const state: LessonState = { ...freshState(), ...lesson.state };
  const masked = maskChild(text, [child.nickname, callName(child.nickname)]);
  if (!masked) return { ok: true, line: "응? 다시 한번 써 줄래?" };
  if (!state.preview) await tickSession(gate, child.id);

  const worry = async () => {
    if (!state.preview) await gate.supabase.from("tutor_flags").insert({ child_id: child.id, lesson_id: lesson.id, kind: "worry", excerpt: masked.slice(0, 200) });
    revalidatePath("/tutor/parent");
    return { ok: true as const, line: script?.feelings.worry ?? DEFAULT_WORRY };
  };
  // 걱정 낱말은 AI에 보내지 않고 바로 고정 문장으로
  if (worryIn(masked)) return worry();
  // 개인정보를 말했으면 AI에 보내지 않고, 말하지 않아도 된다고 알려 준다 (가린 글도 남기지 않는다)
  if (hasMasked(masked)) return { ok: true, line: PRIVATE_LINE };

  const beats = beatsOf(lesson, script);
  const beat = beats[state.at];
  const rows = beat && isItemBeat(beat) ? await lessonItems(gate, lesson.id) : [];
  const row = rowOf(rows, state.item?.idx);
  const item = row && beat && isItemBeat(beat) ? buildItem(row) : null;
  const objective = objectiveById(lesson.objective_id);
  const r = await chatReply(gate, {
    childId: child.id,
    objectiveId: lesson.objective_id,
    objectiveText: objective.calc,
    onScreen: beat ? beatLine(beat, state.part, item?.say ?? null) : "",
    childText: masked,
    answers: item ? [item.answer] : [],
  });
  if (r?.kind === "worry") return worry();
  if (r) return { ok: true, line: r.line };
  return { ok: true, line: (await aiOff(gate, child.id)) ? CHAT_TIRED : (script?.feelings.offTopic ?? DEFAULT_OFF_TOPIC) };
}

/** AI를 쓸 수 없는 이유가 한도인지 (그때는 '숨이 차'로 말한다) */
async function aiOff(gate: Gate, childId: string): Promise<boolean> {
  const { data } = await gate.supabase.rpc("tutor_usage_today", { p_child: childId });
  const row = (Array.isArray(data) ? data[0] : data) as { child_calls: number } | null | undefined;
  return Boolean(row && row.child_calls >= CHILD_DAILY_CALLS);
}
