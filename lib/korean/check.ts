/**
 * 시작 단계 찾기 규칙. 화면 없이 검사할 수 있게 순수 함수로 두고, 검사 스크립트가 쓰므로 다른 파일을 불러오지 않는다.
 *
 * 1. 한글 읽기 세 묶음을 쉬운 것부터 본다. 막히면 그 묶음의 차시부터 한글 기초를 배운다.
 * 2. 다 읽으면 낱말 열 단계를 반씩 좁혀 가며 처음 막히는 단계를 찾는다.
 * 묶음과 단계마다 두 문제를 내고, 하나만 맞히면 한 문제를 더 내서 정한다.
 */

/** 묶음마다 쓰는 문제: [차시, 듣고 고를 글자나 읽을 낱말]. from은 막혔을 때 시작할 차시 */
export const CHECK_BASE: { from: number; questions: [lesson: number, kind: "listen" | "read", what: string][] }[] = [
  { from: 1, questions: [[3, "listen", "나"], [3, "read", "오리"], [5, "read", "포도"]] },
  { from: 7, questions: [[7, "listen", "감"], [7, "read", "공"], [8, "read", "수박"]] },
  { from: 9, questions: [[9, "read", "딸기"], [10, "listen", "과"], [10, "read", "돼지"]] },
];
export const LAST_STEP = 10;
/** 나올 수 있는 가장 많은 문제 수 */
export const CHECK_MAX = 19;

export type CheckAt = { kind: "base"; group: number } | { kind: "word"; step: number };
/** base: 한글 기초를 시작할 차시 (0이면 기초는 필요 없음), step: 낱말을 시작할 단계 */
export type CheckResult = { base: number; step: number };
/** lo~hi: 처음 막히는 단계가 있을 수 있는 곳. hi가 LAST_STEP+1이면 막히는 단계가 없을 수도 있다 */
export type CheckState = { at: CheckAt; hit: number; miss: number; lo: number; hi: number; result: CheckResult | null };

export const startCheck = (): CheckState => ({ at: { kind: "base", group: 0 }, hit: 0, miss: 0, lo: 1, hi: LAST_STEP + 1, result: null });

export function answerCheck(s: CheckState, ok: boolean): CheckState {
  const hit = s.hit + (ok ? 1 : 0);
  const miss = s.miss + (ok ? 0 : 1);
  if (hit < 2 && miss < 2) return { ...s, hit, miss };
  const passed = hit === 2;
  let { lo, hi } = s;
  if (s.at.kind === "base") {
    if (!passed) return { ...s, hit, miss, result: { base: CHECK_BASE[s.at.group].from, step: 1 } };
    if (s.at.group + 1 < CHECK_BASE.length) return { ...s, at: { kind: "base", group: s.at.group + 1 }, hit: 0, miss: 0 };
  } else if (passed) lo = s.at.step + 1;
  else hi = s.at.step;
  if (lo >= hi) return { ...s, hit, miss, lo, hi, result: { base: 0, step: Math.min(lo, LAST_STEP) } };
  return { at: { kind: "word", step: Math.floor((lo + hi) / 2) }, hit: 0, miss: 0, lo, hi, result: null };
}
