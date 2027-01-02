/**
 * O,X 퀴즈 규칙: 도전 크기, 점수 계산, 문제 고르기.
 * 점수는 도전 한 번마다 100점 만점으로 매기고 날짜별로 남긴다. 누적 점수와 보너스는 없다.
 * 화면과 서버가 함께 쓴다. 정답은 여기 없다 (content/ox-quiz/questions.ts는 서버에서만 읽는다).
 */

/** 아이가 누르는 답. T = 세모(△) */
export type OxChoice = "O" | "X" | "T";

export const OX_SIZES: readonly number[] = [3, 5, 10];

/** 끝낸 도전 하나의 기록. day는 한국 시간 날짜 글자 (예: 1월 2일 (토)) */
export type OxRecord = { id: string; day: string; total: number; correct: number; score: number };

/** 한 문제 1점으로 센 맞힌 수를 100점 만점으로 바꾼다 */
export function roundScore(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

export type SeenInfo = { seen: boolean; everCorrect: boolean };

/** subject가 null이면 상식 문제 */
export type PoolItem = { id: number; subject: string | null };

/**
 * 도전에 낼 문제를 고른다.
 * 과목을 섞어 한 문제씩 돌아가며 내고(3문제 = 세 과목, 5문제 = 다섯 과목), 10문제면 나머지 절반은 상식 문제로 채운다.
 * 묶음 안에서는 처음 보는 문제, 아직 못 맞힌 문제, 맞혀 본 문제 순서로 고른다.
 * 그 과목에 처음 보는 문제가 없으면 처음 보는 다른 문제를 먼저 낸다.
 */
export function pickQuestions(pool: PoolItem[], history: Map<number, SeenInfo>, size: number, rand: () => number = Math.random): number[] {
  const shuffle = <T,>(xs: T[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const rank = (q: PoolItem) => {
    const h = history.get(q.id);
    return !h?.seen ? 0 : h.everCorrect ? 2 : 1;
  };
  const left = shuffle(pool).sort((a, b) => rank(a) - rank(b));
  const subjects = shuffle([...new Set(pool.map((q) => q.subject))].filter((s) => s !== null));
  const picked: number[] = [];
  while (picked.length < size && left.length) {
    const want = subjects[picked.length] ?? null;
    const own = left.findIndex((q) => q.subject === want);
    const at = own < 0 || rank(left[own]) > rank(left[0]) ? 0 : own;
    picked.push(left.splice(at, 1)[0].id);
  }
  return shuffle(picked);
}
