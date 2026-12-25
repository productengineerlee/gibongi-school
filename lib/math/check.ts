import type { Q } from "./types";

/** 답 확인. 분수는 값이 같으면 맞고, exact면 모양(기약분수, 대분수)까지 같아야 한다. */
type Num = { w: number | null; n: number; d: number };

export function parseNum(s: string): Num | null {
  const t = s.trim().replace(/,/g, "");
  const m = t.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (m) return Number(m[3]) === 0 ? null : { w: m[1] === undefined ? null : Number(m[1]), n: Number(m[2]), d: Number(m[3]) };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const [a, b = ""] = t.split(".");
  return { w: null, n: Number(a + b), d: 10 ** b.length };
}
const top = (x: Num) => (x.w ?? 0) * x.d + x.n;

function same(given: string, answer: string, exact?: boolean): boolean {
  const g = parseNum(given);
  const a = parseNum(answer);
  if (!g || !a) return given.trim() === answer.trim();
  if (exact && answer.includes("/")) return (g.w || null) === (a.w || null) && g.n === a.n && g.d === a.d;
  return top(g) * a.d === top(a) * g.d;
}

export function isRight(q: Q, given: string): boolean {
  if (q.choices) return given === q.answer;
  const g = given.split("|");
  const a = q.answer.split("|");
  return g.length === a.length && a.every((x, i) => same(g[i], x, q.exact));
}
/** 값은 맞지만 모양이 다른 경우 (약분을 안 했거나 대분수로 안 바꿈) */
export const nearlyRight = (q: Q, given: string) => !!q.exact && !isRight(q, given) && isRight({ ...q, exact: false }, given);
