import { DAY_COUNT } from "@/lib/hanja/data";

/** ?day= 값을 읽는다. 없거나 잘못되면 null (= 오늘). */
export function parseDay(value: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return value !== undefined && Number.isInteger(n) && n >= 0 && n < DAY_COUNT ? n : null;
}

/** ?date=YYYY-MM-DD 값을 읽는다. 없거나 잘못되면 null (= 오늘). */
export function parseDate(value: string | string[] | undefined): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null;
}
