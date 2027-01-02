import { BASE_LESSONS, type BaseLesson } from "@/content/korean/base";
import { READINGS, type Reading } from "@/content/korean/readings";
import { KOREAN_WORDS, plainSentence, type KoreanWord } from "@/content/korean/words";
import { WRITING_PROMPTS, type WritingPrompt } from "@/content/korean/writing";
import { GAPS, MASTERED, shuffle, type WordState } from "@/lib/review";

/** 초등국어 규칙: 오늘 할 것, 문제 만들기. 화면 없이 검사할 수 있게 순수 함수로 둔다. */

/** [날짜, 새로 배운 낱말 수, 오늘의 공부를 마쳤으면 1] */
export type TodayState = [day: number, taught: number, done: number];
/** [마지막으로 읽은 날, 한 번에 맞힌 문제 수] */
export type ReadState = [day: number, score: number];
/** [마지막으로 한 날, 한 번에 맞힌 문제 수(가장 잘한 것), 해 본 횟수] */
export type BaseState = [day: number, best: number, tries: number];
/** 시작 단계 찾기 결과. [찾은 날, 한글 기초를 시작할 차시(0이면 필요 없음), 낱말을 시작할 단계] */
export type StartState = [day: number, base: number, step: number];
/** 한 줄 쓰기. 쓴 날마다 하나. how: 0 지움, 1 화면에 씀, 2 공책에 씀 */
export type WriteState = [prompt: number, how: number, text: string];
export type KoreanState = { words: Record<string, WordState>; reads: Record<string, ReadState>; base: Record<string, BaseState>; writes: Record<string, WriteState>; start: StartState | null; today: TodayState | null };
/** 학년 묶음: 1은 1·2학년, 3은 3·4학년. 고르지 않았으면 1 */
export type Band = 1 | 3;

export const NEW_PER_DAY = 5;
/** 하루에 복습하는 낱말. 이보다 많이 밀린 날은 새 낱말을 쉰다 */
export const REVIEW_MAX = 10;
export const DICTATION = 3;
/** 다시 하기에 나오는 낱말 수 */
export const REDO_WORDS = 8;

export const stepOf = (w: KoreanWord) => Number(w.id.split("-")[0]);
/** 문장에서 [ ] 안의 말 */
export const inSentence = (w: KoreanWord) => w.sentence.slice(w.sentence.indexOf("[") + 1, w.sentence.indexOf("]"));
/** 배우는 낱말 자리를 비운 문장의 앞과 뒤 */
export const aroundBlank = (w: KoreanWord): [before: string, after: string] => [w.sentence.slice(0, w.sentence.indexOf("[")), w.sentence.slice(w.sentence.indexOf("]") + 1)];

/** 오늘 기록. 날짜가 바뀌었으면 새로 시작한다 */
export const todayOf = (s: KoreanState, day: number): TodayState => (s.today && s.today[0] === day ? s.today : [day, 0, 0]);

/** 한글 기초 한 차시의 문제 수: 듣고 고르기, 글자 만들기, 낱말 읽기 */
export const baseTotal = (l: BaseLesson) => l.items.length * 2 + l.reads.length;
/** 이만큼 한 번에 맞히면 다음 차시로 간다 */
const BASE_PASS = 0.7;
/** 잘 안되어도 이만큼 해 보면 다음 차시로 간다 */
const BASE_TRIES = 3;
export const basePassed = (s: KoreanState, l: BaseLesson) => {
  const b = s.base[l.no];
  return !!b && (b[1] >= baseTotal(l) * BASE_PASS || b[2] >= BASE_TRIES);
};
/** 이어서 배울 한글 기초 차시. 기초가 필요 없거나 다 배웠으면 null */
export function nextBase(s: KoreanState): BaseLesson | null {
  const from = s.start?.[1] ?? 0;
  return (from && BASE_LESSONS.find((l) => l.no >= from && !basePassed(s, l))) || null;
}
/** 오늘 한 한글 기초 차시 (여럿이면 마지막) */
export const todayBase = (s: KoreanState, day: number): BaseLesson | null => BASE_LESSONS.findLast((l) => s.base[l.no]?.[0] === day) ?? null;

/** 새로 배울 차례: 시작 단계부터 끝까지, 그다음 건너뛴 앞 단계 */
function wordOrder(s: KoreanState): KoreanWord[] {
  const from = s.start?.[2] ?? 1;
  return [...KOREAN_WORDS.filter((w) => stepOf(w) >= from), ...KOREAN_WORDS.filter((w) => stepOf(w) < from)];
}

/** base: 오늘 배울 한글 기초. 있으면 새 낱말, 받아쓰기, 짧은 글은 쉰다 */
export type DayPlan = { base: BaseLesson | null; done: boolean; started: boolean; review: KoreanWord[]; fresh: KoreanWord[]; backlog: boolean };

/** 10단계는 헷갈리는 두 낱말이 짝이다 (1·2, 3·4, …) */
const startsPair = (w: KoreanWord) => stepOf(w) === 10 && Number(w.id.split("-")[1]) % 2 === 1;

