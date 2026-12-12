/**
 * 획순 점수: 글자 하나를 100점으로 보고, 한 획당 100 ÷ 총획수 점을 준다.
 * 한 번에 맞힌 획은 만점, 한 번 틀린 획은 절반, 두 번 이상 틀린 획은 0점.
 */
export function strokePoints(mistakesOnStroke: number) {
  if (mistakesOnStroke <= 0) return 1;
  if (mistakesOnStroke === 1) return 0.5;
  return 0;
}

export function strokeScore(mistakesPerStroke: number[]) {
  const n = mistakesPerStroke.length;
  if (n === 0) return 0;
  const sum = mistakesPerStroke.reduce((acc, m) => acc + strokePoints(m), 0);
  return Math.round((sum / n) * 100);
}

export function average(nums: number[]) {
  if (nums.length === 0) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

/** 퀴즈 문제를 날마다 같은 순서로 섞기 위한 간단한 시드 난수 */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
