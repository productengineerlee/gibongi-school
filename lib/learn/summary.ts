import { READ_WORDS } from "@/content/english/phonics";
import { ENGLISH_TOPICS, ENGLISH_WORDS } from "@/content/english/words";
import { BASE_LESSONS } from "@/content/korean/base";
import { READINGS } from "@/content/korean/readings";
import { READINGS_34 } from "@/content/korean/readings34";
import { SENTENCES_34 } from "@/content/korean/sentences34";
import { KOREAN_STEPS, KOREAN_WORDS } from "@/content/korean/words";
import { WORDS_34 } from "@/content/korean/words34";
import { GRADES, MATH_UNITS } from "@/content/math/curriculum";
import { WRITE_TOPICS_34 } from "@/content/korean/writing34";
import { WRITING_PROMPTS } from "@/content/korean/writing";
import { findScience, SCIENCE_LESSONS } from "@/content/science";
import { SOKDAM_TOPICS } from "@/content/sokdam";
import { MASTERED } from "@/lib/english/plan";
import { writings, type WriteState } from "@/lib/korean/plan";
import { GRADE8_UNITS, GRADES as HANJA_GRADES } from "@/lib/hanja/grade8";
import { thinkNotes, type ThinkState } from "@/lib/science/think";
import { paragraphs34, type ParaState } from "@/lib/korean/plan34";

/**
 * '내 점수' 화면: 계정에 연동된 기록(learn_progress)을 과목별로 센다. 읽기만 하는 순수 함수.
 * 항목 이름과 값의 모양은 items.ts를 따른다.
 */

export type ProgressRow = { item: string; value: unknown; changed_at: string };

/** 날짜별 기록 한 줄 */
export type DayEntry = { day: string; subject: string; text: string };

/** 연동하기 전 기록은 언제 했는지 몰라 1970년으로 들어 있다 (guest.ts의 LONG_AGO) */
const KNOWN_SINCE = Date.UTC(2020, 0, 1);

type HanjaRecord = { total: number; strokeScore: number; quizScore: number; chars?: string };

