import { findRead, LESSONS, LOOKALIKES, READ_WORDS, soundsUpTo, type Lesson, type ReadWord, type Sound } from "@/content/english/phonics";
import { ENGLISH_WORDS, findWord, type EnglishWord } from "@/content/english/words";

/**
 * 어린이 영어 규칙: 복습 간격, 오늘 할 것, 문제 만들기. 화면 없이 검사할 수 있게 순수 함수로 둔다.
 * 진도는 확인 놀이 결과로만 정한다 (발음 인식 결과는 쓰지 않는다).
 */

/** [상자, 다시 볼 날, 틀린 횟수]. 상자 1~4는 1·3·7·14일 뒤 복습을 기다리는 중, 5는 익힌 단어 */
export type WordState = [box: number, due: number, misses: number];
/** [날짜, 새로 배운 단어 수, 처음 만난 단어 수(이미 알던 것 포함), 오늘의 학습을 마쳤으면 1] */
export type TodayState = [day: number, taught: number, met: number, done: number];
/** words: 1단계 그림 단어, reads: 2단계 읽는 단어 */
export type EnglishState = { words: Record<string, WordState>; reads: Record<string, WordState>; today: TodayState | null; mic: 0 | 1 | null; talk: 0 | 1 | null };

export const GAPS = [1, 3, 7, 14] as const;
export const MASTERED = GAPS.length + 1;
export const NEW_PER_DAY = 5;
/** 이미 아는 단어가 많아도 하루에 처음 만나는 단어는 여기까지 */
export const MEET_PER_DAY = 10;
export const REVIEW_MAX = 20;
/** 새로 배우거나 복습할 것이 없는 날 다시 읽는 단어 수 */
export const AGAIN_WORDS = 6;

export const isRead = (w: EnglishWord): w is ReadWord => "parts" in w;
export const stateOf = (s: EnglishState, w: EnglishWord): WordState | undefined => (isRead(w) ? s.reads : s.words)[w.id];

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
  /** 1단계와 2단계를 함께, 오래 기다린 것부터 */
  review: EnglishWord[];
  /** 처음 만날 단어 후보. 모르는 단어가 newLimit개 모이면 멈춘다 */
  fresh: EnglishWord[];
  newLimit: number;
  /** 오늘 배울 2단계 차시와 아직 확인하지 않은 단어. 1단계 단어를 모두 만난 뒤 하루에 하나 */
  lesson: { lesson: Lesson; words: ReadWord[] } | null;
  /** 새로 배울 것도 복습할 것도 없는 날 다시 읽을 단어 (진도는 바뀌지 않는다) */
  again: ReadWord[];
  /** 복습이 밀려서 새것을 쉬는 날 */
  backlog: boolean;
};

export const metAllWords = (s: EnglishState) => ENGLISH_WORDS.every((w) => s.words[w.id]);
export const lessonDone = (s: EnglishState, l: Lesson) => l.words.every((w) => s.reads[w.id]);

export function planDay(s: EnglishState, day: number): DayPlan {
  const [, taught, met, done] = todayOf(s, day);
  const due = [...ENGLISH_WORDS, ...READ_WORDS]
    .flatMap((w) => {
      const st = stateOf(s, w);
      return st && st[0] < MASTERED && st[1] <= day ? [{ w, at: st[1] }] : [];
    })
    .sort((a, b) => a.at - b.at)
    .map((d) => d.w);
  const backlog = due.length > REVIEW_MAX;
  const newLimit = backlog ? 0 : Math.max(0, NEW_PER_DAY - taught);
  const fresh = newLimit ? ENGLISH_WORDS.filter((w) => !s.words[w.id]).slice(0, Math.max(0, MEET_PER_DAY - met)) : [];

  let lesson: DayPlan["lesson"] = null;
  const next = !backlog && metAllWords(s) ? LESSONS.find((l) => !lessonDone(s, l)) : undefined;
  if (next) {
    const words = next.words.filter((w) => !s.reads[w.id]);
    // 하다가 멈춘 차시는 이어서 하고, 새 차시는 오늘 처음 배우는 것일 때만 시작한다.
    if (words.length < next.words.length || met === 0) lesson = { lesson: next, words };
  }

  const nothing = !due.length && !fresh.length && !lesson && met === 0;
  return { done: done === 1, started: met > 0, review: due.slice(0, REVIEW_MAX), fresh, newLimit, lesson, again: nothing ? againWords(s, day) : [], backlog };
}

/** 읽어 본 단어를 날마다 돌아가며 고른다 */
function againWords(s: EnglishState, day: number): ReadWord[] {
  const known = READ_WORDS.filter((w) => s.reads[w.id]);
  const n = Math.min(AGAIN_WORDS, known.length);
  return Array.from({ length: n }, (_, i) => known[(day * AGAIN_WORDS + i) % known.length]);
}

/** 다시 하기에 나오는 단어 수 */
export const REDO_WORDS = 10;

