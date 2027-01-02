/** 복습 간격 규칙. 초등영어와 초등국어가 함께 쓴다. */

/** [상자, 다시 볼 날, 틀린 횟수]. 상자 1~4는 1·3·7·14일 뒤 복습을 기다리는 중, 5는 익힌 단어 */
export type WordState = [box: number, due: number, misses: number];

export const GAPS = [1, 3, 7, 14] as const;
export const MASTERED = GAPS.length + 1;

const inBox = (box: number, day: number, misses: number): WordState =>
  box >= MASTERED ? [MASTERED, 0, misses] : [box, day + GAPS[box - 1], misses];

/** 복습 한 번: 맞히면 다음 상자, 틀리면 처음 상자 */
export function afterReview([box, , misses]: WordState, ok: boolean, day: number): WordState {
  return ok ? inBox(box + 1, day, misses) : inBox(1, day, misses + 1);
}

/** 처음 만난 단어: 이미 알고 있었고 확인도 맞혔으면 3일 뒤, 아니면 내일 다시 본다 */
export function afterFirst(known: boolean, ok: boolean, day: number): WordState {
  return inBox(known && ok ? 2 : 1, day, ok ? 0 : 1);
}

export function shuffle<T>(xs: T[], rand: () => number = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
