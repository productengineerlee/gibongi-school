import { ALL_SOUNDS, LESSONS, LOOKALIKES, READ_WORDS } from "@/content/english/phonics";
import { ENGLISH_WORDS, type EnglishWord } from "@/content/english/words";
import { isRead, lessonDone, makeSoundQuestion, shuffle, stateOf, type EnglishState, type SoundQuestion } from "./plan";

/**
 * 어린이 영어 게임 규칙. 배운 단어와 소리만 내고, 최근에 틀린 것을 더 자주 낸다.
 * 게임 결과는 진도(복습 날짜)와 점수(쿠폰)에 쓰지 않는다. 별만 모은다.
 */
export type GameId = "balloon" | "pairs" | "frog";
export type GameInfo = { id: GameId; title: string; emoji: string; how: string; locked: string };

export const GAMES: GameInfo[] = [
  { id: "balloon", title: "풍선 터뜨리기", emoji: "🎈", how: "잘 듣고, 맞는 그림이 든 풍선을 눌러 터뜨려요.", locked: "단어를 5개 배우면 열려요." },
  { id: "pairs", title: "짝 맞추기", emoji: "🃏", how: "카드를 두 장씩 뒤집어서 그림과 영어 단어의 짝을 찾아요.", locked: "단어를 5개 배우면 열려요." },
  { id: "frog", title: "개구리 징검다리", emoji: "🐸", how: "단어를 듣고, 첫소리 글자가 적힌 돌을 눌러 개구리를 건너게 해요.", locked: "2단계 첫 차시를 마치면 열려요." },
];

/** 놀이방에서 하루에 할 수 있는 판 수. 오늘의 학습 중간에 하는 한 판은 세지 않는다. */
export const ROOM_PLAYS = 3;
export const GAME_MIN_WORDS = 5;
export const BALLOON_ROUNDS = 8;
export const BALLOON_CHOICES = 3;
export const FROG_STONES = 6;

/** 한 판의 기록. 나중에 계정에 옮길 수 있게 날짜와 게임별로 한 줄씩 남긴다. mid: 오늘의 학습 중간에 한 판이면 1 */
export type GamePlay = [day: number, game: GameId, stars: number, mid: 0 | 1];

export function validPlay(v: unknown): v is GamePlay {
  return (
    Array.isArray(v) &&
    v.length === 4 &&
    Number.isInteger(v[0]) &&
    GAMES.some((g) => g.id === v[1]) &&
    [1, 2, 3].includes(v[2]) &&
    (v[3] === 0 || v[3] === 1)
  );
}
export const starsOf = (plays: GamePlay[]) => plays.reduce((n, p) => n + p[2], 0);
export const roomLeft = (plays: GamePlay[], day: number) => Math.max(0, ROOM_PLAYS - plays.filter((p) => p[0] === day && !p[3]).length);
export const midPlayed = (plays: GamePlay[], day: number) => plays.some((p) => p[0] === day && p[3] === 1);

const knownWords = (s: EnglishState) => [...ENGLISH_WORDS, ...READ_WORDS].filter((w) => stateOf(s, w));

export function canPlay(s: EnglishState, id: GameId): boolean {
  return id === "frog" ? LESSONS.some((l) => lessonDone(s, l)) : knownWords(s).length >= GAME_MIN_WORDS;
}

/** 오늘의 학습 중간에 할 게임: 할 수 있는 것을 날마다 돌아가며 */
export function gameOfDay(s: EnglishState, day: number): GameInfo | null {
  const open = GAMES.filter((g) => canPlay(s, g.id));
  return open.length ? open[day % open.length] : null;
}

// ── 단어 고르기 ──
/** 주제가 섞이면 그림이 헷갈리는 단어끼리 (같은 주제 안은 확인 놀이에서도 함께 나온다) */
const MIXED_LOOKALIKES: string[][] = [
  ...LOOKALIKES,
  ["mouth", "lip", "kiss"],
  ["cap", "hat"],
  ["desk", "table"],
  ["table", "dish"],
  ["car", "cab", "van", "bus"],
  ["bird", "duck", "hen", "chick"],
  ["drink", "water", "juice", "milk", "cup"],
  ["eat", "bread", "lunch"],
  ["egg", "pan"],
  ["sleep", "bed"],
  ["sit", "chair"],
  ["sing", "song"],
  ["rat", "rabbit"],
  ["book", "notebook"],
];
const PERSON = new Set(["man", "dad", "kid", "king"]);

