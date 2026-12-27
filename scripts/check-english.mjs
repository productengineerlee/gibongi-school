/**
 * 어린이 영어 검사: node scripts/check-english.mjs
 * 단어 데이터, 복습 간격, 하루 분량, 따라 말하기 판정, 연동 항목 모양, 출석과 점수를 본다.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() }, jsx: { runtime: "automatic" } });
const { ENGLISH_WORDS, ENGLISH_TOPICS, findWord } = await jiti.import("../content/english/words.ts");
const P = await jiti.import("../lib/english/plan.ts");
const { judgeWord, judgeSentence } = await jiti.import("../lib/english/judge.ts");
const { validItem } = await jiti.import("../lib/learn/items.ts");
const { ENGLISH_ART } = await jiti.import("../components/english/EnglishPic.tsx");

// ── 단어 ──
assert.equal(ENGLISH_WORDS.length, 100);
assert.equal(new Set(ENGLISH_WORDS.map((w) => w.id)).size, 100);
for (const t of ENGLISH_TOPICS) {
  const words = ENGLISH_WORDS.filter((w) => w.topic === t.id);
  assert.equal(words.length, 10, t.id);
  // 같은 주제에서 그림과 한글이 모두 같으면 문제의 답이 둘이 된다.
  assert.equal(new Set(words.map((w) => JSON.stringify([w.pic, w.label && w.ko]))).size, 10, `${t.id} 그림 겹침`);
}
for (const w of ENGLISH_WORDS) {
  assert.match(w.sentence, new RegExp(`\\b${w.id}\\b`, "i"), `${w.id} 문장에 단어 없음`);
  assert.match(w.sentence, /^[A-Z].*[.?]$/, w.id);
  assert.ok(w.ko && w.sentenceKo, w.id);
  if (w.pic.t === "art") assert.ok(ENGLISH_ART[w.pic.v], `${w.id} 그림 없음`);
  assert.equal(judgeWord([w.id], w), "good", w.id);
  assert.equal(judgeSentence([w.sentence], w), "good", w.id);
}

// ── 복습 간격: 1 → 3 → 7 → 14일, 그다음 익힘 ──
let st = P.afterFirst(false, true, 100);
assert.deepEqual(st, [1, 101, 0]);
const seen = [];
for (let d = 101; st[0] < P.MASTERED; d = st[1]) {
  const next = P.afterReview(st, true, d);
  seen.push(next[0] === P.MASTERED ? "익힘" : next[1] - d);
  st = next;
}
assert.deepEqual(seen, [3, 7, 14, "익힘"]);
assert.deepEqual(P.afterReview([4, 200, 1], false, 200), [1, 201, 2]);
assert.deepEqual(P.afterFirst(true, true, 100), [2, 103, 0]);
assert.deepEqual(P.afterFirst(true, false, 100), [1, 101, 1]);
// 한국 시간 자정에 날이 바뀐다.
assert.equal(P.dayNumber(Date.UTC(2026, 11, 27, 15)) - P.dayNumber(Date.UTC(2026, 11, 27, 14, 59)), 1);

// ── 하루 분량 ──
const empty = { words: {}, today: null, mic: null };
let p = P.planDay(empty, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.newLimit, p.done], [0, 10, 5, false]);
const many = (n, due) => Object.fromEntries(ENGLISH_WORDS.slice(0, n).map((w) => [w.id, [1, due, 0]]));
p = P.planDay({ ...empty, words: many(20, 100) }, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.backlog], [20, 10, false]);
p = P.planDay({ ...empty, words: many(21, 100) }, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.backlog], [20, 0, true]);
p = P.planDay({ ...empty, words: many(3, 101), today: [100, 2, 3, 0] }, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.newLimit, p.started, p.nextIn], [0, 7, 3, true, 1]);
p = P.planDay({ ...empty, words: many(5, 101), today: [100, 5, 5, 1] }, 101);
assert.deepEqual([p.review.length, p.newLimit, p.done], [5, 5, false]);

// 날마다 모두 맞히며 끝까지: 복습이 밀리지 않고 100개를 모두 익힌다.
for (const rate of [1, 0.8]) {
  const s = structuredClone(empty);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let day = 100, lastNew = 0, peak = 0;
  for (; day < 600 && !(ENGLISH_WORDS.every((w) => s.words[w.id]?.[0] === P.MASTERED)); day++) {
    const plan = P.planDay(s, day);
    peak = Math.max(peak, plan.review.length);
    for (const w of plan.review) s.words[w.id] = P.afterReview(s.words[w.id], rand() < rate, day);
    const add = plan.fresh.slice(0, plan.newLimit);
    if (add.length) lastNew = day - 99;
    for (const w of add) s.words[w.id] = P.afterFirst(false, rand() < rate, day);
  }
  assert.ok(day < 600, "끝나지 않음");
  console.log(`정답률 ${rate * 100}%: 새 단어 ${lastNew}일째까지, 모두 익히기 ${day - 100}일, 하루 복습 최대 ${peak}개`);
}

// ── 문제 ──
for (const w of ENGLISH_WORDS) for (const [kind, n] of [["pic", 4], ["sound", 3]]) {
  const q = P.makeQuestion(w, kind);
  assert.equal(new Set(q.choices.map((c) => c.id)).size, n);
  assert.ok(q.choices.includes(w));
}

// ── 따라 말하기 ──
const heard = (id, ...h) => judgeWord(h, findWord(id));
assert.equal(heard("two", "2"), "good");
assert.equal(heard("cat", "hello", "Cats"), "good");
assert.equal(heard("notebook", "note book"), "good");
assert.equal(heard("cat", "cap"), "near");
assert.equal(heard("tiger", "banana"), "far");
assert.equal(heard("cat"), "far");
assert.equal(judgeSentence(["i see cat"], findWord("cat")), "good");
assert.equal(judgeSentence(["see cat"], findWord("cat")), "near");
assert.equal(judgeSentence([], findWord("cat")), "far");

// ── 연동 항목 ──
assert.ok(validItem("eng/word/cat", [1, 20815, 0]));
assert.ok(validItem("eng/today", [20815, 5, 10, 1]));
assert.ok(validItem("eng/mic", 0));
for (const [k, v] of [["eng/word/cat", [0, 1, 0]], ["eng/word/cat", [6, 1, 0]], ["eng/word/cat", [1, 1]], ["eng/word/Cat", [1, 1, 0]], ["eng/word/cat", 1], ["eng/today", [1, 1, 1, 2]], ["eng/mic", 2], ["eng/x", 1]])
  assert.ok(!validItem(k, v), `${k} ${JSON.stringify(v)}`);

// ── 출석과 점수 ──
const R = await jiti.import("../lib/english/rewards.ts");
const day = (o) => ({ day: 1, seconds: 0, says: 0, learned: false, reviewed: false, ...o });
assert.equal(R.DAY_MAX, 50);
assert.equal(R.pointsOf(day({})).total, 0);
assert.equal(R.pointsOf(day({ seconds: 599, says: 3 })).total, 3);
assert.equal(R.pointsOf(day({ seconds: 600 })).total, 10);
assert.equal(R.pointsOf(day({ learned: true, reviewed: true, says: 30, seconds: 3000 })).total, 50);
// 2026-12-28은 월요일, 2027-01-03은 일요일
const mon = P.dayNumber(Date.UTC(2026, 11, 28));
assert.deepEqual([0, 3, 6, 7].map((n) => R.weekStart(mon + n) - mon), [0, 0, 0, 7]);
assert.deepEqual(R.parseDays([{ day: 5, seconds: 9, says: ["w:cat", "x", 1], learned: 1 }, { day: -1, seconds: 1 }, null]), [{ day: 5, seconds: 9, says: ["w:cat"], learned: false, reviewed: false }]);
// SQL의 숫자가 코드와 같은지
const sql = readFileSync("supabase/tutor/15_english_days.sql", "utf8");
for (const part of [`learned then ${R.POINTS.learned} `, `reviewed then ${R.POINTS.reviewed} `, `cardinality(says), ${R.POINTS.sayMax})`, `active_seconds >= ${R.ATTEND_SECONDS} or learned then ${R.POINTS.attended} `]) assert.ok(sql.includes(part), part);

console.log("어린이 영어 검사 통과");
