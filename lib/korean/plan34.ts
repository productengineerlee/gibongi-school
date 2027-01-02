import { READINGS_34, type Reading34 } from "@/content/korean/readings34";
import { UNITS_34, WORDS_34, type Word34 } from "@/content/korean/words34";
import { GAPS, MASTERED, shuffle, type WordState } from "@/lib/review";
import { REVIEW_MAX, type ReadState, type TodayState } from "./plan";

/** 초등국어 3·4학년 낱말 규칙. 1·2학년과 기록이 섞이지 않게 따로 둔다. 화면 없이 검사할 수 있게 순수 함수로 둔다. */
export type State34 = { words: Record<string, WordState>; reads: Record<string, ReadState>; today: TodayState | null };

/** 짝이 되는 낱말(반대말, 글자만 같은 낱말 등)이 같은 날 나오게 짝수로 둔다 */
export const NEW_PER_DAY_34 = 4;
/** 다시 하기에 나오는 낱말 수 */
const REDO_MAX = 8;

const unitOf = (w: Word34) => UNITS_34[Number(w.id.split("-")[0]) - 1];
export const mateOf = (w: Word34) => w.mate && { name: unitOf(w).mateName, text: w.mate };

export const todayOf34 = (s: State34, day: number): TodayState => (s.today?.[0] === day ? s.today : [day, 0, 0]);

export type Plan34 = { done: boolean; started: boolean; review: Word34[]; fresh: Word34[]; backlog: boolean };

export function planDay34(s: State34, day: number): Plan34 {
  const [, taught, done] = todayOf34(s, day);
  const due = WORDS_34.filter((w) => {
    const st = s.words[w.id];
    return st && st[0] < MASTERED && st[1] <= day;
  }).sort((a, b) => s.words[a.id][1] - s.words[b.id][1]);
  const backlog = due.length > REVIEW_MAX;
  const fresh = backlog ? [] : WORDS_34.filter((w) => !s.words[w.id]).slice(0, Math.max(0, NEW_PER_DAY_34 - taught));
  return { done: done === 1, started: taught > 0, review: due.slice(0, REVIEW_MAX), fresh, backlog };
}

/** 한 번 더 볼 낱말: 오늘 배우거나 복습한 것, 없으면 전에 배운 것을 날마다 돌아가며. 다시 볼 날에서 거꾸로 세어 찾는다 */
export function redoWords34(s: State34, day: number): Word34[] {
  const known = WORDS_34.filter((w) => s.words[w.id]);
  const today = known.filter((w) => s.words[w.id][0] < MASTERED && s.words[w.id][1] - GAPS[s.words[w.id][0] - 1] === day);
  const older = known.map((_, i) => known[(day * REDO_MAX + i) % known.length]);
  return (today.length ? today : older).slice(0, REDO_MAX);
}

/** 오늘 읽을 글: 안 읽은 것부터 차례로, 다 읽었으면 가장 오래전에 읽은 것. 오늘 이미 읽었으면 null */
export function nextReading34(s: State34, day: number): Reading34 | null {
  if (Object.values(s.reads).some((r) => r[0] === day)) return null;
  const at = (r: Reading34) => s.reads[r.id]?.[0] ?? -1;
  return READINGS_34.reduce((a, b) => (at(b) < at(a) ? b : a));
}

/** guess 문장에서 뜻 고르기, use 다른 문장에 넣기 (글자만 같은 낱말은 다른 문장에서 뜻 고르기) */
export type Kind34 = "guess" | "use";
export type Question34 = {
  ask: string;
  before: string;
  target: string;
  after: string;
  /** 낱말 자리를 비우고 낸다 */
  blank: boolean;
  answer: string;
  options: string[];
  /** 처음 틀렸을 때 알려 주는 말 */
  hint: string;
  /** 답을 알고 나서 보여 주는 까닭 */
  why: string;
};

/** 복습 문제 종류: 상자가 오를 때마다 번갈아 낸다 */
export const reviewKind34 = (s: State34, w: Word34): Kind34 => ((s.words[w.id]?.[0] ?? 1) % 2 === 1 ? "use" : "guess");

export function makeQuestion34(w: Word34, kind: Kind34, rand: () => number = Math.random): Question34 {
  const sentence = w[kind];
  const open = sentence.indexOf("[");
  const close = sentence.indexOf("]");
  const parts = { before: sentence.slice(0, open), target: sentence.slice(open + 1, close), after: sentence.slice(close + 1) };
  const clue = `‘${w.clue}’에서 짐작할 수 있어요.`;
  if (kind === "use" && w.others) {
    return { ...parts, ask: unitOf(w).ask, blank: true, answer: parts.target, options: shuffle([parts.target, ...w.others], rand), hint: `이런 뜻이 들어가야 해요: ${w.meaning}`, why: w.why };
  }
  return {
    ...parts,
    ask: kind === "use" ? unitOf(w).ask : "표시한 말은 무슨 뜻일까요?",
    blank: false,
    answer: w.meaning,
    options: shuffle([w.meaning, ...w.otherMeanings], rand),
    hint: kind === "use" ? "앞뒤의 말을 다시 읽어 봐요." : `이 부분을 다시 읽어 봐요: ‘${w.clue}’`,
    why: kind === "use" ? w.why : clue,
  };
}
