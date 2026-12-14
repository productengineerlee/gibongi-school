/**
 * 전후 비교 (8-4). DB를 모르는 순수 함수만 둔다. 화면은 8-5 결과보고서.
 * 설계 원본: plan/ai-tutor-concept.md 7-6장(전후 비교)·11장 3번(결과보고서).
 *
 * - 점수보다 영역(단원)별 '할 수 있어요 / 연습 중 / 아직'을 전후 나란히. 문항이 적어 점수는 오해를 부른다.
 * - 직접 확인한 것끼리만 '올라감·그대로·내려감'을 말한다. 한쪽이 추정·미확인이면 '새로 확인'이나 '재지 않음'.
 * - 생각하는 방법의 변화: 계산을 하나씩 세어 풀던 비율, 바로 맞힌 비율, 이해 문항(생각) 정답.
 * - 7세 시기의 자연스러운 성장도 함께 작용한다는 점을 정직하게 적는다 (GROWTH_NOTE).
 * - 모든 판단은 이 코드가 한다. AI는 이 결과를 문장으로 옮길 뿐이다 (8-6).
 */

import { OBJECTIVES, STAGES, UNITS, type StageId } from "./curriculum";
import { judgeRow, type DiagnosisResult, type ItemRow as DiagItemRow } from "./assessment";
import { moduleById, type Evidence, type Level, type ModuleId, type ObjectiveStatus, type Status } from "./diagnosis";
import { isDone, type MasteryMap } from "./progression";
import { unitKeyOf, unitObjectives, unitTitle, type ObjectiveCheck, type UnitKey, type UnitTestResult } from "./unit-test";

export const GROWTH_NOTE =
  "이 시기 아이들은 수업이 없어도 자라면서 수 감각이 늘어요. 그래서 이 변화가 모두 수업 덕분이라고 볼 수는 없어요. 10문제쯤으로 잰 결과라 하루 컨디션에 따라 달라질 수도 있어요.";

// ───────────────────────── 한 목표의 전후 ─────────────────────────

export type Change = "up" | "same" | "down" | "new" | "unmeasured";

const RANK: Record<Level, number> = { not_yet: 0, practicing: 1, can: 2 };

/** 전후 한 쪽(계산이나 생각)의 변화. 둘 다 직접 확인했을 때만 오르내림을 말한다 */
export function changeOf(before: Status, after: Status): Change {
  if (after.evidence !== "confirmed") return "unmeasured";
  if (before.evidence !== "confirmed") return "new";
  const d = RANK[after.level] - RANK[before.level];
  return d > 0 ? "up" : d < 0 ? "down" : "same";
}

export const CHANGE_LABEL: Record<Change, string> = { up: "올라감", same: "그대로", down: "내려감", new: "새로 확인", unmeasured: "재지 않음" };

// ───────────────────────── 영역(단원) 요약 ─────────────────────────

export type AreaLevel = { level: Level | null; evidence: Evidence };

/**
 * 단원 하나의 수준: 그 진단에서 계산을 직접 확인한 목표로 정한다.
 * 모두 할 수 있어요 → 할 수 있어요, 하나라도 할 수 있어요·연습 중 → 연습 중, 아니면 아직.
 * 직접 확인한 목표가 없고 추정만 있으면 '할 수 있어요(추정)', 아무것도 없으면 재지 않음(level null).
 */
export function areaLevel(objectiveIds: string[], statuses: Record<string, ObjectiveStatus>): AreaLevel {
  const calc = objectiveIds.map((id) => statuses[id]?.calc).filter((s): s is Status => Boolean(s));
  const confirmed = calc.filter((s) => s.evidence === "confirmed");
  if (confirmed.length) {
    if (confirmed.every((s) => s.level === "can")) return { level: "can", evidence: "confirmed" };
    if (confirmed.some((s) => s.level !== "not_yet")) return { level: "practicing", evidence: "confirmed" };
    return { level: "not_yet", evidence: "confirmed" };
  }
  if (calc.some((s) => s.evidence === "inferred" && s.level === "can")) return { level: "can", evidence: "inferred" };
  return { level: null, evidence: "unknown" };
}

// ───────────────────────── 생각하는 방법 ─────────────────────────

