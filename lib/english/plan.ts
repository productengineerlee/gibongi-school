import { ENGLISH_WORDS, findWord, type EnglishWord } from "@/content/english/words";

/**
 * 어린이 영어 규칙: 복습 간격, 오늘 할 것, 문제 만들기. 화면 없이 검사할 수 있게 순수 함수로 둔다.
 * 진도는 확인 놀이 결과로만 정한다 (발음 인식 결과는 쓰지 않는다).
 */

/** [상자, 다시 볼 날, 틀린 횟수]. 상자 1~4는 1·3·7·14일 뒤 복습을 기다리는 중, 5는 익힌 단어 */
export type WordState = [box: number, due: number, misses: number];
/** [날짜, 새로 배운 단어 수, 처음 만난 단어 수(이미 알던 것 포함), 오늘의 학습을 마쳤으면 1] */
export type TodayState = [day: number, taught: number, met: number, done: number];
export type EnglishState = { words: Record<string, WordState>; today: TodayState | null; mic: 0 | 1 | null };

export const GAPS = [1, 3, 7, 14] as const;
export const MASTERED = GAPS.length + 1;
export const NEW_PER_DAY = 5;
/** 이미 아는 단어가 많아도 하루에 처음 만나는 단어는 여기까지 */
export const MEET_PER_DAY = 10;
export const REVIEW_MAX = 20;

/** 한국 시간 날짜 번호 (1970-01-01부터 며칠째) */
export const dayNumber = (ms = Date.now()) => Math.floor((ms + 9 * 3600_000) / 86_400_000);

const inBox = (box: number, day: number, misses: number): WordState =>
  box >= MASTERED ? [MASTERED, 0, misses] : [box, day + GAPS[box - 1], misses];

/** 복습 한 번: 맞히면 다음 상자, 틀리면 처음 상자 */
export function afterReview([box, , misses]: WordState, ok: boolean, day: number): WordState {
  return ok ? inBox(box + 1, day, misses) : inBox(1, day, misses + 1);
}

/** 처음 만난 단어: 이미 알고 있었고 확인도 맞혔으면 3일 뒤, 아니면 내일 다시 본다 */
export function afterFirst(known: boolean, ok: boolean, day: number): WordState {
  return inBox(known && ok ? 2 : 1, day, ok ? 0 : 1);
}

/** 오늘 기록. 날짜가 바뀌었으면 새로 시작한다 */
export function todayOf(s: EnglishState, day: number): TodayState {
  return s.today && s.today[0] === day ? s.today : [day, 0, 0, 0];
}

export type DayPlan = {
  done: boolean;
  /** 오늘 조금이라도 했는지 */
  started: boolean;
  review: EnglishWord[];
  /** 처음 만날 단어 후보. 모르는 단어가 newLimit개 모이면 멈춘다 */
  fresh: EnglishWord[];
  newLimit: number;
  /** 복습이 밀려서 새 단어를 쉬는 날 */
  backlog: boolean;
  /** 할 것이 없을 때 다음 복습까지 남은 날. 없으면 null */
  nextIn: number | null;
};

export function planDay(s: EnglishState, day: number): DayPlan {
  const [, taught, met, done] = todayOf(s, day);
  const waiting = ENGLISH_WORDS.filter((w) => s.words[w.id] && s.words[w.id][0] < MASTERED);
  // 오래 기다린 것부터 본다.
  const due = waiting.filter((w) => s.words[w.id][1] <= day).sort((a, b) => s.words[a.id][1] - s.words[b.id][1]);
  const backlog = due.length > REVIEW_MAX;
  const newLimit = backlog ? 0 : Math.max(0, NEW_PER_DAY - taught);
  const fresh = newLimit ? ENGLISH_WORDS.filter((w) => !s.words[w.id]).slice(0, Math.max(0, MEET_PER_DAY - met)) : [];
  const later = waiting.map((w) => s.words[w.id][1]).filter((d) => d > day);
  return {
    done: done === 1,
    started: met > 0,
    review: due.slice(0, REVIEW_MAX),
    fresh,
    newLimit,
    backlog,
    nextIn: later.length ? Math.min(...later) - day : null,
  };
}

/** 문장 말하기에 쓸 단어: 오늘 배운 것 → 복습한 것 → 전에 배운 것 */
export function sentenceWords(taught: EnglishWord[], reviewed: EnglishWord[], s: EnglishState): EnglishWord[] {
  if (taught.length) return taught.slice(0, NEW_PER_DAY);
  if (reviewed.length) return reviewed.slice(0, 3);
  return Object.keys(s.words).map(findWord).filter((w) => w !== undefined).slice(-3);
}

/** pic 소리 듣고 그림 고르기, sound 그림 보고 단어 소리 고르기 */
export type QuizKind = "pic" | "sound";
export type EnglishQuestion = { word: EnglishWord; kind: QuizKind; choices: EnglishWord[] };

export function shuffle<T>(xs: T[], rand: () => number = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 같은 주제에서 틀린 보기를 고른다 (그림은 4개, 소리는 3개) */
export function makeQuestion(word: EnglishWord, kind: QuizKind, rand: () => number = Math.random): EnglishQuestion {
  const others = shuffle(ENGLISH_WORDS.filter((w) => w.topic === word.topic && w.id !== word.id), rand);
  return { word, kind, choices: shuffle([word, ...others.slice(0, kind === "pic" ? 3 : 2)], rand) };
}
