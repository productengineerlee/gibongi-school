/**
 * O,X 퀴즈 규칙: 도전 크기와 보너스, 점수 계산, 보상, 문제 고르기.
 * 화면과 서버가 함께 쓴다. 정답은 여기 없다 (content/ox-quiz/questions.ts는 서버에서만 읽는다).
 */

/** 아이가 누르는 답. T = 세모(△) */
export type OxChoice = "O" | "X" | "T";

export const OX_SIZES = [
  { size: 10, mult: 1 },
  { size: 20, mult: 1.2 },
  { size: 30, mult: 1.5 },
] as const;

export const OX_REWARDS = [
  { key: "pogo10", cost: 300, label: "포켓몬고 10분 게임하기" },
  { key: "movie", cost: 500, label: "포켓몬 영화 1편 보기" },
  { key: "wish", cost: 1000, label: "소원 1개 들어주기" },
] as const;

export type OxRewardKey = (typeof OX_REWARDS)[number]["key"];

export function sizeMult(size: number): number {
  return OX_SIZES.find((s) => s.size === size)?.mult ?? 1;
}

export function multLabel(mult: number) {
  return `×${mult}`;
}

/** 맞힌 수를 100점 만점으로 바꾼다 */
export function roundScore(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

/** 누적에 더할 점수: 100점 환산 점수 × 도전 크기 보너스 (10문제 ×1, 20문제 ×1.2, 30문제 ×1.5) */
export function addedPoints(score: number, size: number): number {
  return Math.round(score * sizeMult(size));
}

export function findReward(key: string) {
  return OX_REWARDS.find((r) => r.key === key) ?? null;
}

/** 보상 지도에서 다음 목표 (가장 싼 것부터, 아직 점수가 모자란 첫 보상) */
export function nextReward(balance: number) {
  return OX_REWARDS.find((r) => r.cost > balance) ?? null;
}

/** 점수가 before에서 after로 오르며 새로 쓸 수 있게 된 보상 */
export function newlyReached(before: number, after: number) {
  return OX_REWARDS.filter((r) => before < r.cost && after >= r.cost);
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
