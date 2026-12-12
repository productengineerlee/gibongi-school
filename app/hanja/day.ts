import { DAY_COUNT } from "@/lib/hanja/data";

/** ?day= 값을 읽는다. 없거나 잘못되면 null (= 오늘). */
export function parseDay(value: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return value !== undefined && Number.isInteger(n) && n >= 0 && n < DAY_COUNT ? n : null;
}