export function summarizeLearning(rows: ProgressRow[], dayOf: (d: Date) => string) {
  const values = new Map(rows.map((r) => [r.item, r.value]));
  const stars = (id: string) => Number(values.get(`math/${id}`) ?? 0);

  const math = GRADES.map((grade) => {
    const all = MATH_UNITS.filter((u) => u.grade === grade);
    const units = all
      .map((u) => ({
        id: u.id,
        title: `${u.term}학기 ${u.no}단원 ${u.title}`,
        done: u.lessons.filter((l) => stars(l.id) > 0).length,
        total: u.lessons.length,
        stars: u.lessons.reduce((n, l) => n + stars(l.id), 0),
        test: stars(`${u.id}/test`),
      }))
      .filter((u) => u.done > 0 || u.test > 0);
    return { grade, units, done: units.reduce((n, u) => n + u.done, 0), total: all.reduce((n, u) => n + u.lessons.length, 0) };
  }).filter((g) => g.units.length > 0);

  const chars = (prefix: string, v: number) => rows.filter((r) => r.item.startsWith(prefix) && r.value === v).map((r) => r.item.slice(prefix.length));
  const learned = chars("hanja/learned/", 1);
  const known = chars("hanja/known/", 1);
  const quizzes = rows
    .filter((r) => r.item.startsWith("hanja/record/"))
    .sort((a, b) => Date.parse(b.changed_at) - Date.parse(a.changed_at))
    .map((r) => r.value as HanjaRecord);
  /** 8급 묶음에 섞인 短(6급Ⅱ)만 배웠을 때 6급Ⅱ를 시작한 것으로 보지 않는다 */
  const inGrade8 = new Set(GRADE8_UNITS.flatMap((u) => [...u.chars]));
  const hanja = {
    learned: learned.length,
    grades: HANJA_GRADES.map((g, i) => ({ name: g.name, started: i === 0 || [...learned, ...known].some((c) => g.chars.has(c) && !inGrade8.has(c)), learned: learned.filter((c) => g.chars.has(c)).length, known: known.filter((c) => g.chars.has(c)).length, total: g.chars.size })),
    missed: chars("hanja/known/", 0),
    quizzes: quizzes.slice(0, 10).map((q) => ({ total: Math.round(q.total), chars: q.chars ?? "" })),
  };

  const topics = SOKDAM_TOPICS.map((t) => ({ id: t.id, title: `${t.emoji} ${t.title}`, done: t.items.filter((i) => values.get(`sokdam/${i.id}`) === 1).length, total: t.items.length }));
  const sokdam = { topics, done: topics.reduce((n, t) => n + t.done, 0), total: topics.reduce((n, t) => n + t.total, 0) };

  const box = (id: string) => (values.get(`eng/word/${id}`) as number[] | undefined)?.[0] ?? 0;
  const english = {
    met: ENGLISH_WORDS.filter((w) => box(w.id) > 0).length,
    mastered: ENGLISH_WORDS.filter((w) => box(w.id) === MASTERED).length,
    total: ENGLISH_WORDS.length,
    reads: READ_WORDS.filter((w) => values.has(`eng/read/${w.id}`)).length,
    readsTotal: READ_WORDS.length,
    topics: ENGLISH_TOPICS.map((t) => {
      const words = ENGLISH_WORDS.filter((w) => w.topic === t.id);
      return { id: t.id, title: `${t.emoji} ${t.title}`, done: words.filter((w) => box(w.id) > 0).length, total: words.length };
    }),
  };

  const korBox = (id: string) => (values.get(`kor/word/${id}`) as number[] | undefined)?.[0] ?? 0;
  const korStart = values.get("kor/start") as number[] | undefined;
  const isoDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);
  const lines = writings({ writes: Object.fromEntries(rows.filter((r) => r.item.startsWith("kor/write/")).map((r) => [r.item.slice(10), r.value as WriteState])) });
  const paras = paragraphs34(Object.fromEntries(rows.filter((r) => r.item.startsWith("kor/para34/")).map((r) => [r.item.slice(11), r.value as ParaState])));
  const korean = {
    /** 한 줄 쓰기. 새로 쓴 것부터. 공책에 쓴 날은 text가 비어 있다 */
    lines: lines.map((w) => ({ day: isoDay(w.day), ask: WRITING_PROMPTS.find((p) => p.no === w.no)?.ask ?? "", text: w.text })),
    /** 3·4학년 문단 쓰기. 새로 쓴 것부터. 공책에 쓴 날은 text가 비어 있다 */
    paras: paras.map((p) => ({ day: isoDay(p.day), ask: WRITE_TOPICS_34.find((t) => t.no === p.no)?.title ?? "", text: p.parts.join(" ").trim() })),
    /** 시작 단계 찾기 결과. base가 0이면 한글 기초는 필요 없음 */
    start: korStart ? { base: korStart[1], step: korStart[2] } : null,
    bases: BASE_LESSONS.filter((l) => values.has(`kor/base/${l.no}`)).length,
    basesTotal: BASE_LESSONS.length,
    met: KOREAN_WORDS.filter((w) => korBox(w.id) > 0).length,
    mastered: KOREAN_WORDS.filter((w) => korBox(w.id) === MASTERED).length,
    total: KOREAN_WORDS.length,
    /** 3·4학년 낱말, 글, 문장 공부 */
    g34: { met: WORDS_34.filter((w) => values.has(`kor/word34/${w.id}`)).length, total: WORDS_34.length, reads: READINGS_34.filter((r) => values.has(`kor/read34/${r.id}`)).length, readsTotal: READINGS_34.length, sents: SENTENCES_34.filter((l) => values.has(`kor/sent34/${l.no}`)).length, sentsTotal: SENTENCES_34.length },
    reads: READINGS.filter((r) => values.has(`kor/read/${r.id}`)).length,
    readsTotal: READINGS.length,
    steps: KOREAN_STEPS.map((s) => ({ id: s.step, title: `${s.step}단계 ${s.title}`, done: s.words.filter((w) => korBox(w.id) > 0).length, total: s.words.length })),
  };

  const notes = thinkNotes(Object.fromEntries(rows.filter((r) => r.item.startsWith("sci/think/")).map((r) => [r.item.slice(10), r.value as ThinkState])));
  const science = {
    done: SCIENCE_LESSONS.filter((l) => values.has(`sci/lesson/${l.id}`)).length,
    total: SCIENCE_LESSONS.length,
    /** 생각 말하기. 새로 한 것부터 */
    notes: notes.map((n) => ({ key: `${n.lesson}/${n.day}`, day: isoDay(n.day), title: findScience(n.lesson)?.title ?? "", before: n.before, after: n.after })),
  };

  return { math, hanja, sokdam, english, korean, science, days: dayEntries(rows, dayOf, korean.lines.map((l) => l.day), korean.paras.map((p) => p.day)) };
}

