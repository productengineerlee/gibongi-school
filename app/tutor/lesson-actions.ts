"use server";

import { revalidatePath } from "next/cache";
import {
  freshState,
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
  stopPreviewLessons,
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
import { isScriptObjective, type Script } from "@/lib/tutor/script";
import { isAdmin } from "@/lib/tutor/script-store";
import { getChild, getParent, isUuid } from "@/lib/tutor/server";

/**
 * 수업 서버 액션. 오늘 할 것은 서버가 정하고(진도 엔진: 수업, 또는 수업이 없는 날의 복습 놀이),
 * 아이 답의 판정·힌트 단계·진행 위치·생각 기록·학습목표 갱신도 서버가 한다.
 * 화면은 단계 목록(beats)과 서버가 돌려준 말·위치·지금 문제(정답 없음)만 따른다.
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
    }
  | { ok: false; error: string; reason?: "no_script" | "not_ready" };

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
    }
  | { ok: false; error: string; at?: number; part?: DoubtPart | null; item?: ItemView | null };

const fail = (error: string, reason?: "no_script" | "not_ready"): LessonStart => ({ ok: false, error, reason });

type LessonShape = Pick<LessonRow, "kind" | "objective_id" | "seed"> & { state: Pick<LessonState, "warmup" | "quiz"> };

/** 수업 줄의 단계 목록 (시작할 때 정한 문제 칸 여부로 늘 같게 펼친다) */
function beatsOf(lesson: LessonShape, script: Script | null): Beat[] {
  if (lesson.kind === "practice" || !script) return practiceBeats();
  return lessonBeats(script, lesson.kind, { warmup: Boolean(lesson.state.warmup), quiz: Boolean(lesson.state.quiz) });
}

/** 진행 표시(phase): 문제 칸은 문제 번호·힌트 단계까지 넣어, 같은 자리에서 한 번만 바뀌게 한다 */
function phaseOf(beats: Beat[], state: LessonState): string {
  const b = beats[state.at];
  if (!b) return "done";
  return isItemBeat(b) && state.item ? `${b.key}#${state.item.idx}.${state.item.hint}` : b.key;
}

/** 화면이 보내는 단계 열쇠 */
const stepKey = (b: Beat, item: { idx: number } | null | undefined) => (isItemBeat(b) ? `${b.key}#${item?.idx ?? -1}` : b.key);

/**
 * at부터 보며, 문제 칸이면 그 칸의 다음 문제를 고른다 (수업 시작 문제는 미리 넣어 둔 것, 퀴즈는 지금 만든다).
 * 낼 문제가 없는 칸은 건너뛴다.
 */
function enter(beats: Beat[], at: number, rows: ItemRow[], lesson: LessonShape): { at: number; item: ItemSpec | null } {
  let i = at;
  while (i < beats.length && isItemBeat(beats[i])) {
    const b = beats[i];
    let spec: ItemSpec | null = null;
    if (b.kind === "items") spec = rows.find((r) => (r.purpose === "review" || r.purpose === "verify") && !r.verdict) ?? null;
    else if (lesson.kind !== "practice") {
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
  const state = freshState(o.preview, { warmup: specs.length > 0, quiz: o.kind !== "practice" && hasBank(o.objectiveId) });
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
 */
export async function startLesson(childId: string, previewObjective?: string): Promise<LessonStart> {
  const gate = await getParent();
  if (!gate.ok) return fail("로그인이 필요해요.");
  if (!isUuid(childId)) return fail("아이를 찾지 못했어요.");
  const child = await getChild(gate, childId);
  if (!child) return fail("아이를 찾지 못했어요.");

  let lesson: LessonRow | null = null;
  let script: Script | null = null;

  if (previewObjective) {
    if (!isScriptObjective(previewObjective)) return fail("대본 차시가 아니에요.");
    if (!(await isAdmin(gate))) return fail("미리보기는 관리자만 할 수 있어요.");
    const s = await approvedScript(gate, previewObjective);
    if (!s) return fail("이 차시의 승인된 대본이 없어요.", "no_script");
    script = await lessonScript(gate, s.id);
    if (!script) return fail("수업 대본을 읽지 못했어요.");
    await stopPreviewLessons(gate, child.id);
    lesson = await createLesson(gate, child.id, { objectiveId: previewObjective, kind: "normal", script: { ...s, content: script }, preview: true, warmup: () => [] });
  } else {
    const today = await todayView(gate, child);
    if (!today.ok) return fail("수업 표가 아직 없어요. supabase/tutor.sql을 다시 실행해 주세요.");
    const plan = today.plan;
    if (plan.kind === "needs_diagnosis") return fail("먼저 숫자 놀이를 해요.", "not_ready");
    const { map } = await loadMastery(gate, child.id);

    if (plan.kind === "lesson" && today.script) {
      script = await lessonScript(gate, today.script.id);
      if (!script) return fail("수업 대본을 읽지 못했어요.");
      lesson = await openLesson(gate, child.id, { objectiveId: plan.objectiveId, scriptId: today.script.id });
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
    } else if (plan.kind === "lesson") {
      return fail("자룡이가 다음 수업을 준비하고 있어! 조금만 기다려 줘.", "no_script");
    } else {
      return fail("오늘은 할 놀이를 다 했어! 내일 또 만나!", "not_ready");
    }
  }
  if (!lesson) return fail("수업을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.");

  const beats = beatsOf(lesson, script);
  const state: LessonState = { ...freshState(), ...lesson.state };
  const rows = beats.some(isItemBeat) ? await lessonItems(gate, lesson.id) : [];
  const row = rowOf(rows, state.item?.idx);

  return {
    ok: true,
    lessonId: lesson.id,
    objectiveId: lesson.objective_id,
    title: script?.title ?? "복습 놀이",
    kind: lesson.kind,
    beats,
    at: Math.min(state.at ?? 0, beats.length),
    part: state.part ?? null,
    item: row && beats[state.at] && isItemBeat(beats[state.at]) ? itemView(row) : null,
    preview: Boolean(state.preview),
    bye: script?.closing.bye ?? PRACTICE_BYE,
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
  if (!lesson || !(await getChild(gate, lesson.child_id))) return { ok: false, error: "수업을 찾지 못했어요." };
  if (lesson.status !== "in_progress") return { ok: true, result: "ok", line: "", at, part: null, item: null, done: true, stars: null, passed: null };
  let script: Script | null = null;
  if (lesson.kind !== "practice") {
    script = lesson.script_id ? await lessonScript(gate, lesson.script_id) : null;
    if (!script) return { ok: false, error: "수업 대본이 바뀌었어요. 처음 화면에서 다시 시작해 주세요." };
  }

  const beats = beatsOf(lesson, script);
  const state: LessonState = { ...freshState(), ...lesson.state };
  const beat = beats[state.at];
  const rows = beats.some(isItemBeat) ? await lessonItems(gate, lesson.id) : [];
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

  if (isItemBeat(beat)) {
    const row = rowOf(rows, state.item?.idx);
    if (!row || !state.item) return staleReply(state, rows);
    const item = buildItem(row);
    const counted = item.scene?.kind === "objects" && (clean.taps ?? 0) >= 2;
    const att = attempt(item, row.purpose, row.idx, state.item.hint, { given: clean.given, seconds: clean.seconds, countedOneByOne: counted });
    const misconceptionId = row.misconceptionId ?? att.misconceptionId;
    line = att.line;
    result = att.correct ? "right" : att.done ? "shown" : "not_yet";
    if (!att.done) {
      answered = { row, hint: att.hint, misconceptionId, countedOneByOne: counted, finished: null };
      next = { ...state, item: { idx: row.idx, hint: att.hint } };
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
          line = `${line} ${outcomeLine(next.outcome)}`;
        }
      }
    }
  } else {
    const outcome = judgeBeat(beat, clean, tries, part);
    result = outcome.result;
    line = outcome.line;
    scriptTrace = outcome.trace;
    next = nextState(state, beat, outcome);
    if (outcome.trace?.sound === true && (beat.kind === "think" || (beat.kind === "doubt" && part === "claim"))) next.sound = (state.sound ?? 0) + 1;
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

  const done = next.at >= beats.length;
  const outcome = next.outcome ?? null;
  const practiceRight = newRows.filter((r) => r.verdict === "strong" || r.verdict === "weak").length;
  const finalResult =
    lesson.kind === "practice"
      ? { practice: true, right: practiceRight, total: newRows.length }
      : outcome
        ? { scriptDone: done, ...outcome }
        : { scriptDone: done, quiz: null };
  const status = lesson.kind === "practice" ? "passed" : outcome ? (outcome.passed ? "passed" : "not_passed") : "stopped";

  // 진행 위치 저장: 같은 위치·같은 문제·같은 힌트 단계에서 한 번만 (동시에 두 번 오면 하나만 바뀐다)
  const { data: updated, error } = await gate.supabase
    .from("tutor_lessons")
    .update({
      state: next,
      phase: phaseOf(beats, next),
      ...(quizFinished || done ? { result: finalResult } : {}),
      ...(done ? { status, finished_at: now.toISOString() } : {}),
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

  if (toInsert.length) await insertItems(gate, lesson.id, toInsert);
  if (answered) {
    await saveItemAnswer(gate, lesson.id, answered.row.idx, {
      given: clean.given,
      seconds: clean.seconds,
      countedOneByOne: answered.countedOneByOne,
      hintLevel: answered.hint,
      verdict: answered.finished?.verdict ?? null,
      misconceptionId: answered.misconceptionId,
      done: Boolean(answered.finished),
    });
  }

  let masteryChanged = false;
  const finished = answered?.finished ?? null;
  if (!state.preview) {
    // 생각 기록
    if (scriptTrace) {
      await gate.supabase.from("tutor_traces").insert({
        child_id: lesson.child_id,
        lesson_id: lesson.id,
        objective_id: lesson.objective_id,
        kind: scriptTrace.kind,
        action: { beat: beat.key, part: beat.kind === "doubt" ? part : undefined, given: clean.given, seconds: Math.round(clean.seconds * 10) / 10, taps: clean.taps, tries, result },
        chosen: scriptTrace.chosen,
        sound: scriptTrace.sound,
        ladder_level: scriptTrace.ladderLevel,
      });
    }
    if (finished) {
      const think = isThinkTemplate(finished.templateId);
      await gate.supabase.from("tutor_traces").insert({
        child_id: lesson.child_id,
        lesson_id: lesson.id,
        objective_id: finished.objectiveId,
        item_idx: finished.idx,
        kind: finished.purpose === "quiz" || finished.purpose === "retry" ? "quiz" : "probe",
        action: {
          purpose: finished.purpose,
          template: finished.templateId,
          level: finished.level,
          given: clean.given,
          seconds: Math.round(clean.seconds * 10) / 10,
          hint: finished.hintLevel,
          verdict: finished.verdict,
        },
        chosen: clean.given,
        sound: think ? finished.verdict !== "wrong" : null,
        ladder_level: think ? 1 : null,
        misconception_id: finished.misconceptionId,
      });

      // 학습목표 갱신: 빠른 확인은 문제마다, 복습은 그 목표의 2문제를 마쳤을 때
      if (finished.purpose === "verify") {
        masteryChanged = await updateMastery(gate, lesson.child_id, (map) => applyVerify(map, finished, now));
      } else if (finished.purpose === "review") {
        const group = newRows.filter((r) => r.purpose === "review" && r.objectiveId === finished.objectiveId);
        if (group.every((r) => r.verdict)) masteryChanged = await updateMastery(gate, lesson.child_id, (map) => applyReview(map, finished.objectiveId, group, now));
      }
    }
    if (quizFinished && outcome) {
      const misconceptions = newRows.filter((r) => (r.purpose === "quiz" || r.purpose === "retry") && r.misconceptionId).map((r) => r.misconceptionId!);
      masteryChanged = await updateMastery(gate, lesson.child_id, (map) => {
        const m = map.get(lesson.objective_id);
        return m ? new Map(map).set(lesson.objective_id, applyLesson(m, lessonKind, outcome, misconceptions, now)) : map;
      });
    }
  }
  if (done || masteryChanged) revalidatePath("/tutor", "layout");

  const nextRow = rowOf(newRows, next.item?.idx);
  return {
    ok: true,
    result,
    line,
    at: next.at,
    part: next.part,
    item: nextRow && !done && isItemBeat(beats[next.at]) ? itemView(nextRow) : null,
    done,
    stars: done ? (lesson.kind === "practice" ? 3 : (outcome?.stars ?? 3)) : null,
    passed: done ? (outcome ? outcome.passed : null) : null,
  };
}