/**
 * 다시 하기: 오늘 배우거나 복습한 단어. 다시 볼 날에서 거꾸로 세어 찾으므로 따로 적어 두지 않아도 된다.
 * 새로 배웠거나 틀린 단어(1번 상자)가 먼저다. 오늘 한 단어가 없으면 다시 읽은 단어나 최근에 배운 단어를 쓴다.
 */
export function redoWords(s: EnglishState, day: number): EnglishWord[] {
  const today = [...ENGLISH_WORDS, ...READ_WORDS]
    .flatMap((w) => {
      const st = stateOf(s, w);
      return st && st[0] < MASTERED && st[1] - GAPS[st[0] - 1] === day ? [{ w, box: st[0] }] : [];
    })
    .sort((a, b) => a.box - b.box)
    .map((d) => d.w);
  const again = againWords(s, day);
  const words = today.length ? today : again.length ? again : sentenceWords([], [], s);
  // 1단계와 2단계에 같은 단어가 있으면 하나만
  return words.filter((w, i) => words.findIndex((x) => x.id === w.id) === i).slice(0, REDO_WORDS);
}

/** 문장 말하기에 쓸 단어: 오늘 배운 것 → 복습한 것 → 전에 배운 것 */
export function sentenceWords(taught: EnglishWord[], reviewed: EnglishWord[], s: EnglishState): EnglishWord[] {
  if (taught.length) return taught.slice(0, NEW_PER_DAY);
  if (reviewed.length) return reviewed.slice(0, 3);
  const known = Object.keys(s.reads).length ? Object.keys(s.reads).map(findRead) : Object.keys(s.words).map(findWord);
  return known.filter((w) => w !== undefined).slice(-3);
}

/** pic 소리 듣고 그림 고르기, sound 그림 보고 단어 소리 고르기, read 글자를 읽고 그림 고르기, spell 소리 듣고 글자 맞추기 */
export type QuizKind = "pic" | "sound" | "read" | "spell";
/** choices: 고를 단어 (spell은 비어 있다), tiles: spell의 글자 조각 */
export type EnglishQuestion = { word: EnglishWord; kind: QuizKind; choices: EnglishWord[]; tiles: string[] };

/** 복습 문제 종류: 상자가 오를 때마다 번갈아 낸다 */
export function reviewKind(s: EnglishState, w: EnglishWord): QuizKind {
  const odd = (stateOf(s, w)?.[0] ?? 1) % 2 === 1;
  return isRead(w) ? (odd ? "read" : "spell") : odd ? "pic" : "sound";
}

export function shuffle<T>(xs: T[], rand: () => number = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 틀린 보기를 고른다. 1단계는 같은 주제에서 (그림은 4개, 소리는 3개), 2단계는 가까운 차시에서 */
export function makeQuestion(word: EnglishWord, kind: QuizKind, rand: () => number = Math.random): EnglishQuestion {
  if (isRead(word)) {
    if (kind === "spell") return { word, kind, choices: [], tiles: spellTiles(word, rand) };
    return { word, kind, choices: shuffle([word, ...readOthers(word, rand)], rand), tiles: [] };
  }
  const others = shuffle(ENGLISH_WORDS.filter((w) => w.topic === word.topic && w.id !== word.id), rand);
  return { word, kind, choices: shuffle([word, ...others.slice(0, kind === "pic" ? 3 : 2)], rand), tiles: [] };
}

/** 앞뒤 두 차시에서 그림이 헷갈리지 않는 단어 셋 */
function readOthers(word: ReadWord, rand: () => number): ReadWord[] {
  const at = LESSONS.findIndex((l) => l.id === word.topic);
  const alike = new Set(LOOKALIKES.filter((g) => g.includes(word.id)).flat());
  const near = LESSONS.slice(Math.max(0, at - 2), at + 3).flatMap((l) => l.words);
  return shuffle(near.filter((w) => w.id !== word.id && !alike.has(w.id)), rand).slice(0, 3);
}

/** 단어의 글자 조각에, 배운 글자 가운데 소리가 다른 것 둘을 섞는다 */
function spellTiles(word: ReadWord, rand: () => number): string[] {
  const sounds = soundsUpTo(word.topic);
  const used = new Set(word.parts.map((p) => sounds.find((x) => x.g === p)?.same));
  const extra = shuffle(sounds.filter((x) => !used.has(x.same)), rand).slice(0, 2);
  return shuffle([...word.parts, ...extra.map((x) => x.g)], rand);
}

/** 단어를 듣고 처음(또는 끝) 소리의 글자를 고르는 문제 */
export type SoundQuestion = { sound: Sound; word: string; choices: string[] };

export function makeSoundQuestion(sound: Sound, lessonId: string, rand: () => number = Math.random): SoundQuestion {
  const word = shuffle(sound.examples, rand)[0];
  const fits = (g: string) => (sound.at === "start" ? word.startsWith(g) : word.endsWith(g));
  const others = shuffle(soundsUpTo(lessonId).filter((x) => x.same !== sound.same && !fits(x.g)), rand);
  return { sound, word, choices: shuffle([sound.g, ...others.slice(0, 2).map((x) => x.g)], rand) };
}
