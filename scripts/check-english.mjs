/**
 * 어린이 영어 검사: node scripts/check-english.mjs
 * 단어와 파닉스 데이터, 복습 간격, 하루 분량, 따라 말하기 판정, 연동 항목 모양, 출석과 점수를 본다.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() }, jsx: { runtime: "automatic" } });
const { ENGLISH_WORDS, ENGLISH_TOPICS, findWord } = await jiti.import("../content/english/words.ts");
const PH = await jiti.import("../content/english/phonics.ts");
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
const empty = { words: {}, reads: {}, today: null, mic: null };
let p = P.planDay(empty, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.newLimit, p.done], [0, 10, 5, false]);
const many = (n, due) => Object.fromEntries(ENGLISH_WORDS.slice(0, n).map((w) => [w.id, [1, due, 0]]));
p = P.planDay({ ...empty, words: many(20, 100) }, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.backlog], [20, 10, false]);
p = P.planDay({ ...empty, words: many(21, 100) }, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.backlog], [20, 0, true]);
p = P.planDay({ ...empty, words: many(3, 101), today: [100, 2, 3, 0] }, 100);
assert.deepEqual([p.review.length, p.fresh.length, p.newLimit, p.started, p.lesson], [0, 7, 3, true, null]);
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

// ── 2단계: 파닉스 데이터 ──
const { LESSONS, READ_WORDS, ALL_SOUNDS, LOOKALIKES, soundsUpTo, findRead } = PH;
assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
assert.equal(new Set(READ_WORDS.map((w) => w.id)).size, READ_WORDS.length);
assert.equal(new Set(ALL_SOUNDS.map((s) => s.g)).size, ALL_SOUNDS.length);
for (const c of "abcdefghijklmnoprstuvwxyz") assert.ok(ALL_SOUNDS.some((s) => s.g === c), `${c} 소리 없음`);
for (const l of LESSONS) {
  const known = new Set(soundsUpTo(l.id).map((s) => s.g));
  for (const s of l.sounds) {
    assert.equal(new Set(s.examples).size, 3, s.g);
    for (const w of s.examples) assert.ok(s.at === "start" ? w.startsWith(s.g) : w.endsWith(s.g), `${s.g} 예 ${w}`);
  }
  for (const w of l.words) {
    // 아직 배우지 않은 소리로 된 단어를 읽게 하지 않는다.
    for (const p of w.parts) assert.ok(known.has(p), `${l.id} ${w.id}: ${p}를 아직 안 배움`);
    assert.match(w.id, /^[a-z]{2,15}$/);
    assert.match(w.sentence, /^[A-Z].*[.?!]$/, w.id);
    assert.ok(w.sentence.toLowerCase().includes(w.id), `${w.id} 문장에 단어 없음`);
    assert.ok(w.sentence.split(" ").length <= 7, `${w.id} 문장이 김`);
    if (w.pic.t === "art") assert.ok(ENGLISH_ART[w.pic.v], `${w.id} 그림 없음`);
    assert.equal(judgeWord([w.id], w), "good", w.id);
    assert.equal(judgeSentence([w.sentence], w), "good", w.id);
  }
}
for (const id of LOOKALIKES.flat()) assert.ok(findRead(id), `LOOKALIKES ${id}`);
for (let n = 0; n < 30; n++) {
  for (const w of READ_WORDS) {
    const q = P.makeQuestion(w, "read");
    assert.equal(new Set(q.choices.map((c) => c.id)).size, 4, w.id);
    assert.equal(new Set(q.choices.map((c) => JSON.stringify(c.pic))).size, 4, `${w.id} 그림 겹침`);
    assert.ok(q.choices.includes(w));
    const { tiles } = P.makeQuestion(w, "spell");
    // 첫 차시는 배운 소리가 넷뿐이라 섞을 글자가 하나다.
    const extra = w.topic === "p01" ? 1 : 2;
    assert.equal(tiles.length, w.parts.length + extra, w.id);
    const left = [...tiles];
    for (const p of w.parts) left.splice(left.indexOf(p), 1);
    assert.equal(left.length, extra, w.id);
  }
  for (const l of LESSONS) for (const s of l.sounds) {
    const q = P.makeSoundQuestion(s, l.id);
    assert.equal(new Set(q.choices).size, 3, s.g);
    // 답이 둘이 되지 않는다: 같은 소리(c, k)나 단어에 실제로 있는 첫·끝 글자는 보기에 없다.
    for (const c of q.choices) if (c !== s.g) {
      assert.notEqual(ALL_SOUNDS.find((x) => x.g === c).same, s.same);
      assert.ok(!(s.at === "start" ? q.word.startsWith(c) : q.word.endsWith(c)), `${q.word} ${c}`);
    }
  }
}

// ── 2단계: 하루 분량 ──
const allWords = (box, due) => Object.fromEntries(ENGLISH_WORDS.map((w) => [w.id, [box, due, 0]]));
const past = { ...empty, words: allWords(5, 0) };
assert.equal(P.planDay({ ...empty, words: many(99, 200) }, 100).lesson, null);
p = P.planDay(past, 100);
assert.deepEqual([p.lesson.lesson.id, p.lesson.words.length, p.again.length], ["p01", 3, 0]);
// 오늘 1단계의 마지막 단어를 배웠으면 새 차시는 내일부터
assert.equal(P.planDay({ ...past, today: [100, 3, 3, 0] }, 100).lesson, null);
// 하다가 멈춘 차시는 같은 날에도, 다음 날에도 남은 단어부터
const half = { ...past, reads: { cat: [1, 101, 0] }, today: [100, 1, 1, 0] };
for (const d of [100, 101]) assert.deepEqual(P.planDay(half, d).lesson.words.map((w) => w.id), ["cap", "tap"]);
// 차시를 마친 날에는 다음 차시를 시작하지 않는다.
const one = { ...past, reads: Object.fromEntries(LESSONS[0].words.map((w) => [w.id, [1, 101, 0]])), today: [100, 3, 3, 0] };
assert.equal(P.planDay(one, 100).lesson, null);
assert.deepEqual([P.planDay(one, 101).lesson.lesson.id, P.planDay(one, 101).review.length], ["p02", 3]);
// 1단계 cat과 2단계 cat은 따로 센다.
assert.deepEqual(P.stateOf(half, findWord("cat")), [5, 0, 0]);
assert.deepEqual(P.stateOf(half, findRead("cat")), [1, 101, 0]);
assert.equal(P.planDay({ ...past, words: allWords(1, 100) }, 100).lesson, null);

// 처음부터 끝까지, 할 것이 없는 날이 하루도 없다.
{
  const s = structuredClone(empty);
  let begin = 0, end = 0, peak = 0;
  for (let day = 100; day < 220; day++) {
    s.today = null;
    const plan = P.planDay(s, day);
    assert.ok(plan.review.length || plan.fresh.length || plan.lesson || plan.again.length, `${day - 99}일째에 할 것이 없음`);
    peak = Math.max(peak, plan.review.length);
    for (const w of plan.review) (P.isRead(w) ? s.reads : s.words)[w.id] = P.afterReview(P.stateOf(s, w), true, day);
    for (const w of plan.fresh.slice(0, plan.newLimit)) s.words[w.id] = P.afterFirst(false, true, day);
    if (plan.lesson) {
      begin ||= day - 99;
      end = day - 99;
      for (const w of plan.lesson.words) s.reads[w.id] = P.afterFirst(false, true, day);
    }
    assert.ok(P.sentenceWords([], [], s).length > 0);
  }
  console.log(`2단계: ${begin}일째 시작, ${end}일째 ${LESSONS.length}차시 끝, 단어 ${READ_WORDS.length}개, 하루 복습 최대 ${peak}개`);
}

// ── 문제 ──
for (const w of ENGLISH_WORDS) for (const [kind, n] of [["pic", 4], ["sound", 3]]) {
  const q = P.makeQuestion(w, kind);
  assert.equal(new Set(q.choices.map((c) => c.id)).size, n);
  assert.ok(q.choices.includes(w));
}

// ── 다시 하기: 오늘 한 단어만, 새로 배웠거나 틀린 것부터 ──
{
  const ids = (s) => P.redoWords(s, 100).map((w) => w.id);
  const words = { cat: P.afterFirst(false, true, 100), dog: P.afterFirst(true, true, 100), bird: P.afterReview([2, 100, 0], true, 100), fish: P.afterReview([3, 100, 0], false, 100), bear: P.afterFirst(false, true, 99), lion: [5, 0, 0] };
  assert.deepEqual(ids({ ...empty, words }), ["cat", "fish", "dog", "bird"]);
  assert.deepEqual(ids({ ...empty, words, reads: { cat: P.afterFirst(false, true, 100) } }), ["cat", "fish", "dog", "bird"]);
  assert.equal(ids({ ...empty, words: allWords(1, 101) }).length, P.REDO_WORDS);
  // 오늘 한 단어가 남아 있지 않은 날에도 비지 않는다.
  assert.equal(ids(past).length, 3);
  assert.ok(ids({ ...past, reads: { cap: [5, 0, 0], tap: [5, 0, 0] } }).includes("cap"));
}

// ── 게임 ──
{
  const G = await jiti.import("../lib/english/games.ts");
  const readsOf = (n) => Object.fromEntries(LESSONS.slice(0, n).flatMap((l) => l.words).map((w) => [w.id, [1, 200, 0]]));
  assert.equal(G.gameOfDay(empty, 100), null);
  assert.equal(G.canPlay({ ...empty, words: many(4, 200) }, "balloon"), false);
  const cases = [
    ...Array.from({ length: 96 }, (_, i) => ({ ...empty, words: many(i + 5, 200) })),
    ...LESSONS.map((_, i) => ({ ...past, reads: readsOf(i + 1) })),
  ];
  for (const s of cases) for (let n = 0; n < 20; n++) {
    const known = (w) => assert.ok(P.stateOf(s, w), `${w.id}: 배우지 않은 단어`);
    const balloons = G.makeBalloons(s);
    assert.equal(balloons.length, G.BALLOON_ROUNDS);
    balloons.forEach((q, i) => {
      assert.equal(q.choices.length, G.BALLOON_CHOICES);
      assert.equal(q.choices.filter((c) => c.id === q.word.id).length, 1);
      assert.ok(q.word !== balloons[i - 1]?.word, "같은 단어가 잇달아 나옴");
      q.choices.forEach((c, j) => (known(c), q.choices.slice(j + 1).forEach((d) => assert.ok(!G.clash(c, d), `${c.id} ${d.id}`))));
    });
    const cards = G.makePairs(s);
    const pics = cards.filter((c) => c.side === "pic");
    assert.equal(cards.length, Object.keys({ ...s.words }).length >= 12 ? 12 : 8);
    assert.equal(new Set(pics.map((c) => c.word.id)).size, cards.length / 2);
    cards.forEach((c) => known(c.word));
    const frog = G.makeFrog(s);
    const lessons = LESSONS.filter((l) => P.lessonDone(s, l));
    assert.equal(frog.length, lessons.length ? G.FROG_STONES : 0);
    for (const q of frog) {
      assert.ok(q.sound.at === "start" && q.word.startsWith(q.sound.g));
      assert.equal(new Set(q.choices).size, 3);
      for (const c of q.choices) assert.ok(lessons.some((l) => l.sounds.some((x) => x.g === c)), `${c}: 배우지 않은 소리`);
    }
  }
  // 최근에 틀린 단어가 더 자주 나온다.
  const missed = { ...empty, words: { ...allWords(3, 200), cat: [1, 200, 1] } };
  let times = 0;
  for (let n = 0; n < 2000; n++) if (G.makeBalloons(missed).some((q) => q.word.id === "cat")) times++;
  assert.ok(times / 2000 > 0.15, `틀린 단어가 나온 판 ${times}/2000`);
  // 날마다 게임이 바뀐다.
  const all = { ...past, reads: readsOf(1) };
  assert.equal(new Set([100, 101, 102].map((d) => G.gameOfDay(all, d).id)).size, 3);
  // 중간 게임은 놀이방 판 수에 들어가지 않는다.
  const plays = [[100, "balloon", 3, 1], [100, "pairs", 2, 0], [99, "frog", 1, 0]];
  assert.ok(plays.every(G.validPlay));
  for (const v of [[100, "x", 1, 0], [100, "frog", 4, 0], [100, "frog", 1], null]) assert.ok(!G.validPlay(v));
  assert.deepEqual([G.roomLeft(plays, 100), G.starsOf(plays), G.midPlayed(plays, 100), G.midPlayed(plays, 99)], [2, 6, true, false]);
  assert.deepEqual([G.starsFor(8, 8), G.starsFor(7, 8), G.starsFor(4, 8), G.starsFor(0, 8)], [3, 3, 2, 1]);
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
assert.ok(validItem("eng/read/cat", [1, 20815, 0]));
assert.ok(validItem("eng/today", [20815, 5, 10, 1]));
assert.ok(validItem("eng/mic", 0));
for (const [k, v] of [["eng/word/cat", [0, 1, 0]], ["eng/word/cat", [6, 1, 0]], ["eng/word/cat", [1, 1]], ["eng/word/Cat", [1, 1, 0]], ["eng/word/cat", 1], ["eng/today", [1, 1, 1, 2]], ["eng/mic", 2], ["eng/x", 1], ["eng/read/c", [1, 1, 0]]])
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
assert.deepEqual(R.parseDays([{ day: 5, seconds: 9, says: ["w:cat", "r:cat", "t:cat", "x", 1], learned: 1 }, { day: -1, seconds: 1 }, null]), [{ day: 5, seconds: 9, says: ["w:cat", "r:cat", "t:cat"], learned: false, reviewed: false }]);
// SQL의 숫자가 코드와 같은지
const sql = readFileSync("supabase/tutor/15_english_days.sql", "utf8");
for (const part of [`learned then ${R.POINTS.learned} `, `reviewed then ${R.POINTS.reviewed} `, `cardinality(says), ${R.POINTS.sayMax})`, `active_seconds >= ${R.ATTEND_SECONDS} or learned then ${R.POINTS.attended} `]) assert.ok(sql.includes(part), part);

// ── AI 영어 친구 ──
const { TALK_TOPICS, BYE, HELLO, WORRY } = await jiti.import("../content/english/talks.ts");
const T = await jiti.import("../lib/english/talk.ts");
assert.ok(validItem("eng/talk", 1) && !validItem("eng/talk", 2));
assert.equal(new Set(TALK_TOPICS.map((t) => t.id)).size, TALK_TOPICS.length);
for (const t of TALK_TOPICS) {
  assert.match(t.id, /^[a-z]{2,20}$/);
  assert.ok(t.steps.length >= 3 && t.steps.length <= 5, `${t.id} 주고받는 횟수`);
  for (const s of t.steps) {
    assert.match(s.q, /^[A-Z][^?]*\?$/, s.q);
    assert.ok(!/\b(name|old|live|school|family|phone)\b/i.test(s.q), `개인정보를 묻는 질문: ${s.q}`);
    assert.deepEqual(T.checkTalk(s.react), { ok: true, text: s.react });
    assert.ok(s.ko && s.options.length >= 2, s.q);
    for (const o of s.options) {
      assert.ok(findWord(o.word), `${s.q} ${o.word}: 1단계 단어가 아님`);
      assert.ok(o.full.startsWith(o.first) && o.ko && o.pic, o.full);
      // 보기 그대로 말하면 가리거나 걱정으로 보지 않는다.
      assert.equal(T.maskTalk(o.full, []), o.full);
      assert.ok(!T.worryInTalk(o.full), o.full);
    }
  }
}
for (const line of [HELLO, BYE.en, WORRY.en]) assert.ok(!line.includes("?"));
for (const text of ["my name is minsu", "I am Minsu", "I live in Busan", "i live in busan", "I go to Hana elementary school", "call 010-1234-5678", "저는 하나초등학교 다녀요"]) assert.ok(T.hasPrivate(T.maskTalk(text, [])), text);
for (const text of ["I like dogs", "It's big", "i like pizza", "Yes I can", "My bag is black", "I like Pizza and Milk"]) assert.ok(!T.hasPrivate(T.maskTalk(text, [])), text);
for (const text of ["he hit me", "I'm scared", "dad hits me", "무서워요"]) assert.ok(T.worryInTalk(text), text);
for (const text of ["I like dogs", "I am happy", "I am sleepy", "I can hit the ball"]) assert.ok(!T.worryInTalk(text), text);
assert.ok(T.checkTalk("You like dogs! Dogs are cute.").ok);
for (const text of ["", "Do you like dogs?", "That is wrong. You should say dogs.", "What is your name", "좋아요!", "Great 😀", "x ".repeat(30)]) assert.ok(!T.checkTalk(text).ok, text);
const talkSql = readFileSync("supabase/tutor/16_english_talks.sql", "utf8");
assert.ok(talkSql.includes(`c_limit constant integer := ${T.TALK_SECONDS};`));
const { CHILD_DAILY_CALLS } = await jiti.import("../lib/tutor/chat-ai.ts");
assert.ok(T.TALK_AI_CALLS < CHILD_DAILY_CALLS);

console.log("어린이 영어 검사 통과");
