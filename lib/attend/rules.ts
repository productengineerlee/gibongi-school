/**
 * 자룡이 출석부 규칙. 화면과 서버가 함께 쓰는 순수 함수.
 * 어느 과목이든 공부를 하나 끝내면 그날 도장을 찍을 수 있고(READY), 아이가 칸을 누르면 찍힌다(STAMPED).
 * 하루가 한 항목이다: attend/<날짜 번호> → 1 또는 2 (lib/learn/items.ts)
 */
export const ATTEND_PREFIX = "attend/";
export const READY = 1;
export const STAMPED = 2;
export type AttendMark = typeof READY | typeof STAMPED;
export type AttendDays = Record<number, AttendMark>;

export const attendItem = (day: number) => `${ATTEND_PREFIX}${day}`;

const DAY_MS = 86_400_000;
/** 한국 시간 그날 0시. 서버가 '찍을 수 있음'을 이 시각으로 적어, 뒤에 찍은 도장이 늘 이긴다. */
export const dayStart = (day: number) => new Date(day * DAY_MS - 9 * 3600_000);

/** 도장 그림 수 (components/attend/AttendStamp.tsx) */
export const POSES = 12;
/** 그날의 도장 그림. 어느 기기에서나 같고, 12일 안에는 같은 그림이 나오지 않는다. */
export const poseOf = (day: number) => (day * 5) % POSES;

/** 이번 주 일요일의 날짜 번호 (1970-01-01은 목요일) */
export const sundayOf = (day: number) => day - ((day + 4) % 7);

export type Month = { year: number; month: number };
export function monthOf(day: number): Month {
  const d = new Date(day * DAY_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}
export const dateOf = (day: number) => new Date(day * DAY_MS).getUTCDate();

export function shiftMonth({ year, month }: Month, by: number): Month {
  const n = year * 12 + month - 1 + by;
  return { year: Math.floor(n / 12), month: (n % 12) + 1 };
}
export const sameMonth = (a: Month, b: Month) => a.year === b.year && a.month === b.month;

/** 달력 칸: 일요일부터. 앞쪽 빈칸은 null, 나머지는 날짜 번호 */
export function monthCells({ year, month }: Month): (number | null)[] {
  const first = Date.UTC(year, month - 1, 1) / DAY_MS;
  const end = Date.UTC(year, month, 1) / DAY_MS;
  const blanks: null[] = Array(first - sundayOf(first)).fill(null);
  return [...blanks, ...Array.from({ length: end - first }, (_, i) => first + i)];
}

export const stampCount = (days: AttendDays, m: Month) => monthCells(m).filter((d) => d !== null && days[d] === STAMPED).length;
