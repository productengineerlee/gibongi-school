import { READINGS_34, type Reading34 } from "@/content/korean/readings34";
import { SENTENCES_34, type SentenceLesson34 } from "@/content/korean/sentences34";
import { UNITS_34, WORDS_34, type Word34 } from "@/content/korean/words34";
import { WRITE_TOPICS_34, type WriteTopic34 } from "@/content/korean/writing34";
import { GAPS, MASTERED, shuffle, type WordState } from "@/lib/review";
import { REVIEW_MAX, type ReadState, type TodayState } from "./plan";

/** 초등국어 3·4학년 낱말 규칙. 1·2학년과 기록이 섞이지 않게 따로 둔다. 화면 없이 검사할 수 있게 순수 함수로 둔다. */
/** 문단 쓰기. 쓴 날마다 하나. how: 0 지웠거나 그날은 쉼, 1 화면에 씀, 2 공책에 씀 */
export type ParaState = [topic: number, how: number, main: string, first: string, second: string];
export type State34 = { words: Record<string, WordState>; reads: Record<string, ReadState>; sents: Record<string, ReadState>; paras: Record<string, ParaState>; today: TodayState | null };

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

/** 낱말 다음에 하는 ‘오늘의 공부 하나’ */
export type Study34 = { kind: "read"; reading: Reading34 } | { kind: "sent"; lesson: SentenceLesson34 } | { kind: "write" };

/** 안 한 것부터 차례로, 다 했으면 가장 오래전에 한 것 */
const oldest = <T>(xs: T[], dayOf: (x: T) => number | undefined): T => xs.reduce((a, b) => ((dayOf(b) ?? -1) < (dayOf(a) ?? -1) ? b : a));
const lastDay = (states: Record<string, ReadState>) => Math.max(-1, ...Object.values(states).map((v) => v[0]));

/**
 * 오늘의 공부 하나: 글을 읽은 다음 날은 글이 아닌 공부, 그다음 날은 다시 글. 따로 세지 않고 남은 기록의 날짜로 정한다.
 * 글이 아닌 공부 가운데 가장 오래전에 한 것이 나와서 글 → 문장 → 글 → 쓰기로 돌아간다.
 * 오늘 이미 하나를 했으면(홈에서 골라 한 것도) null.
 */
export function nextStudy34(s: State34, day: number): Study34 | null {
  const read = lastDay(s.reads);
  const others: { last: number; study: () => Study34 }[] = [
    { last: lastDay(s.sents), study: () => ({ kind: "sent", lesson: oldest(SENTENCES_34, (l) => s.sents[l.no]?.[0]) }) },
    // 쓰지 않고 쉰 날도 한 번으로 친다. 아니면 쉬는 아이에게 글 읽기가 다시 나오지 않는다.
    { last: Math.max(-1, ...Object.keys(s.paras).map(Number)), study: () => ({ kind: "write" }) },
  ];
  const other = Math.max(...others.map((o) => o.last));
  if (read === day || other === day) return null;
  if (read > other) return oldest(others, (o) => o.last).study();
  return { kind: "read", reading: oldest(READINGS_34, (r) => s.reads[r.id]?.[0]) };
}
/** 화면에 쓰는 이름. 글 ‘그림자’, 문장 공부 ‘누가 어찌하다’ */
export const studyName34 = (x: Study34) => (x.kind === "read" ? `글 ‘${x.reading.title}’` : x.kind === "sent" ? `문장 공부 ‘${x.lesson.title}’` : "문단 쓰기");

export type Paragraph34 = { day: number; no: number; parts: [string, string, string] };
/** 모은 문단. 새로 쓴 것부터. 공책에 쓴 날은 parts가 비어 있다 */
export const paragraphs34 = (paras: State34["paras"]): Paragraph34[] =>
  Object.entries(paras)
    .filter(([, p]) => p[1] > 0)
    .map(([day, [no, , ...parts]]) => ({ day: Number(day), no, parts }))
    .sort((a, b) => b.day - a.day);

/** 글감 차례: 안 쓴 것부터, 다 썼으면 가장 오래전에 쓴 것부터 */
export function topicOrder34(paras: State34["paras"]): WriteTopic34[] {
  const last = new Map(paragraphs34(paras).reverse().map((p) => [p.no, p.day]));
  return [...WRITE_TOPICS_34].sort((a, b) => (last.get(a.no) ?? 0) - (last.get(b.no) ?? 0));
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
