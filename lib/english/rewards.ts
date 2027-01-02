/**
 * 초등영어 출석과 하루에 한 일 규칙. 화면과 서버가 함께 쓰는 순수 함수.
 * 출석은 DB도 계산한다. ATTEND_SECONDS는 supabase/tutor/15_english_days.sql과 같아야 한다.
 * 점수는 화면에서 없앴다. DB의 points 칸은 그대로 계산되지만 읽지 않는다.
 */
export const ATTEND_SECONDS = 600;
/** 하루에 따라 말할 카드 수. 채우면 체크 표시가 된다 */
export const SAY_GOAL = 10;

/** 하루 기록. day는 한국 시간으로 1970-01-01부터 며칠째 */
export type EnglishDay = { day: number; seconds: number; says: number; learned: boolean; reviewed: boolean };

export const attended = (d: EnglishDay) => d.seconds >= ATTEND_SECONDS || d.learned;

/** 이번 주 월요일의 날짜 번호 (1970-01-01은 목요일) */
export const weekStart = (day: number) => day - ((day + 3) % 7);

/** 기기가 보내는 하루 기록 */
export type DayLog = { day: number; seconds: number; says: string[]; learned: boolean; reviewed: boolean };

export type RewardReply =
  /** no_child: 이 계정의 아이가 아님, not_ready: 표가 아직 없음 */
  | { state: "signed_out" | "not_ready" | "no_child" }
  | { state: "ready"; days: EnglishDay[] };

const int = (v: unknown, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;

/** 요청에서 쓸 수 있는 하루 기록만 고른다. */
export function parseDays(raw: unknown): DayLog[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 10).flatMap((d) => {
    if (!d || !int(d.day, 99999) || !int(d.seconds, 86400)) return [];
    const says = Array.isArray(d.says) ? d.says.filter((s: unknown): s is string => typeof s === "string" && /^[wsrt]:[a-z]{2,15}$/.test(s)) : [];
    return [{ day: d.day, seconds: d.seconds, says: says.slice(0, 60), learned: d.learned === true, reviewed: d.reviewed === true }];
  });
}