/** 항목이 마지막으로 바뀐 날로 묶는다 (항목마다 날짜가 하나만 남아서, 다시 한 날은 빠질 수 있다) */
function dayEntries(rows: ProgressRow[], dayOf: (d: Date) => string, wrote: string[], wrotePara: string[]): DayEntry[] {
  type Day = { lessons: string[]; tests: string[]; hanja: string[]; quizzes: number[]; sokdam: number; words: number; korean: number; bases: string[]; reads: string[]; sents: string[]; science: string[] };
  const blank = (): Day => ({ lessons: [], tests: [], hanja: [], quizzes: [], sokdam: 0, words: 0, korean: 0, bases: [], reads: [], sents: [], science: [] });
  const days = new Map<string, Day>();
  const lessonTitle = new Map(MATH_UNITS.flatMap((u) => u.lessons.map((l) => [l.id, l.title] as const)));
  const unitTitle = new Map(MATH_UNITS.map((u) => [u.id, u.title]));

  for (const r of [...rows].sort((a, b) => Date.parse(a.changed_at) - Date.parse(b.changed_at))) {
    const at = new Date(r.changed_at);
    if (!(at.getTime() >= KNOWN_SINCE)) continue;
    const key = dayOf(at);
    const d = days.get(key) ?? blank();
    const star = "⭐".repeat(Number(r.value) || 0);
    if (r.item.startsWith("math/")) {
      const id = r.item.slice(5);
      if (id.endsWith("/test")) d.tests.push(`${unitTitle.get(id.slice(0, -5)) ?? id} 단원 마무리 ${star}`);
      else d.lessons.push(`${lessonTitle.get(id) ?? id} ${star}`);
    } else if (r.item.startsWith("hanja/learned/")) d.hanja.push(r.item.slice(14));
    else if (r.item.startsWith("hanja/record/")) d.quizzes.push(Math.round((r.value as HanjaRecord).total));
    else if (r.item.startsWith("sokdam/") && r.value === 1) d.sokdam++;
    else if (/^eng\/(word|read)\//.test(r.item)) d.words++;
    else if (/^kor\/word(34)?\//.test(r.item)) d.korean++;
    else if (r.item.startsWith("kor/base/")) d.bases.push(`${r.item.slice(9)}차시`);
    else if (r.item.startsWith("kor/read/")) d.reads.push(READINGS.find((x) => `${x.id}` === r.item.slice(9))?.title ?? "짧은 글");
    else if (r.item.startsWith("kor/read34/")) d.reads.push(READINGS_34.find((x) => `${x.id}` === r.item.slice(11))?.title ?? "글");
    else if (r.item.startsWith("kor/sent34/")) d.sents.push(SENTENCES_34.find((x) => `${x.no}` === r.item.slice(11))?.title ?? "문장");
    else if (r.item.startsWith("sci/lesson/")) d.science.push(findScience(r.item.slice(11))?.title ?? "과학 차시");
    else continue;
    days.set(key, d);
  }

  // 한 줄 쓰기와 문단 쓰기는 나중에 고쳐도 쓴 날에 남는다.
  for (const day of [...wrote, ...wrotePara]) if (!days.has(day)) days.set(day, blank());

  const out: DayEntry[] = [];
  for (const [day, d] of days) {
    const math = [...d.lessons, ...d.tests];
    if (math.length) out.push({ day, subject: "초등수학", text: math.join(", ") });
    const hanja = [d.hanja.length && `${d.hanja.join(" ")} 따라 쓰기`, d.quizzes.length && `퀴즈 ${d.quizzes.map((q) => `${q}점`).join(", ")}`].filter(Boolean);
    if (hanja.length) out.push({ day, subject: "한자", text: hanja.join(" · ") });
    if (d.sokdam) out.push({ day, subject: "속담", text: `${d.sokdam}개 배움` });
    const korean = [d.bases.length && `한글 기초 ${d.bases.join(", ")}`, d.korean && `낱말 ${d.korean}개 배우거나 복습`, d.reads.length && `글 읽기: ${d.reads.join(", ")}`, d.sents.length && `문장 공부: ${d.sents.join(", ")}`, wrote.includes(day) && "한 줄 쓰기", wrotePara.includes(day) && "문단 쓰기"].filter(Boolean);
    if (korean.length) out.push({ day, subject: "초등국어", text: korean.join(" · ") });
    if (d.science.length) out.push({ day, subject: "초등과학", text: d.science.join(", ") });
    if (d.words) out.push({ day, subject: "영어", text: `단어 ${d.words}개 배우거나 복습` });
  }
  return out;
}