export type MethodStats = {
  /** 맞힌 계산 문항 수 */
  calcRight: number;
  /** 그중 하나씩 눌러 세어 푼 수 */
  oneByOne: number;
  /** 그중 바로(빠르게, 하나씩 세지 않고) 맞힌 수 */
  quick: number;
  /** 이해 확인(생각) 문항: 맞힘 / 낸 수 */
  thinkRight: number;
  thinkTotal: number;
  /** 확인된 오개념 (함정 답) */
  misconceptions: string[];
};

/** 진단 한 번의 문항 줄 → 방법 통계 (준비 운동·마무리 문항 제외) */
export function methodStats(rows: DiagItemRow[]): MethodStats {
  const judged = rows.filter((r) => r.answered_at && r.module_id !== "warmup" && r.module_id !== "finish").map((r) => ({ r, j: judgeRow(r) }));
  const calcRight = judged.filter(({ j }) => j.target === "calc" && j.verdict !== "wrong");
  const think = judged.filter(({ j }) => j.target === "think");
  return {
    calcRight: calcRight.length,
    oneByOne: calcRight.filter(({ r }) => r.counted_one_by_one).length,
    quick: calcRight.filter(({ j }) => j.verdict === "strong").length,
    thinkRight: think.filter(({ j }) => j.verdict !== "wrong").length,
    thinkTotal: think.length,
    misconceptions: [...new Set(judged.map(({ j }) => j.misconceptionId).filter((x): x is string => Boolean(x)))],
  };
}

export type MethodChange = {
  before: MethodStats;
  after: MethodStats;
  /** 부모용 한 줄씩 (숫자에서 바로 만든 문장) */
  lines: string[];
};

const pct = (n: number, d: number) => (d === 0 ? null : Math.round((n / d) * 100));

export function methodChange(before: MethodStats, after: MethodStats): MethodChange {
  const lines: string[] = [];
  const ob = [pct(before.oneByOne, before.calcRight), pct(after.oneByOne, after.calcRight)];
  if (ob[0] !== null && ob[1] !== null) {
    if (ob[1] < ob[0]) lines.push(`맞힌 계산 문제를 하나씩 눌러 세어 푼 비율이 ${ob[0]}%에서 ${ob[1]}%로 줄었어요. 수를 한눈에 보거나 이어 세기 시작한 신호예요.`);
    else if (ob[1] > ob[0]) lines.push(`하나씩 눌러 세어 푼 비율이 ${ob[0]}%에서 ${ob[1]}%로 늘었어요. 더 어려운 문제에서 꼼꼼히 세는 방법을 쓴 것일 수 있어요.`);
    else lines.push(`하나씩 눌러 세어 푼 비율은 ${ob[1]}%로 처음과 같아요.`);
  }
  const q = [pct(before.quick, before.calcRight), pct(after.quick, after.calcRight)];
  if (q[0] !== null && q[1] !== null && q[0] !== q[1]) lines.push(`맞힌 계산 문제 중 바로 맞힌 비율: ${q[0]}% → ${q[1]}%.`);
  if (before.thinkTotal > 0 || after.thinkTotal > 0) {
    lines.push(`이해를 확인하는 문제(이야기·자룡이 실수 찾기·방법 고르기): 처음 ${before.thinkTotal}개 중 ${before.thinkRight}개 → 지금 ${after.thinkTotal}개 중 ${after.thinkRight}개를 맞혔어요.`);
  }
  const gone = before.misconceptions.filter((m) => !after.misconceptions.includes(m));
  if (gone.length) lines.push(`처음에 보인 헷갈림 ${gone.length}개가 이번에는 나오지 않았어요.`);
  return { before, after, lines };
}

// ───────────────────────── 학기(사후 진단) 비교 ─────────────────────────

export type ObjectiveRow = {
  id: string;
  calc: string;
  before: ObjectiveStatus;
  after: ObjectiveStatus;
  calcChange: Change;
  thinkChange: Change;
};

export type AreaRow = {
  stage: StageId;
  unit: UnitKey;
  title: string;
  before: AreaLevel;
  after: AreaLevel;
  change: Change;
  objectives: ObjectiveRow[];
};

export type TermComparison = {
  /** 문항을 맞힌(2개 이상) 가장 높은 단계 */
  reachBefore: StageId | null;
  reachAfter: StageId | null;
  areas: AreaRow[];
  counts: Record<Change, number>;
  method: MethodChange;
  /** 남은 과제: 사후 진단에서 직접 확인했는데 아직 '할 수 있어요'가 아닌 목표 + 남은 오개념 */
  remaining: { objectiveId: string; calc: string; misconceptions: string[] }[];
  growthNote: string;
};

