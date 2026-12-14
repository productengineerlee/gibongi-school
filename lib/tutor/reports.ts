/**
 * 주간 보고서 집계. DB를 읽지 않는 순수 함수만 둔다 (읽기는 report-store.ts).
 * 설계 원본: plan/ai-tutor-concept.md 11장 2번 "학습 기록·주간 보고서".
 *
 * - 숫자와 판단은 모두 여기 코드가 만든다. AI가 고른 원인은 '추정'으로만 따로 센다.
 * - "몇 문제 풀었나"보다 "어떻게 생각했나"를 먼저: 혼자 푼 문제, 받은 힌트, 고른 생각, 하나씩 세기 같은 방법을 모은다.
 * - 미리보기 수업은 넣지 않는다.
 */

import { objectiveById, OBJECTIVES, STAGES, type StageId } from "./curriculum";
import { isDone, LESSON_KIND_LABEL, type MasteryMap } from "./progression";
import { isScriptKind, type PlayKind } from "./lesson";

// ───────────────────────── 주 (서울 날짜, 월~일) ─────────────────────────

const DAY_MS = 24 * 3600 * 1000;
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** 그 날짜(서울 'YYYY-MM-DD')가 든 주의 월요일 */
export function mondayOf(day: string): string {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = 일요일
  return addDays(day, -((dow + 6) % 7));
}

export type Week = {
  /** 월요일 */
  start: string;
  /** 일요일 */
  end: string;
  /** 서울 월요일 0시 ~ 다음 월요일 0시 (ISO) */
  fromIso: string;
  toIso: string;
  prev: string;
  next: string;
};

/** 'YYYY-MM-DD'(어느 요일이든)로 그 주를 만든다. 잘못된 값이면 null */
export function weekOf(day: string): Week | null {
  if (!isDay(day)) return null;
  const start = mondayOf(day);
  const after = addDays(start, 7);
  return {
    start,
    end: addDays(start, 6),
    fromIso: new Date(`${start}T00:00:00+09:00`).toISOString(),
    toIso: new Date(`${after}T00:00:00+09:00`).toISOString(),
    prev: addDays(start, -7),
    next: after,
  };
}

// ───────────────────────── 읽어 온 기록 (DB 줄 모양) ─────────────────────────

export type SessionIn = {
  day: string;
  active_seconds: number;
  end_reason: "time" | "tired" | "done" | null;
};

export type LessonIn = {
  id: string;
  objective_id: string;
  kind: PlayKind;
  status: "in_progress" | "passed" | "not_passed" | "stopped";
  result: Record<string, unknown> | null;
  state: { preview?: boolean } | null;
  started_at: string;
  finished_at: string | null;
};

export type ItemIn = {
  lesson_id: string;
  idx: number;
  purpose: "review" | "verify" | "quiz" | "retry" | "closing" | "challenge";
  objective_id: string;
  target: "calc" | "think";
  given: string | null;
  seconds: number | null;
  counted_one_by_one: boolean;
  hint_level: number;
  verdict: "strong" | "weak" | "wrong" | null;
  misconception_id: string | null;
};

export type TraceIn = {
  lesson_id: string | null;
  objective_id: string;
  kind: "step" | "think" | "other_way" | "doubt" | "quiz" | "probe" | "challenge";
  action: Record<string, unknown> | null;
  chosen: string | null;
  sound: boolean | null;
  ladder_level: number | null;
  created_at: string;
};

export type DecisionIn = {
  objective_id: string | null;
  decision: string;
  reason: string;
  created_at: string;
};

export type FlagIn = {
  id: number;
  excerpt: string | null;
  seen_at: string | null;
  created_at: string;
};

export type WeekInput = {
  week: Week;
  sessions: SessionIn[];
  lessons: LessonIn[];
  items: ItemIn[];
  traces: TraceIn[];
  decisions: DecisionIn[];
  flags: FlagIn[];
  /** 지금 학습목표 상태 */
  mastery: MasteryMap;
  /** 부모가 허용한 단계 상한 */
  maxStage: number;
  /** 목표별 '집에서 해 볼 놀이' (승인된 대본에서) */
  homePlays: Map<string, string>;
};

// ───────────────────────── 보고서 모양 ─────────────────────────

export type DayLine = {
  day: string;
  minutes: number;
  endReason: SessionIn["end_reason"];
};