export function planDay(s: KoreanState, day: number): DayPlan {
  const [, taught, done] = todayOf(s, day);
  const due = KOREAN_WORDS.filter((w) => {
    const st = s.words[w.id];
    return st && st[0] < MASTERED && st[1] <= day;
  }).sort((a, b) => s.words[a.id][1] - s.words[b.id][1]);
  const backlog = due.length > REVIEW_MAX;
  const base = nextBase(s);
  const fresh = backlog || base ? [] : wordOrder(s).filter((w) => !s.words[w.id]).slice(0, Math.max(0, NEW_PER_DAY - taught));
  // 짝의 앞 낱말만 배우고 끝나지 않게, 마지막이 짝의 앞이면 다음 날 둘을 함께 배운다.
  if (fresh.length > 1 && startsPair(fresh[fresh.length - 1])) fresh.pop();
  return { base, done: done === 1, started: taught > 0, review: due.slice(0, REVIEW_MAX), fresh, backlog };
}

/** 받아쓸 낱말: 오늘 배운 것 → 복습한 것 → 전에 배운 것(날마다 돌아가며) */
export function dictationWords(s: KoreanState, taught: KoreanWord[], reviewed: KoreanWord[], day: number): KoreanWord[] {
  const known = KOREAN_WORDS.filter((w) => s.words[w.id]);
  const older = known.map((_, i) => known[(day * DICTATION + i) % known.length]);
  return [...new Set([...taught, ...reviewed, ...older])].slice(0, DICTATION);
}

/** 오늘 배우거나 복습한 낱말. 다시 볼 날에서 거꾸로 세어 찾는다. 틀렸거나 새로 배운 것이 먼저다 */
export function redoWords(s: KoreanState, day: number): KoreanWord[] {
  const today = KOREAN_WORDS.filter((w) => {
    const st = s.words[w.id];
    return st && st[0] < MASTERED && st[1] - GAPS[st[0] - 1] === day;
  }).sort((a, b) => s.words[a.id][0] - s.words[b.id][0]);
  return (today.length ? today : dictationWords(s, [], [], day)).slice(0, REDO_WORDS);
}

/** 오늘 읽을 글: 안 읽은 것부터 차례로, 다 읽었으면 가장 오래전에 읽은 것. 오늘 이미 읽었으면 null */
export function nextReading(s: KoreanState, day: number): Reading | null {
  if (Object.values(s.reads).some((r) => r[0] === day)) return null;
  const at = (r: Reading) => s.reads[r.id]?.[0] ?? -1;
  return READINGS.reduce((a, b) => (at(b) < at(a) ? b : a));
}

export type Writing = { day: number; no: number; text: string };
/** 모은 글. 새로 쓴 것부터. 공책에 쓴 날은 text가 비어 있다 */
export const writings = (s: Pick<KoreanState, "writes">): Writing[] =>
  Object.entries(s.writes)
    .filter(([, w]) => w[1] > 0)
    .map(([day, [no, , text]]) => ({ day: Number(day), no, text }))
    .sort((a, b) => b.day - a.day);

/** 글감 차례: 안 쓴 것부터, 다 썼으면 가장 오래전에 쓴 것부터 */
export function promptOrder(s: KoreanState): WritingPrompt[] {
  const last = new Map(writings(s).reverse().map((w) => [w.no, w.day]));
  return [...WRITING_PROMPTS].sort((a, b) => (last.get(a.no) ?? 0) - (last.get(b.no) ?? 0));
}

/** spell 듣고 글자 맞추기, blank 문장의 빈칸에 들어갈 낱말 고르기 */
export type QuizKind = "spell" | "blank";
export type KoreanQuestion = { word: KoreanWord; kind: QuizKind; answer: string; options: string[] };

/** 복습 문제 종류: 상자가 오를 때마다 번갈아 낸다 */
export const reviewKind = (s: KoreanState, w: KoreanWord): QuizKind => ((s.words[w.id]?.[0] ?? 1) % 2 === 1 ? "spell" : "blank");

/** options: spell은 글자 조각, blank는 보기 네 개 */
export function makeQuestion(word: KoreanWord, kind: QuizKind, rand: () => number = Math.random): KoreanQuestion {
  if (kind === "spell") return { word, kind, answer: word.word, options: shuffle([...word.word, ...word.extra], rand) };
  const answer = inSentence(word);
  const mates = KOREAN_WORDS.filter((w) => stepOf(w) === stepOf(word) && w.id !== word.id);
  // 10단계는 헷갈리는 짝이 반드시 보기에 들어간다.
  const n = Number(word.id.split("-")[1]);
  const pair = stepOf(word) === 10 ? mates.filter((w) => w.id === `10-${n % 2 ? n + 1 : n - 1}`) : [];
  const others = [...pair, ...shuffle(mates.filter((w) => !pair.includes(w)), rand)].slice(0, 3);
  return { word, kind, answer, options: shuffle([answer, ...others.map(inSentence)], rand) };
}

/** 받아쓰기 조각: 문장의 낱말에, 소리 나는 대로 잘못 쓴 낱말 하나를 섞는다 (소리와 글자가 다른 낱말만) */
export function dictationTiles(w: KoreanWord, rand: () => number = Math.random): { answer: string[]; tiles: string[] } {
  const answer = plainSentence(w).split(" ");
  const wrong = w.sound !== w.word && inSentence(w) === w.word ? answer.map((t) => t.replace(w.word, w.sound)).find((t, i) => t !== answer[i]) : undefined;
  return { answer, tiles: shuffle(wrong ? [...answer, wrong] : answer, rand) };
}