type Measured = { result: DiagnosisResult; rows: DiagItemRow[] };

/** 묶음에서 2개 이상 맞힌 가장 높은 단계 */
export function reachOf(result: DiagnosisResult): StageId | null {
  const good = result.modules.filter((m) => m.correct >= 2).map((m) => moduleById(m.moduleId as ModuleId).stage);
  return good.length ? (Math.max(...good) as StageId) : null;
}

const areaChange = (b: AreaLevel, a: AreaLevel): Change => {
  if (a.level === null || a.evidence !== "confirmed") return "unmeasured";
  if (b.level === null || b.evidence !== "confirmed") return "new";
  const d = RANK[a.level] - RANK[b.level];
  return d > 0 ? "up" : d < 0 ? "down" : "same";
};

const misText = (id: string) => OBJECTIVES.find((o) => o.id === id.split(":")[0])?.misconceptions.find((m) => m.id === id)?.text ?? null;

/** 처음 진단과 사후 진단 비교. 두 진단 중 한 번이라도 잰 단원만 보여 준다 */
export function compareDiagnoses(first: Measured, post: Measured): TermComparison {
  const areas: AreaRow[] = [];
  for (const u of UNITS) {
    const unit = unitKeyOf(u.stage, u.no);
    const ids = unitObjectives(unit);
    const before = areaLevel(ids, first.result.statuses);
    const after = areaLevel(ids, post.result.statuses);
    if (before.evidence !== "confirmed" && after.evidence !== "confirmed") continue;
    const objectives: ObjectiveRow[] = ids
      .map((id) => {
        const b = first.result.statuses[id];
        const a = post.result.statuses[id];
        const o = OBJECTIVES.find((x) => x.id === id)!;
        return { id, calc: o.calc, before: b, after: a, calcChange: changeOf(b.calc, a.calc), thinkChange: changeOf(b.think, a.think) };
      })
      .filter((o) => o.before.calc.evidence === "confirmed" || o.after.calc.evidence === "confirmed" || o.before.think.evidence === "confirmed" || o.after.think.evidence === "confirmed");
    areas.push({ stage: u.stage, unit, title: u.title, before, after, change: areaChange(before, after), objectives });
  }
  const counts: Record<Change, number> = { up: 0, same: 0, down: 0, new: 0, unmeasured: 0 };
  for (const a of areas) counts[a.change] += 1;

  const remaining = OBJECTIVES.filter((o) => {
    const s = post.result.statuses[o.id];
    return s && ((s.calc.evidence === "confirmed" && s.calc.level !== "can") || (s.think.evidence === "confirmed" && s.think.level !== "can"));
  }).map((o) => ({
    objectiveId: o.id,
    calc: o.calc,
    misconceptions: (post.result.statuses[o.id]?.misconceptions ?? []).map(misText).filter((t): t is string => Boolean(t)),
  }));

  return {
    reachBefore: reachOf(first.result),
    reachAfter: reachOf(post.result),
    areas,
    counts,
    method: methodChange(methodStats(first.rows), methodStats(post.rows)),
    remaining,
    growthNote: GROWTH_NOTE,
  };
}

// ───────────────────────── 단원 비교 (진단 → 단원 평가) ─────────────────────────

export type UnitObjectiveRow = {
  id: string;
  calc: string;
  think: string;
  /** 처음 진단에서 (없으면 재지 않음) */
  before: ObjectiveStatus | null;
  /** 이 앱 수업으로 배웠는지 */
  taught: boolean;
  /** 단원 평가 결과 (가장 최근 평가에서 이 목표를 본 것) */
  check: ObjectiveCheck | null;
  /** 지금 학습목표 상태가 '다 됨'인지 */
  doneNow: boolean;
  /** 지금 남은 오개념 문장 */
  openMisconceptions: string[];
};

export type UnitTestBrief = { finishedAt: string; retest: boolean; result: UnitTestResult };