export type LessonLine = {
  id: string;
  day: string;
  objectiveId: string;
  calc: string;
  kind: PlayKind;
  kindLabel: string;
  status: LessonIn["status"];
  /** 끝났을 때 별 (복습 놀이·멈춘 수업은 null) */
  stars: number | null;
  /** 퀴즈 계산 문제: 혼자 푼 것 / 전체 */
  calcSolo: number | null;
  calcTotal: number | null;
  /** 문제 수와 맞힌 수 (모든 문제 칸) */
  answered: number;
  right: number;
  /** 받은 힌트 단계 합과 가장 높은 단계 (5 = 자룡이가 풀이를 보여 줌) */
  hints: number;
  maxHint: number;
  /** 문제에 쓴 시간 (초, 문제별 시간의 합) */
  seconds: number;
  /** 도전 문제: 푼 수와 맞힌 수(도전 도장). 도전 문제가 없었으면 tried 0 */
  challengeTried: number;
  stamps: number;
};

export type ChallengeLine = { objectiveId: string; calc: string; tried: number; stamps: number };

export type MisconceptionLine = {
  id: string;
  text: string;
  objectiveId: string;
  /** 이번 주에 보인 횟수 */
  count: number;
  /** 지금 학습목표 상태에 더는 남아 있지 않으면 해결 */
  resolved: boolean;
};

export type GuessLine = { id: string; text: string; count: number };

export type DecisionLine = {
  decision: string;
  label: string;
  objectiveId: string | null;
  calc: string | null;
  reason: string;
  day: string;
};

export type StageProgress = {
  stage: StageId;
  title: string;
  done: number;
  total: number;
  allowed: boolean;
};

export type WeekReport = {
  week: Week;
  /** 수업한 날 수와 활동 시간 (분) */
  days: DayLine[];
  playedDays: number;
  minutes: number;
  /** 시간이 다 돼서 / 힘들어서 일찍 끝난 날 */
  timeUpDays: number;
  tiredDays: number;
  lessons: LessonLine[];
  /** 이번 주에 통과한 목표 (복습 놀이 제외) */
  learned: string[];
  progress: { done: number; total: number; byStage: StageProgress[] };
  decisions: DecisionLine[];
  /** 서버가 확인한 오개념 (함정 답) */
  misconceptions: MisconceptionLine[];
  /** AI가 오답을 보고 고른 원인 (추정) */
  guesses: GuessLine[];
  thinking: {
    /** 생각 고르기·자룡이 실수 찾기·생각 문제에서 고른 횟수와 그중 맞는 생각 */
    choices: number;
    sound: number;
    /** '또 다른 방법'에서 고른 방법들 (중복 없이) */
    otherWays: string[];
    /** 자룡이 실수 찾기에서 실수를 알아챈 횟수 / 기회 */
    doubtFound: number;
    doubtTotal: number;
    /** 계산 문제를 하나씩 세어서 푼 비율 (0~1, 문제가 없으면 null) */
    oneByOne: number | null;
  };
  review: { right: number; total: number };
  verify: { right: number; total: number };
  /** 도전 문제 (수업 끝 보너스·도전 놀이). 진도에는 반영하지 않는다. solo = 힌트 없이 또는 1단계 힌트만 받고 맞힘 */
  challenge: { tried: number; stamps: number; solo: number; byObjective: ChallengeLine[] };
  /** 힌트를 다 쓰고 자룡이가 풀이를 보여 준 문제 */
  shown: number;
  flags: FlagIn[];
  /** 집에서 해 볼 것 (이번 주에 배운 목표 순서대로, 대본이 없으면 목표 문장으로) */
  homePlays: { objectiveId: string; text: string }[];
  /** 아무 기록이 없는 주 */
  empty: boolean;
};

// ───────────────────────── 집계 ─────────────────────────

const DECISION_LABEL: Record<string, string> = {
  start: "출발점",
  skip: "건너뛰기",
  normal: "정상 수업",
  quick_check: "빠른 확인",
  relearn: "다시 배우기",
  back: "되돌아가기",
  verify: "빠른 확인 문제",
  review: "복습",
  no_script: "대본 기다림",
  limit: "허용 범위 끝",
  all_done: "모두 확인",
  unit_test: "단원 평가",
  challenge: "도전 놀이",
};
/** 주간 보고서에 보여 줄 결정 (대본 기다림 같은 운영 기록은 뺀다) */
const SHOWN_DECISIONS = new Set(["start", "skip", "quick_check", "relearn", "back", "limit", "all_done", "unit_test", "challenge"]);
const KIND_LABEL: Record<PlayKind, string> = { ...LESSON_KIND_LABEL, practice: "복습 놀이", challenge: "도전 놀이" };

