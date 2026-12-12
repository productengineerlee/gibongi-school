import { MAX_PER_DAY } from "@/lib/hanja/data";

/** ?c=一二三 값을 읽는다. 한자만 남기고 중복을 빼서 최대 10자. 없으면 null (= 오늘 배울 글자). */
export function parseChars(value: string | string[] | undefined): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v) return null;
  const chars = [...new Set([...v].filter((c) => /\p{Script=Han}/u.test(c)))].slice(0, MAX_PER_DAY).join("");
  return chars || null;
}

/** ?i= 로 몇 번째 한자부터 배울지 고른다 (0부터). */
export function parseStart(value: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return value !== undefined && Number.isInteger(n) && n >= 0 && n < MAX_PER_DAY ? n : null;
}