export type UnitComparison = {
  unit: UnitKey;
  title: string;
  stage: StageId;
  stageTitle: string;
  /** 처음 진단에서의 단원 수준 (없으면 재지 않음) */
  before: AreaLevel;
  /** 첫 단원 평가 결과로 본 단원 수준 */
  after: AreaLevel;
  objectives: UnitObjectiveRow[];
  /** 끝난 평가들 (오래된 것부터) */
  tests: UnitTestBrief[];
  /** 지금 모두 통과했는지 (가장 최근 평가에서 놓친 목표가 없음) */
  passedNow: boolean;
  /** 하나씩 세어 맞힌 목표 (평가에서) */
  oneByOne: string[];
};

/** 단원 평가 결과 → 목표 상태 모양 (전후 비교용) */
function statusFromCheck(c: ObjectiveCheck): ObjectiveStatus {
  return {
    calc: c.calc === null ? { level: "not_yet", evidence: "unknown" } : { level: c.calc === "pass" ? "can" : "practicing", evidence: "confirmed" },
    think: c.think === null ? { level: "not_yet", evidence: "unknown" } : { level: c.think === "pass" ? "can" : "practicing", evidence: "confirmed" },
    misconceptions: c.misconceptions,
  };
}

/**
 * 단원 결과: 처음 진단(있으면) → 수업 → 단원 평가.
 * tests: 이 단원의 끝난 평가들. 첫 평가를 '뒤'로 쓰고, 다시 보는 평가로 놓친 목표가 어떻게 됐는지 이어 보여 준다.
 */
export function compareUnit(unit: UnitKey, firstDiagnosis: DiagnosisResult | null, tests: UnitTestBrief[], mastery: MasteryMap, taught: Set<string>): UnitComparison {
  const ids = unitObjectives(unit);
  const sorted = [...tests].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const firstFull = sorted.find((t) => !t.retest) ?? sorted[0] ?? null;
  const latestCheck = (id: string): ObjectiveCheck | null => {
    for (let i = sorted.length - 1; i >= 0; i--) {
      const c = sorted[i].result.objectives.find((o) => o.objectiveId === id);
      if (c) return c;
    }
    return null;
  };
  const afterStatuses: Record<string, ObjectiveStatus> = {};
  for (const c of firstFull?.result.objectives ?? []) afterStatuses[c.objectiveId] = statusFromCheck(c);
  const [stage] = unit.split("-").map(Number) as [StageId];
  const latest = sorted[sorted.length - 1];
  return {
    unit,
    title: unitTitle(unit),
    stage,
    stageTitle: STAGES.find((s) => s.id === stage)?.title ?? `${stage}단계`,
    before: firstDiagnosis ? areaLevel(ids, firstDiagnosis.statuses) : { level: null, evidence: "unknown" },
    after: areaLevel(ids, afterStatuses),
    objectives: ids.map((id) => {
      const o = OBJECTIVES.find((x) => x.id === id)!;
      const m = mastery.get(id);
      return {
        id,
        calc: o.calc,
        think: o.think,
        before: firstDiagnosis?.statuses[id] ?? null,
        taught: taught.has(id),
        check: latestCheck(id),
        doneNow: m ? isDone(m) : false,
        openMisconceptions: (m?.misconceptions ?? []).map(misText).filter((t): t is string => Boolean(t)),
      };
    }),
    tests: sorted,
    passedNow: Boolean(latest) && latest.result.missed.length === 0,
    oneByOne: (firstFull?.result.objectives ?? []).filter((c) => c.countedOneByOne).map((c) => c.objectiveId),
  };
}

export const LEVEL_WORD: Record<Level, string> = { not_yet: "아직", practicing: "연습 중", can: "할 수 있어요" };

/** 영역 수준을 한 낱말로 */
export function areaWord(a: AreaLevel): string {
  if (a.level === null) return "재지 않음";
  return a.evidence === "inferred" ? `${LEVEL_WORD[a.level]}(추정)` : LEVEL_WORD[a.level];
}

// ───────────────────────── 숫자로 만든 요약 (AI가 없거나 실패할 때) ─────────────────────────

const stageName = (s: StageId | null) => (s === null ? null : (STAGES.find((x) => x.id === s)?.title ?? `${s}단계`));
const listIds = (xs: string[], n = 2) => (xs.length > n ? `${xs.slice(0, n).join(", ")} 등` : xs.join(", "));