const kstDayOf = (iso: string) => new Date(Date.parse(iso) + 9 * 3600 * 1000).toISOString().slice(0, 10);
const right = (v: ItemIn["verdict"]) => v === "strong" || v === "weak";
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function misconceptionText(id: string): { text: string; objectiveId: string } | null {
  const objectiveId = id.split(":")[0];
  try {
    const m = objectiveById(objectiveId).misconceptions.find((x) => x.id === id);
    return m ? { text: m.text, objectiveId } : null;
  } catch {
    return null;
  }
}

function calcOf(objectiveId: string | null): string | null {
  if (!objectiveId) return null;
  try {
    return objectiveById(objectiveId).calc;
  } catch {
    return null;
  }
}

export function buildWeekReport(input: WeekInput): WeekReport {
  const { week } = input;
  const inWeek = (iso: string) => iso >= week.fromIso && iso < week.toIso;

  // 날짜별 시간
  const days: DayLine[] = input.sessions
    .filter((s) => s.day >= week.start && s.day <= week.end)
    .sort((a, b) => a.day.localeCompare(b.day))
    .map((s) => ({
      day: s.day,
      minutes: Math.round(s.active_seconds / 60),
      endReason: s.end_reason,
    }));
  const played = days.filter((d) => d.minutes > 0 || d.endReason);

  // 수업 (미리보기 제외)
  const lessons = input.lessons.filter((l) => !l.state?.preview && inWeek(l.started_at)).sort((a, b) => a.started_at.localeCompare(b.started_at));
  const lessonIds = new Set(lessons.map((l) => l.id));
  const allItems = input.items.filter((i) => lessonIds.has(i.lesson_id));
  // 도전 문제는 진도와 따로 센다 (맞힘·힌트·오개념에 넣지 않는다)
  const challengeItems = allItems.filter((i) => i.purpose === "challenge" && i.verdict);
  const items = allItems.filter((i) => i.purpose !== "challenge");
  const traces = input.traces.filter((t) => inWeek(t.created_at) && (!t.lesson_id || lessonIds.has(t.lesson_id)));

  const lessonLines: LessonLine[] = lessons.map((l) => {
    const own = items.filter((i) => i.lesson_id === l.id && i.verdict);
    const ownChallenge = challengeItems.filter((i) => i.lesson_id === l.id);
    const r = l.result ?? {};
    const finished = l.status !== "in_progress";
    return {
      id: l.id,
      day: kstDayOf(l.started_at),
      objectiveId: l.objective_id,
      calc: calcOf(l.objective_id) ?? l.objective_id,
      kind: l.kind,
      kindLabel: KIND_LABEL[l.kind] ?? l.kind,
      status: l.status,
      stars: finished && isScriptKind(l.kind) && l.status !== "stopped" ? num(r.stars) : null,
      calcSolo: num(r.calcSolo),
      calcTotal: num(r.calcTotal),
      answered: own.length,
      right: own.filter((i) => right(i.verdict)).length,
      hints: own.reduce((s, i) => s + Math.min(i.hint_level, 4), 0),
      maxHint: own.reduce((s, i) => Math.max(s, i.hint_level), 0),
      seconds: Math.round(own.reduce((s, i) => s + (i.seconds ?? 0), 0)),
      challengeTried: ownChallenge.length,
      stamps: ownChallenge.filter((i) => right(i.verdict)).length,
    };
  });

  const learned = [...new Set(lessons.filter((l) => isScriptKind(l.kind) && l.status === "passed").map((l) => l.objective_id))];

  // 도전 문제: 목표별로
  const byObjective = new Map<string, ChallengeLine>();
  for (const i of challengeItems) {
    const line = byObjective.get(i.objective_id) ?? { objectiveId: i.objective_id, calc: calcOf(i.objective_id) ?? i.objective_id, tried: 0, stamps: 0 };
    line.tried += 1;
    if (right(i.verdict)) line.stamps += 1;
    byObjective.set(i.objective_id, line);
  }
  const challenge = {
    tried: challengeItems.length,
    stamps: challengeItems.filter((i) => right(i.verdict)).length,
    solo: challengeItems.filter((i) => right(i.verdict) && i.hint_level <= 1).length,
    byObjective: [...byObjective.values()],
  };

  // 진도율: 부모가 허용한 단계까지를 분모로
  const byStage: StageProgress[] = STAGES.map((s) => {
    const objs = OBJECTIVES.filter((o) => o.stage === s.id);
    return {
      stage: s.id,
      title: s.title,
      total: objs.length,
      done: objs.filter((o) => isDone(input.mastery.get(o.id)!)).length,
      allowed: s.id <= input.maxStage,
    };
  });
  const allowed = byStage.filter((s) => s.allowed);
  const progress = {
    done: allowed.reduce((n, s) => n + s.done, 0),
    total: allowed.reduce((n, s) => n + s.total, 0),
    byStage,
  };

  // 진도 결정: 같은 결정·목표는 한 번만 (가장 최근 이유)
  const seen = new Set<string>();
  const decisions: DecisionLine[] = [];
  for (const d of [...input.decisions].filter((x) => inWeek(x.created_at) && SHOWN_DECISIONS.has(x.decision)).sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const key = `${d.decision}|${d.objective_id ?? ""}`;
    // 이번 주에 수업으로 배운 목표의 '건너뛰기'는 예전 계획이라 보이지 않는다
    if (seen.has(key) || (d.decision === "skip" && d.objective_id && learned.includes(d.objective_id))) continue;
    seen.add(key);
    decisions.push({
      decision: d.decision,
      label: DECISION_LABEL[d.decision] ?? d.decision,
      objectiveId: d.objective_id,
      calc: calcOf(d.objective_id),
      reason: d.reason,
      day: kstDayOf(d.created_at),
    });
  }
  decisions.reverse();

  // 오개념: 서버가 함정 답으로 확인한 것
  const counts = new Map<string, number>();
  for (const i of items) if (i.misconception_id) counts.set(i.misconception_id, (counts.get(i.misconception_id) ?? 0) + 1);
  const misconceptions: MisconceptionLine[] = [];
  for (const [id, count] of counts) {
    const info = misconceptionText(id);
    if (!info) continue;
    const open = input.mastery.get(info.objectiveId)?.misconceptions ?? [];
    misconceptions.push({
      id,
      text: info.text,
      objectiveId: info.objectiveId,
      count,
      resolved: !open.includes(id),
    });
  }
  misconceptions.sort((a, b) => Number(a.resolved) - Number(b.resolved) || b.count - a.count);

  // AI 추정: 서버가 이미 확인한 오개념과 겹치면 빼고 센다
  const guessCounts = new Map<string, number>();
  for (const t of traces) {
    const g = t.action?.aiGuess;
    if (typeof g === "string" && !counts.has(g)) guessCounts.set(g, (guessCounts.get(g) ?? 0) + 1);
  }
  const guesses: GuessLine[] = [...guessCounts]
    .map(([id, count]) => ({
      id,
      count,
      text: misconceptionText(id)?.text ?? "",
    }))
    .filter((g) => g.text)
    .sort((a, b) => b.count - a.count);

  // 생각하는 힘
  const choiceTraces = traces.filter((t) => t.sound !== null && (t.kind === "think" || t.kind === "doubt" || ((t.kind === "quiz" || t.kind === "probe") && t.ladder_level !== null)));
  const doubts = traces.filter((t) => t.kind === "doubt" && t.sound !== null);
  const otherWays = [...new Set(traces.filter((t) => t.kind === "other_way" && t.chosen).map((t) => t.chosen!))];
  const calcAnswered = items.filter((i) => i.target === "calc" && i.verdict && i.given !== null);

  const purposeScore = (p: ItemIn["purpose"]) => {
    const list = items.filter((i) => i.purpose === p && i.verdict);
    return {
      right: list.filter((i) => right(i.verdict)).length,
      total: list.length,
    };
  };

  // 집에서 해 볼 것: 이번 주에 배운 목표 → 대본의 놀이, 없으면 목표 문장
  const homeTargets = learned.length ? learned : [...new Set(lessons.filter((l) => isScriptKind(l.kind)).map((l) => l.objective_id))];
  const homePlays = homeTargets.map((id) => ({
    objectiveId: id,
    text: input.homePlays.get(id) ?? `${calcOf(id) ?? id} — 생활 속 물건으로 같이 해 보세요.`,
  }));

  const flags = input.flags.filter((f) => inWeek(f.created_at)).sort((a, b) => b.created_at.localeCompare(a.created_at));

  return {
    week,
    days,
    // 시간 기록이 없는 날(예: 예전 기록)에도 수업을 했으면 수업한 날로 센다
    playedDays: new Set([...played.map((d) => d.day), ...lessonLines.map((l) => l.day)]).size,
    minutes: days.reduce((n, d) => n + d.minutes, 0),
    timeUpDays: days.filter((d) => d.endReason === "time").length,
    tiredDays: days.filter((d) => d.endReason === "tired").length,
    lessons: lessonLines,
    learned,
    progress,
    decisions,
    misconceptions,
    guesses,
    thinking: {
      choices: choiceTraces.length,
      sound: choiceTraces.filter((t) => t.sound).length,
      otherWays,
      doubtFound: doubts.filter((t) => t.sound).length,
      doubtTotal: doubts.length,
      oneByOne: calcAnswered.length ? calcAnswered.filter((i) => i.counted_one_by_one).length / calcAnswered.length : null,
    },
    review: purposeScore("review"),
    verify: purposeScore("verify"),
    challenge,
    shown: items.filter((i) => i.hint_level >= 5).length,
    flags,
    homePlays,
    empty: lessons.length === 0 && played.length === 0 && flags.length === 0,
  };
}