/** 한 판에 함께 나오면 답이 헷갈리는 두 단어 */
export function clash(a: EnglishWord, b: EnglishWord): boolean {
  if (a.id === b.id || JSON.stringify(a.pic) === JSON.stringify(b.pic)) return true;
  if ((a.topic === "people" && PERSON.has(b.id)) || (b.topic === "people" && PERSON.has(a.id))) return true;
  return MIXED_LOOKALIKES.some((g) => g.includes(a.id) && g.includes(b.id));
}

/** 최근에 틀린 단어 4, 배운 지 얼마 안 된 단어 2, 나머지 1 */
function weight(s: EnglishState, w: EnglishWord): number {
  const [box, , misses] = stateOf(s, w)!;
  return box > 1 ? 1 : misses > 0 ? 4 : 2;
}

/** 무게에 따라 섞는다. 무거운 것이 앞에 올 때가 많다. */
function weighted<T>(xs: T[], weigh: (x: T) => number, rand: () => number): T[] {
  return xs
    .map((x) => ({ x, key: Math.pow(rand(), 1 / weigh(x)) }))
    .sort((a, b) => b.key - a.key)
    .map((e) => e.x);
}

/** 차례대로 n개. 모자라면 다시 섞어 이어 붙이고, 같은 것이 잇달아 나오지 않게 한다. */
function repeat<T>(xs: T[], n: number, rand: () => number): T[] {
  const out = xs.slice(0, n);
  while (xs.length && out.length < n) {
    const more = shuffle(xs, rand);
    if (more.length > 1 && more[0] === out[out.length - 1]) more.push(more.shift()!);
    out.push(...more.slice(0, n - out.length));
  }
  return out;
}

export type BalloonQuestion = { word: EnglishWord; choices: EnglishWord[] };

export function makeBalloons(s: EnglishState, rand: () => number = Math.random): BalloonQuestion[] {
  const known = knownWords(s);
  const choicesFor = (word: EnglishWord) => {
    const others = shuffle(known, rand);
    const picked = [word];
    // 같은 주제를 먼저 쓰고, 모자라면 다른 주제에서 채운다.
    for (const o of [...others.filter((o) => o.topic === word.topic), ...others.filter((o) => o.topic !== word.topic)]) {
      if (picked.length < BALLOON_CHOICES && picked.every((p) => !clash(p, o))) picked.push(o);
    }
    return shuffle(picked, rand);
  };
  const usable = weighted(known, (w) => weight(s, w), rand).filter((w) => choicesFor(w).length === BALLOON_CHOICES);
  return repeat(usable, BALLOON_ROUNDS, rand).map((word) => ({ word, choices: choicesFor(word) }));
}

export type PairCard = { word: EnglishWord; side: "pic" | "word" };

/** 짝 맞추기 카드. 단어가 넉넉하면 6쌍, 적으면 4쌍까지 */
export function makePairs(s: EnglishState, rand: () => number = Math.random): PairCard[] {
  const known = knownWords(s);
  const max = known.length >= 12 ? 6 : 4;
  const words: EnglishWord[] = [];
  for (const w of weighted(known, (x) => weight(s, x), rand)) if (words.length < max && words.every((x) => !clash(x, w))) words.push(w);
  return shuffle(words.flatMap((word): PairCard[] => [{ word, side: "pic" }, { word, side: "word" }]), rand);
}

/** 개구리 징검다리: 배운 소리 가운데 첫소리로 나는 것. 최근에 틀린 단어에 든 소리를 더 자주 낸다. */
export function makeFrog(s: EnglishState, rand: () => number = Math.random): SoundQuestion[] {
  const done = LESSONS.filter((l) => lessonDone(s, l));
  if (!done.length) return [];
  const missed = new Set(READ_WORDS.filter((w) => isRead(w) && s.reads[w.id] && weight(s, w) === 4).flatMap((w) => w.parts));
  const learned = new Set(done.flatMap((l) => l.sounds.map((x) => x.g)));
  const sounds = weighted(ALL_SOUNDS.filter((x) => x.at === "start" && learned.has(x.g)), (x) => (missed.has(x.g) ? 3 : 1), rand);
  return repeat(sounds, FROG_STONES, rand).map((x) => makeSoundQuestion(x, done[done.length - 1].id, rand));
}

// ── 별 ──
/** 한 번에 맞힌 수로 별을 준다. 끝까지 하면 적어도 하나 */
export const starsFor = (firstTry: number, total: number) => (firstTry >= total - 1 ? 3 : firstTry * 2 >= total ? 2 : 1);
/** 짝 맞추기는 뒤집은 횟수로. 운이 섞이므로 넉넉하게 준다. */
export const pairStars = (turns: number, pairs: number) => (turns <= pairs * 2 ? 3 : turns <= pairs * 3 ? 2 : 1);
