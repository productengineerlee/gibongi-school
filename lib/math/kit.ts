import type { Card, Fig, Q, Rand } from "./types";

/** 초등수학 문제를 만들 때 함께 쓰는 도움 함수 */

export function seededRand(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export function shuffled<T>(r: Rand, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}
/** 조건에 맞을 때까지 다시 뽑는다 */
export function until<T>(make: () => T, ok: (x: T) => boolean): T {
  for (let i = 0; i < 5000; i++) {
    const x = make();
    if (ok(x)) return x;
  }
  throw new Error("until: 조건에 맞는 수를 찾지 못했다");
}

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
export const divisors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => n % i === 0);

/** 조사 고르기: j("사과", "은/는"), j(7, "을/를"), j("{2/3}", "이/가") */
export function j(word: string | number, pair: string): string {
  const w = String(word);
  const [a, b] = pair.split("/");
  let s = w.replace(/[)}\]'"]+$/, "");
  const frac = w.match(/\{(?:\d+ )?(\d+)\/\d+\}$/);
  if (frac) s = frac[1];
  const last = s.slice(-1);
  let batchim = false;
  let rieul = false;
  if (/[0-9]/.test(last)) {
    batchim = "013678".includes(last);
    rieul = "178".includes(last);
  } else if (/[가-힣]/.test(last)) {
    const code = (last.charCodeAt(0) - 0xac00) % 28;
    batchim = code !== 0;
    rieul = code === 8;
  } else {
    // 단위 읽기: kg·g은 '그램'(받침 있음), t은 '톤'(받침 있음), 나머지(cm, mL, °, % …)는 받침 없음
    batchim = /(^|[^m])[gt]$/.test(s) || /mg$/.test(s);
  }
  if (a === "으로" && rieul) return w + b;
  return w + (batchim ? a : b);
}

/** 숫자·분수 바로 뒤의 조사를 읽는 소리에 맞춘다: "3를" → "3을", "{2/5}이에요" → "{2/5}예요" */
const PAIRS = ["이에요/예요", "이라고/라고", "으로/로", "을/를", "은/는", "이/가", "과/와"];
const AFTER_NUMBER = /(\{[^{}]+\}|\d|(?<=\d )(?:kg|g|t|mL|L|km|cm|mm|m)[²³]?)(이에요|예요|이라고|라고|으로|로|을|를|은|는|이|가|과|와)(?=[\s.,?!]|$)/g;
export const fix = (s: string) => s.replace(AFTER_NUMBER, (_, n: string, p: string) => j(n, PAIRS.find((x) => x.split("/").includes(p))!));

/** 분수 글 */
export const f = (n: number | string, d: number | string) => `{${n}/${d}}`;
export const mf = (w: number | string, n: number | string, d: number | string) => `{${w} ${n}/${d}}`;
/** 분수 답을 화면 글로 */
export const show = (ans: string) => (ans.includes("/") ? `{${ans}}` : ans);
/** 약분한 답 "n/d" (자연수면 "3") */
export function red(n: number, d: number): string {
  const g = gcd(n, d);
  return d === g ? String(n / g) : `${n / g}/${d / g}`;
}
/** 약분하고 대분수로 바꾼 답 */
export function mix(n: number, d: number): string {
  const g = gcd(n, d);
  const [a, b] = [n / g, d / g];
  if (b === 1) return String(a);
  return a > b ? `${Math.floor(a / b)} ${a % b}/${b}` : `${a}/${b}`;
}
/** 약분하지 않고 대분수로 */
export function mixRaw(n: number, d: number): string {
  if (n % d === 0) return String(n / d);
  return n > d ? `${Math.floor(n / d)} ${n % d}/${d}` : `${n}/${d}`;
}
/** 정수 x를 소수 p자리로: dc(27, 1) = "2.7". 끝의 0은 지운다 */
export function dc(x: number, p: number): string {
  if (p === 0) return String(x);
  const s = String(Math.abs(x)).padStart(p + 1, "0");
  const t = `${s.slice(0, -p)}.${s.slice(-p)}`.replace(/0+$/, "").replace(/\.$/, "");
  return (x < 0 ? "-" : "") + t;
}
export const won = (n: number) => n.toLocaleString("en-US");

const tidy = (q: Q): Q => ({ ...q, q: fix(q.q), hint: fix(q.hint), solve: fix(q.solve) });
type Extra = Partial<Pick<Q, "fig" | "unit" | "fields" | "exact">>;
/** 써넣는 문제 */
export const ask = (q: string, answer: string | number, hint: string, solve: string, x: Extra = {}): Q => tidy({ q, answer: String(answer), hint, solve, ...x });
/** 고르는 문제. wrong에서 정답과 같은 것은 뺀다 */
export function choose(r: Rand, q: string, answer: string | number, wrong: (string | number)[], hint: string, solve: string, x: Extra = {}): Q {
  const a = String(answer);
  const others = [...new Set(wrong.map(String))].filter((w) => w !== a);
  return tidy({ q, answer: a, choices: shuffled(r, [a, ...shuffled(r, others).slice(0, 3)]), hint, solve, ...x });
}
/** 순서가 정해진 보기 (>, =, < 등) */
export const chooseIn = (q: string, answer: string, choices: string[], hint: string, solve: string, x: Extra = {}): Q => tidy({ q, answer, choices, hint, solve, ...x });
export const cmp = (a: number, b: number) => (a > b ? ">" : a < b ? "<" : "=");
export const SIGNS = [">", "=", "<"];
/** 맞아요/틀려요 */
export const ox = (q: string, yes: boolean, hint: string, solve: string, x: Extra = {}): Q => tidy({ q, answer: yes ? "맞아요" : "틀려요", choices: ["맞아요", "틀려요"], hint, solve, ...x });

export const card = (title: string, body: string, fig?: Fig): Card => ({ title, body: fix(body), fig });

/** 세로셈 그림 */
export const col = (...rows: (string | number)[]): Fig => ({ k: "col", rows: rows.map(String) });
/** 분수 막대 한 줄 */
export const bars = (...rows: [number, number, string?][]): Fig => ({ k: "bars", rows: rows.map(([n, d, label]) => ({ n, d, label })) });
export const pie = (...items: [number, number][]): Fig => ({ k: "pie", items: items.map(([n, d]) => ({ n, d })) });
export const row = (...figs: Fig[]): Fig => ({ k: "row", figs });
export const table = (rows: (string | number)[][], head: "row" | "col" | "both" = "row"): Fig => ({ k: "table", rows: rows.map((x) => x.map(String)), head });

export const NAMES = ["민서", "지호", "하윤", "도윤", "서아", "준우", "유나", "시우"];
export const PLACES = ["일", "십", "백", "천", "만", "십만", "백만", "천만", "억", "십억", "백억", "천억", "조"];
