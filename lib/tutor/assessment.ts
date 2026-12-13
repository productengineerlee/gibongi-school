/**
 * 진단 기록(문항 한 줄씩) ↔ 진단 규칙(diagnosis.ts) 연결. DB를 모르는 순수 함수만 둔다.
 * 서버 액션과 개발용 미리보기가 같은 엔진을 쓴다.
 *
 * 정답은 저장하지 않는다: 문항은 (칸, 씨앗)만 저장하고, 채점할 때 같은 씨앗으로 문항을 다시 만든다.
 */

import {
  computeStartPoint,
  computeStatuses,
  finishSlot,
  judge,
  makeItem,
  moduleById,
  moduleMove,
  FIRST_MODULE,
  MODULES,
  nextModule,
  publicItem,
  stopReason,
  type DiagnosisItem,
  type Judged,
  type ModuleId,
  type ModuleResult,
  type ObjectiveStatus,
  type PublicItem,
  type StartPoint,
  type StopReason,
} from "./diagnosis";

/** 준비 운동 1 + 묶음 3개×3 + 마무리 1 */
export const EXPECTED_ITEMS = 11;

export type ItemRow = {
  idx: number;
  /** "warmup" | 묶음 번호 | "finish" */
  module_id: string;
  slot_id: string;
  item_seed: number;
  given: string | null;
  seconds: number | null;
  counted_one_by_one: boolean;
  refused: boolean;
  answered_at: string | null;
};

export type AnswerInput = {
  given: string | null;
  seconds: number;
  countedOneByOne: boolean;
  refused: boolean;
};

const MODULE_IDS = new Set<string>(MODULES.map((m) => m.id));
const isModule = (id: string): id is ModuleId => MODULE_IDS.has(id);

export function itemOf(row: Pick<ItemRow, "slot_id" | "item_seed">): DiagnosisItem {
  return makeItem(row.slot_id, row.item_seed);
}

export function itemSeed(assessmentSeed: number, idx: number): number {
  return (assessmentSeed * 1000 + idx) >>> 0;
}

/** 답한 문항을 채점한다 (판정은 언제나 다시 계산한다) */
export function judgeRow(row: ItemRow): Judged {
  return judge(itemOf(row), {
    given: row.refused ? null : row.given,
    seconds: row.seconds ?? 0,
    countedOneByOne: row.counted_one_by_one,
    refused: row.refused,
  });
}

/** 묶음 문항만 묶음별로 (준비 운동·마무리 제외) */
export function modulesDone(rows: ItemRow[]): ModuleResult[] {
  const out: ModuleResult[] = [];
  for (const r of rows) {
    if (!r.answered_at || !isModule(r.module_id)) continue;
    const last = out[out.length - 1];
    const j = judgeRow(r);
    if (last && last.moduleId === r.module_id) last.items.push(j);
    else out.push({ moduleId: r.module_id, items: [j] });
  }
  return out;
}

/**
 * 연속 오답이어도 한 단계 아래로 내려갈 수 있으면 멈추지 않고 내려간다 (묶음 중간이면 그 묶음을 접는다).
 * 더 쉬운 문제에서 아는 것을 찾는 것이 진단의 목적이고, 아이도 쉬운 문제로 다시 성공한다.
 * 0단계에서도 연속으로 틀리면 그때 쉬운 마무리 문항으로 끝낸다.
 */
function canStepDown(done: ModuleResult[], first: ModuleId): boolean {
  const last = done[done.length - 1];
  if (!last || moduleMove(last) !== "down") return false;
  const next = nextModule(done, first);
  return next !== null && moduleById(next).stage < moduleById(last.moduleId).stage;
}

export type NextStep = { kind: "item"; module_id: string; slot_id: string } | { kind: "done"; stopReason: StopReason | null };

/**
 * 모든 문항에 답한 기록을 받아 다음 문항(또는 끝)을 정한다.
 * - 지친 신호: 연속 오답이면 쉬운 마무리 문항으로 성공하고 끝낸다. 싫다고 하거나 오래 머뭇거리면 바로 끝낸다.
 */
export function planNext(rows: ItemRow[], first: ModuleId = FIRST_MODULE): NextStep {
  if (rows.length === 0) return { kind: "item", module_id: "warmup", slot_id: "warmup" };
  const last = rows[rows.length - 1];
  const done = modulesDone(rows);
  const judged = done.flatMap((d) => d.items);
  const stop = stopReason(judged);

  if (last.module_id === "finish") return { kind: "done", stopReason: stop };
  if (last.refused && rows.filter((r) => r.refused).length >= 2) return { kind: "done", stopReason: "refused" };

  if (stop === "refused" || stop === "hesitation") return { kind: "done", stopReason: stop };
  if (stop === "wrong_streak") {
    if (!canStepDown(done, first)) return { kind: "item", module_id: "finish", slot_id: finishSlot(done) };
    const down = nextModule(done, first)!;
    return { kind: "item", module_id: down, slot_id: `${down}.1` };
  }

  if (isModule(last.module_id)) {
    const inModule = rows.filter((r) => r.module_id === last.module_id).length;
    if (inModule < 3) return { kind: "item", module_id: last.module_id, slot_id: `${last.module_id}.${inModule + 1}` };
  }
  const next = nextModule(done, first);
  if (next) return { kind: "item", module_id: next, slot_id: `${next}.1` };
  return { kind: "item", module_id: "finish", slot_id: finishSlot(done) };
}

export type DiagnosisResult = {
  statuses: Record<string, ObjectiveStatus>;
  startPoint: StartPoint;
  stopReason: StopReason | null;
  modules: { moduleId: ModuleId; correct: number; strong: number }[];
};

export function computeResult(rows: ItemRow[], stop: StopReason | null): DiagnosisResult {
  const done = modulesDone(rows);
  const statuses = computeStatuses(done);
  return {
    statuses: Object.fromEntries(statuses),
    startPoint: computeStartPoint(done, statuses),
    stopReason: stop,
    modules: done.map((d) => ({
      moduleId: d.moduleId,
      correct: d.items.filter((j) => j.verdict !== "wrong").length,
      strong: d.items.filter((j) => j.verdict === "strong").length,
    })),
  };
}

/** 화면에 보낼 문항 (정답 없음) */
export type ClientItem = {
  idx: number;
  item: PublicItem;
  /** 새 묶음이 시작됨 (준비 운동 다음 첫 묶음 제외) → 화면이 짧게 쉬어 간다 */
  newModule: boolean;
  answered: number;
  expected: number;
};

export function clientItem(rows: ItemRow[], row: ItemRow): ClientItem {
  const prev = rows.filter((r) => r.idx < row.idx);
  const prevModule = prev[prev.length - 1]?.module_id;
  return {
    idx: row.idx,
    item: publicItem(itemOf(row)),
    newModule: isModule(row.module_id) && prevModule !== undefined && prevModule !== "warmup" && prevModule !== row.module_id,
    answered: prev.length,
    expected: EXPECTED_ITEMS,
  };
}

/** 받은 답을 다듬는다 (화면 값은 믿지 않는다) */
export function cleanAnswer(input: AnswerInput): AnswerInput {
  const given = input.refused || input.given === null ? null : String(input.given).slice(0, 40);
  const seconds = Number.isFinite(input.seconds) ? Math.min(Math.max(input.seconds, 0), 600) : 0;
  return { given, seconds, countedOneByOne: Boolean(input.countedOneByOne), refused: Boolean(input.refused) };
}
