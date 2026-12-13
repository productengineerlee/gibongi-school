/**
 * 감정 규칙과 하루 수업 시간 (서버가 판단, AI 아님). 설계 원본: plan/ai-tutor-concept.md 03장 8번·09장.
 *
 * - 하루 활동 시간: 요청 사이 간격을 더하되, 한 번에 IDLE_CAP_SECONDS 넘게는 세지 않는다 (오래 멈춘 시간 빼기).
 * - 지친 신호: 연속으로 어려워한 문제(답을 같이 본 문제) STREAK_REST개, 또는 오래 머뭇거림 SLOW_REST번.
 *   두 개째 어려워하면 '쉬운 쪽으로' 말을 덧붙이고(난이도는 quiz.ts가 이미 낮춘다), 신호가 차면 쉬기를 제안한다.
 * - 시간이 되거나 아이가 그만하겠다고 하면 맞힐 수 있는 마무리 문제로 끝내고, 하던 수업은 다음에 이어서 한다.
 * - "한도 초과"·"틀렸어" 같은 말은 쓰지 않는다.
 */

/** 요청 사이 간격을 이만큼까지만 활동 시간으로 센다 (초) */
export const IDLE_CAP_SECONDS = 60;
/** 이보다 오래 걸린 답은 머뭇거림 (초) */
export const SLOW_SECONDS = 45;
/** 연속으로 어려워한 문제 수: 2개면 쉬운 쪽 말, 3개면 쉬기 제안 */
export const STREAK_STUCK = 2;
export const STREAK_REST = 3;
/** 머뭇거림이 이만큼이면 쉬기 제안 */
export const SLOW_REST = 2;

export function activeDelta(lastSeen: Date | string | null, now: Date): number {
  if (!lastSeen) return 0;
  const gap = (now.getTime() - new Date(lastSeen).getTime()) / 1000;
  if (!Number.isFinite(gap) || gap <= 0) return 0;
  return Math.round(Math.min(gap, IDLE_CAP_SECONDS));
}

export type Mood = {
  /** 연속으로 어려워한 문제 수 (맞히면 0) */
  streak: number;
  /** 오래 머뭇거린 답 수 */
  slow: number;
  /** 이번 수업에서 쉬기를 이미 물어봤는지 (한 번만 묻는다) */
  restOffered: boolean;
};

export const calmMood = (): Mood => ({ streak: 0, slow: 0, restOffered: false });

export type MoodSignal = {
  /** 문제(또는 답하는 단계)를 마쳤는지. 힌트를 받고 같은 문제에 머무는 동안은 false */
  finished: boolean;
  /** 마친 문제를 맞혔는지 (답을 같이 봤으면 false) */
  solved: boolean;
  /** 답을 냈는지 ('모르겠어'는 false) */
  answered: boolean;
  seconds: number;
};

export function noteMood(m: Mood, s: MoodSignal): Mood {
  const slow = m.slow + (s.answered && s.seconds > SLOW_SECONDS ? 1 : 0);
  if (!s.finished) return { ...m, slow };
  return { ...m, slow, streak: s.solved ? 0 : m.streak + 1 };
}

export type MoodAction = "none" | "stuck" | "rest";

/** 이번 답 뒤에 할 일. before는 답하기 전 상태 (같은 신호로 두 번 말하지 않게) */
export function moodAction(before: Mood, after: Mood): MoodAction {
  if (!after.restOffered && ((after.streak >= STREAK_REST && before.streak < STREAK_REST) || (after.slow >= SLOW_REST && before.slow < SLOW_REST))) return "rest";
  if (after.streak === STREAK_STUCK && before.streak < STREAK_STUCK) return "stuck";
  return "none";
}

// ───────────────────────── 자룡이 말 ─────────────────────────

export const DEFAULT_TIRED = "조금 쉬었다 할까? 기지개 한 번 쭉 켜 보자!";
export const DEFAULT_STUCK = "이번엔 조금 더 쉬운 걸로 해 보자.";
export const REST_ASK = "조금 더 할까, 오늘은 여기까지 할까?";
export const REST_MORE = "좋아, 천천히 같이 해 보자!";
/** 시간이 돼서 마무리 문제로 갈 때 */
export const SLEEPY_LEAD = "자룡이가 이제 좀 졸려.";
/** 그만하기로 해서 마무리 문제로 갈 때 */
export const STOP_LEAD = "좋아, 오늘은 여기까지 하자.";
/** 하던 수업을 다음에 이어서 할 때의 끝인사 */
export const SLEEPY_BYE = "자룡이가 오늘은 졸려, 내일 또 만나! 하던 건 다음에 이어서 하자.";
export const PAUSE_BYE = "오늘도 열심히 했어! 하던 건 다음에 이어서 하자. 또 만나!";
/** 복습 놀이를 시간이 돼서 끝낼 때 */
export const SLEEPY_PRACTICE_BYE = "자룡이가 오늘은 졸려, 내일 또 만나!";
/** 이어 하기 인사 */
export const RESUME_HELLO = "지난번에 하던 데부터 이어서 하자!";
/** 오늘 시간을 다 썼을 때 (홈·시작) */
export const TIME_UP = "오늘은 열심히 했어! 자룡이가 졸려. 내일 또 만나!";

export type EndReason = "time" | "tired" | "done";
