/**
 * O,X 퀴즈 규칙: 도전 크기, 점수 계산, 문제 고르기.
 * 점수는 도전 한 번마다 100점 만점으로 매기고 날짜별로 남긴다. 누적 점수와 보너스는 없다.
 * 화면과 서버가 함께 쓴다. 정답은 여기 없다 (content/ox-quiz/questions.ts는 서버에서만 읽는다).
 */

/** 아이가 누르는 답. T = 세모(△) */
export type OxChoice = "O" | "X" | "T";

export const OX_SIZES: readonly number[] = [10, 20, 30];

/** 끝낸 도전 하나의 기록. day는 한국 시간 날짜 글자 (예: 1월 2일 (토)) */
export type OxRecord = { id: string; day: string; total: number; correct: number; score: number };

/** 한 문제 1점으로 센 맞힌 수를 100점 만점으로 바꾼다 */
export function roundScore(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

export type SeenInfo = { seen: boolean; everCorrect: boolean };

/**
 * 도전에 낼 문제를 고른다.
 * 처음 보는 문제를 먼저, 그다음 아직 한 번도 못 맞힌 문제, 마지막으로 맞혀 본 문제 순서로 채우고 섞는다.
 */
export function pickQuestions(pool: number[], history: Map<number, SeenInfo>, size: number, rand: () => number = Math.random): number[] {
  const shuffle = <T,>(xs: T[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const fresh = pool.filter((id) => !history.get(id)?.seen);
  const missed = pool.filter((id) => history.get(id)?.seen && !history.get(id)?.everCorrect);
  const known = pool.filter((id) => history.get(id)?.everCorrect);
  const ordered = [...shuffle(fresh), ...shuffle(missed), ...shuffle(known)];
  return shuffle(ordered.slice(0, size));
}