/** 학기 결과 요약 (부모용 3~4문장) */
export function termTemplate(cmp: TermComparison): string {
  const out: string[] = [];
  const before = stageName(cmp.reachBefore);
  const after = stageName(cmp.reachAfter);
  if (after && after !== before) out.push(`처음에는 ${before ? `‘${before}’ 단계` : "어느 단계에서도"} 문제를 맞혔는데, 이번에는 ‘${after}’ 단계 문제까지 맞혔어요.`);
  if (cmp.counts.up > 0) out.push(`처음 진단과 견주어 ${cmp.counts.up}개 단원이 올라갔어요.`);
  else if (!(after && after !== before)) out.push("단원별 수준은 처음 진단과 크게 달라지지 않았어요.");
  if (cmp.counts.new > 0) out.push(`처음에는 재지 않았던 ${cmp.counts.new}개 단원도 새로 확인했어요.`);
  if (cmp.counts.down > 0) out.push(`${cmp.counts.down}개 단원은 이번에 더 낮게 나왔는데, 문제가 적어 그날 컨디션 때문일 수도 있어요.`);
  if (cmp.remaining.length) out.push(`${listIds(cmp.remaining.map((r) => `‘${r.calc}’`))} 목표는 아직 다지는 중이에요.`);
  else out.push("이번에 확인한 목표는 모두 ‘할 수 있어요’였어요.");
  return out.slice(0, 4).join(" ");
}

/** 단원 결과 요약 (부모용 2~4문장) */
export function unitTemplate(uc: UnitComparison): string {
  const out: string[] = [];
  const checked = uc.objectives.filter((o) => o.check);
  const passed = checked.filter((o) => o.check!.calc !== "miss" && o.check!.think !== "miss");
  if (uc.passedNow) out.push(`‘${uc.title}’ 단원 평가에서 목표 ${uc.objectives.length}개를 모두 확인했어요.`);
  else out.push(`‘${uc.title}’ 단원 평가에서 목표 ${checked.length}개 중 ${passed.length}개를 확인했고, 나머지는 다음 수업에서 자룡이와 다시 배워요.`);
  if (uc.tests.length > 1) out.push(`처음 놓친 목표는 다시 보는 평가로 한 번 더 확인했어요.`);
  if (uc.oneByOne.length) out.push("몇몇 문제는 하나씩 세어서 맞혔어요. 다음에는 한눈에 보거나 이어 세는 방법도 함께 연습해요.");
  const mis = [...new Set(uc.objectives.flatMap((o) => o.openMisconceptions))];
  if (mis.length) out.push(`아직 남은 헷갈림은 ‘${mis[0]}’${mis.length > 1 ? ` 외 ${mis.length - 1}개` : ""}예요.`);
  return out.slice(0, 4).join(" ");
}

/** AI에 보낼 학기 결과 사실 (이름·아이 글 없음) */
export function termFacts(cmp: TermComparison) {
  return {
    맞힌가장높은단계: { 처음: stageName(cmp.reachBefore), 지금: stageName(cmp.reachAfter) },
    단원: cmp.areas.map((a) => ({ 단원: a.title, 처음: areaWord(a.before), 지금: areaWord(a.after), 변화: CHANGE_LABEL[a.change] })),
    변화수: { 올라감: cmp.counts.up, 그대로: cmp.counts.same, 내려감: cmp.counts.down, 새로확인: cmp.counts.new },
    생각하는방법: cmp.method.lines,
    남은과제: cmp.remaining.map((r) => ({ 목표: r.calc, 헷갈림: r.misconceptions })),
  };
}

/** AI에 보낼 단원 결과 사실 (이름·아이 글 없음) */
export function unitFacts(uc: UnitComparison) {
  const word = (c: "pass" | "miss" | null | undefined) => (c === "pass" ? "맞힘" : c === "miss" ? "놓침" : null);
  return {
    단원: uc.title,
    단계: uc.stageTitle,
    처음진단단원수준: areaWord(uc.before),
    첫평가단원수준: areaWord(uc.after),
    지금모두통과: uc.passedNow,
    목표: uc.objectives.map((o) => ({
      목표: o.calc,
      수업으로배움: o.taught,
      평가계산: word(o.check?.calc),
      평가생각: word(o.check?.think),
      힌트듣고고침: o.check?.neededHint ?? false,
      지금다됨: o.doneNow,
      남은헷갈림: o.openMisconceptions,
    })),
    평가: uc.tests.map((t) => ({ 다시보기: t.retest, 문제수: t.result.total, 맞힌수: t.result.right, 놓친목표수: t.result.missed.length })),
    하나씩세어맞힌목표수: uc.oneByOne.length,
  };
}