// ───────────────────────── 요약 문장 (코드) ─────────────────────────

/**
 * 주간 보고서 맨 위의 짧은 요약. AI 요약이 없거나 실패했을 때, 그리고 아직 끝나지 않은 이번 주에 쓴다.
 * 숫자에서 바로 만드는 문장이라 늘 맞다. 빈 주면 null.
 */
export function templateSummary(r: WeekReport): string | null {
  if (r.empty) return null;
  const s: string[] = [];
  const firstLearned = r.learned[0] ? calcOf(r.learned[0]) : null;
  if (r.lessons.length === 0) s.push(r.playedDays > 0 ? `이번 주에는 ${r.playedDays}일 자룡이를 만났지만 수업 기록은 없었어요.` : "이번 주에는 수업이 없었어요.");
  else s.push(
    `이번 주에는 ${r.playedDays}일${r.minutes > 0 ? `, 모두 ${r.minutes}분 동안` : " 동안"} 자룡이와 ${r.lessons.length}번 수업했어요.` +
      (firstLearned ? ` ‘${firstLearned}’${r.learned.length > 1 ? ` 등 ${r.learned.length}개 목표` : " 목표"}를 새로 끝냈어요.` : ""),
  );
  const t = r.thinking;
  if (t.choices > 0) {
    s.push(
      t.doubtFound > 0
        ? `생각 고르기 ${t.choices}번 중 ${t.sound}번 이치에 맞는 생각을 골랐고, 자룡이가 일부러 한 실수도 ${t.doubtFound}번 알아챘어요.`
        : `생각 고르기 ${t.choices}번 중 ${t.sound}번 이치에 맞는 생각을 골랐어요.`,
    );
  }
  if (r.challenge.tried > 0) {
    s.push(
      r.challenge.stamps > 0
        ? `어려운 도전 문제 ${r.challenge.tried}개 중 ${r.challenge.stamps}개를 해내서 도전 도장을 받았어요.`
        : `어려운 도전 문제 ${r.challenge.tried}개에 끝까지 도전했어요.`,
    );
  }
  const open = r.misconceptions.filter((m) => !m.resolved);
  const solved = r.misconceptions.filter((m) => m.resolved);
  if (open.length) s.push(`‘${open[0].text}’ 같은 헷갈림이 아직 남아 있어서 다음 수업에서 다시 다뤄요.`);
  else if (solved.length) s.push(`‘${solved[0].text}’ 같은 헷갈림은 다시 풀면서 스스로 고쳤어요.`);
  if (r.tiredDays > 0) s.push(`힘들어해서 일찍 마친 날이 ${r.tiredDays}일 있었어요.`);
  if (r.flags.length > 0) s.push(`수업 중 걱정 이야기가 ${r.flags.length}건 있었어요. 아래에서 확인해 주세요.`);
  return s.join(" ");
}
