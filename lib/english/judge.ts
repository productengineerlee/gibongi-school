import type { EnglishWord } from "@/content/english/words";

/**
 * 따라 말하기를 세 단계로 나눈다: good 알아들음, near 비슷함, far 다르거나 못 들음.
 * 브라우저가 적어 준 글자만 보므로 어떤 소리가 틀렸는지는 알 수 없다. 진도에는 쓰지 않는다.
 */
export type Heard = "good" | "near" | "far";

const tokens = (s: string) => s.toLowerCase().replace(/[’']/g, "").match(/[a-z]+|\d+/g) ?? [];

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const same = (heard: string, target: string, also: string[] = []) =>
  heard === target || heard === `${target}s` || also.includes(heard);

export function judgeWord(heard: string[], word: EnglishWord): Heard {
  const all = heard.map(tokens);
  // "note book"처럼 나누어 적기도 한다.
  if (all.some((ts) => ts.join("") === word.id || ts.some((t) => same(t, word.id, word.also)))) return "good";
  const limit = Math.max(1, Math.floor(word.id.length / 3));
  return all.some((ts) => [...ts, ts.join("")].some((t) => t.length > 1 && distance(t, word.id) <= limit)) ? "near" : "far";
}

export function judgeSentence(heard: string[], word: EnglishWord): Heard {
  const target = tokens(word.sentence);
  const best = Math.max(
    0,
    ...heard.map((h) => {
      const left = tokens(h);
      let hit = 0;
      for (const t of target) {
        const i = left.findIndex((x) => same(x, t, t === word.id ? word.also : undefined));
        if (i >= 0) {
          left.splice(i, 1);
          hit++;
        }
      }
      return hit / target.length;
    }),
  );
  return best >= 0.7 ? "good" : best >= 0.4 ? "near" : "far";
}
