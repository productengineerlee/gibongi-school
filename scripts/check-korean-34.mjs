/**
 * 초등국어 3·4학년 낱말과 하루 공부 규칙을 검사한다: node scripts/check-korean-34.mjs
 *   --list  묶음마다 낱말, 문장, 보기를 모두 보여 준다 (답이 둘이 되지 않는지 눈으로 볼 때)
 */
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

// 규칙 파일이 쓰는 @/… 와 확장자 없는 경로를 node가 찾게 한다.
registerHooks({
  resolve(spec, ctx, next) {
    if (!/^(@\/|\.)/.test(spec)) return next(spec, ctx);
    const url = spec.startsWith("@/") ? new URL(`../${spec.slice(2)}`, import.meta.url) : new URL(spec, ctx.parentURL);
    return next(existsSync(url) ? url.href : `${url.href}.ts`, ctx);
  },
});
const { plain34, UNITS_34, WORDS_34 } = await import("../content/korean/words34.ts");
const { SENTENCES_34 } = await import("../content/korean/sentences34.ts");
const { makeQuestion34, mateOf, nextStudy34, topicOrder34, NEW_PER_DAY_34, planDay34, redoWords34, reviewKind34 } = await import("../lib/korean/plan34.ts");
const { READINGS_34 } = await import("../content/korean/readings34.ts");
const { REVIEW_MAX } = await import("../lib/korean/plan.ts");
const { afterFirst, afterReview, MASTERED } = await import("../lib/review.ts");
const { validItem } = await import("../lib/learn/items.ts");

const errors = [];
const must = (ok, why) => ok || errors.push(why);
const code = (s) => s.charCodeAt(0) - 0xac00;
const onset = (s) => Math.floor(code(s) / 588);
/** 받침이 있는지 (뒤에 오는 이/가, 을/를이 달라진다) */
const closed = (s) => code(s.at(-1)) % 28 > 0;
/** 앞말의 받침에 따라 모양이 바뀌는 토씨 */
const PARTICLE = /^(은|는|이|가|을|를|과|와|으로|로|예요|이에요)(?=[ .,?]|$)/;

// 1. 낱말과 문장
must(UNITS_34.length === 10 && UNITS_34.every((u) => u.words.length === 10), "열 묶음에 열 개씩이어야 해요");
const sentences = WORDS_34.flatMap((w) => [plain34(w.guess), plain34(w.use)]);
must(new Set(sentences).size === sentences.length, `겹치는 문장: ${sentences.filter((s, i) => sentences.indexOf(s) !== i)}`);
let longest = 0;
for (const u of UNITS_34) {
  const twins = new Map();
  for (const w of u.words) {
    const bad = (why) => errors.push(`${w.id} ${w.word}: ${why}`);
    const targets = [];
    for (const s of [w.guess, w.use]) {
      const marks = s.match(/\[[^\]]+\]/g) ?? [];
      if (marks.length !== 1) bad(`[ ]는 하나여야 해요: ${s}`);
      const target = (marks[0] ?? "[가]").slice(1, -1);
      targets.push(target);
      if (w.word.endsWith("다") ? onset(target) !== onset(w.word) : target !== w.word) bad(`[ ] 안이 낱말과 달라요: ${target}`);
      if (!/[.?]$/.test(s)) bad("문장 부호로 끝나야 해요");
      if (s.length > 60) bad(`문장이 길어요 (${s.length}자)`);
      if (/ {2}|[^가-힣0-9 .,?‘’[\]]/.test(s)) bad(`쓰지 않는 글자가 있어요: ${s}`);
    }
    if (!w.guess.replace(/\[[^\]]+\]/, "|").includes(w.clue)) bad(`짐작할 부분이 문장에 없어요: ${w.clue}`);
    const meanings = [w.meaning, ...w.otherMeanings];
    if (new Set(meanings).size !== 3) bad("뜻 보기가 겹쳐요");
    if (meanings.some((m) => m.length > 30 || /[.?]$/.test(m))) bad("뜻이 길거나 마침표가 있어요");
    if (w.meaning.split(/[ ,]/).some((t) => t === w.word) || w.mate?.split(", ").includes(w.word)) bad("뜻에 낱말이 그대로 들어 있어요");
    if (w.meaning.length > Math.max(...w.otherMeanings.map((m) => m.length))) longest++;
    if (!w.why.endsWith("요.")) bad("까닭이 없어요");
    if (!!u.mateName !== !!w.mate) bad("함께 알아 둘 말이 빠졌어요");
    if (w.others) {
      const options = [targets[1], ...w.others];
      if (new Set(options).size !== 3) bad(`보기가 겹쳐요: ${options}`);
      const after = w.use.slice(w.use.indexOf("]") + 1);
      const particle = after.match(PARTICLE)?.[1];
      if (particle && new Set(options.map(closed)).size > 1) bad(`토씨 ‘${particle}’가 답을 알려 줘요: ${options}`);
      // 비슷한말은 빈칸에 들어가도 말이 되므로 보기에 넣지 않는다.
      if (u.unit === 2 && w.others.some((o) => onset(o) === onset(w.mate) && o[0] === w.mate[0])) bad("비슷한말이 보기에 있어요");
    } else if (u.unit !== 6) bad("빈칸 보기가 없어요");
    twins.set(w.word, [...(twins.get(w.word) ?? []), w]);
  }
  // 글자만 같은 낱말은 서로의 뜻이 보기에 있어야 한다.
  if (u.unit === 6) for (const pair of twins.values()) must(pair.length === 2 && pair[0].otherMeanings.includes(pair[1].meaning) && pair[1].otherMeanings.includes(pair[0].meaning), `6묶음 짝이 어긋나요: ${pair[0].word}`);
  // 짝은 같은 날 함께 배운다 (앞뒤로 붙어 있어야 한다).
  if (u.unit === 3) for (let i = 0; i < 10; i += 2) must(u.words[i].mate === u.words[i + 1].word && u.words[i + 1].mate === u.words[i].word, `3묶음 짝이 어긋나요: ${u.words[i].word}`);
}
must(longest <= 40, `바른 뜻이 가장 긴 낱말이 ${longest}개예요. 길이로 답을 알 수 있어요`);

// 2. 문제
for (const w of WORDS_34) for (const kind of ["guess", "use"]) {
  const q = makeQuestion34(w, kind);
  must(q.options.length === 3 && q.options.filter((o) => o === q.answer).length === 1, `${w.id} ${kind}: 답이 하나가 아니에요`);
  must(q.before + q.target + q.after === plain34(w[kind]), `${w.id} ${kind}: 문장이 달라요`);
  if (q.blank) must(!(q.before + q.after).includes(q.answer) || w.word.length === 1, `${w.id}: 빈칸 밖에 답이 있어요`);
}

// 3. 날짜 흐름: 날마다 하면 첫날 새 낱말 4개, 다음 날 그 낱말의 복습이 나온다
const studyId = (s, day) => {
  const x = nextStudy34(s, day);
  return x && (x.kind === "read" ? `read ${x.reading.id}` : x.kind === "sent" ? `sent ${x.lesson.no}` : "write");
};
function doStudy(s, day) {
  const [kind, id] = studyId(s, day).split(" ");
  if (kind === "write") {
    // 쓰지 않고 쉰 날(0)도 차례가 넘어가야 한다
    s.paras[day] = [topicOrder34(s.paras)[0].no, day % 3 ? 1 : 0, ...(day % 3 ? ["가.", "나.", "다."] : ["", "", ""])];
    return [`kor/para34/${day}`, s.paras[day]];
  }
  const v = kind === "read" ? [day, 4] : [day, 7];
  s[kind === "read" ? "reads" : "sents"][id] = v;
  return [`kor/${kind}34/${id}`, v];
}
function run(right, days) {
  const s = { words: {}, reads: {}, sents: {}, paras: {}, today: null };
  const log = [];
  for (let day = 20000; day < 20000 + days; day++) {
    const p = planDay34(s, day);
    must(p.review.length <= REVIEW_MAX && p.fresh.length <= NEW_PER_DAY_34, `${day}: 하루 양이 넘어요`);
    log.push(p);
    for (const w of p.review) {
      reviewKind34(s, w);
      s.words[w.id] = afterReview(s.words[w.id], right(), day);
    }
    for (const w of p.fresh) s.words[w.id] = afterFirst(false, right(), day);
    // 글 → 문장 공부 → 글 → 쓰기로 돌아가고, 다 하면 처음 것부터 다시 나온다
    const n = day - 20000;
    const want = n % 4 === 3 ? "write" : n % 4 === 1 ? `sent ${(((n - 1) / 4) % SENTENCES_34.length) + 1}` : `read ${((n / 2) % READINGS_34.length) + 1}`;
    must(studyId(s, day) === want, `${day}: 오늘의 공부가 달라요: ${studyId(s, day)} (${want})`);
    const [item, v] = doStudy(s, day);
    must(validItem(item, v) && nextStudy34(s, day) === null, `${day}: ${item} 기록이 달라요`);
    s.today = [day, p.fresh.length, 1];
    for (const [id, v] of Object.entries(s.words)) must(validItem(`kor/word34/${id}`, v), `저장할 수 없는 기록: ${id} ${v}`);
    must(validItem("kor/today34", s.today), `저장할 수 없는 기록: today34 ${s.today}`);
    must(planDay34(s, day).done && !planDay34(s, day + 1).done, "마친 날이 다음 날에도 남아 있어요");
    must(redoWords34(s, day).length > 0, `${day}: 다시 할 낱말이 없어요`);
  }
  return { s, log };
}
const ids = (ws) => ws.map((w) => w.id).join(" ");
const good = run(() => true, 80);
must(ids(good.log[0].fresh) === "1-1 1-2 1-3 1-4" && good.log[0].review.length === 0, "첫날이 달라요");
must(ids(good.log[1].review) === ids(good.log[0].fresh), "다음 날 복습이 달라요");
must(ids(good.log[1].fresh) === "1-5 1-6 1-7 1-8", "둘째 날 새 낱말이 달라요");
must(WORDS_34.every((w) => good.s.words[w.id]?.[0] === MASTERED), "80일이 지나도 익히지 못한 낱말이 있어요");
for (const p of good.log) for (const w of p.fresh) if (["3", "6", "10"].includes(w.id.split("-")[0])) {
  const n = Number(w.id.split("-")[1]);
  must(p.fresh.some((x) => x.id === `${w.id.split("-")[0]}-${n % 2 ? n + 1 : n - 1}`), `${w.id}의 짝이 같은 날 나오지 않아요`);
}
run(() => false, 40);
// 문장 공부가 생기기 전부터 글을 읽어 온 아이와, 홈에서 골라 한 날
const st = (reads, sents = {}, paras = {}) => ({ words: {}, reads, sents, paras, today: null });
const para = [1, 1, "가.", "나.", "다."];
const five = Object.fromEntries([1, 2, 3, 4, 5].map((id) => [id, [20000 + id, 4]]));
for (const [why, s, day, want] of [
  ["처음 온 아이", st({}), 20000, "read 1"],
  ["어제까지 글 다섯 편을 읽은 아이", st(five), 20006, "sent 1"],
  ["오늘 이미 글을 읽은 아이", st(five), 20005, null],
  ["그다음 날은 글", st(five, { 1: [20006, 7] }), 20007, "read 6"],
  ["하루 쉬어도 차례는 그대로", st(five, { 1: [20006, 7] }), 20030, "read 6"],
  ["홈에서 3차시를 골라 한 날", st(five, { 3: [20006, 2] }), 20006, null],
  ["쓴 지 더 오래됐으면 쓰기", st({ 1: [20008, 4] }, { 1: [20006, 7], 2: [20007, 7], 3: [20005, 7] }, { 20004: para }), 20009, "write"],
  ["쓰기 다음다음은 안 한 문장 공부", st({ 1: [20008, 4] }, { 1: [20005, 7], 2: [20006, 7], 3: [20004, 7] }, { 20007: para }), 20009, "sent 4"],
  ["문장 공부만 해 온 아이는 글 다음에 쓰기", st({ 1: [20007, 4] }, { 1: [20006, 7] }), 20008, "write"],
  ["오늘 홈에서 문단을 쓴 아이", st({ 1: [20007, 4] }, { 1: [20006, 7] }, { 20008: para }), 20008, null],
  ["오늘은 쉰 아이", st({ 1: [20007, 4] }, { 1: [20006, 7] }, { 20008: [1, 0, "", "", ""] }), 20009, "read 2"],
  ["같은 날 둘 다 했으면 다음은 글", st({ 1: [20006, 4] }, { 1: [20006, 7] }), 20007, "read 2"],
]) must(studyId(s, day) === want, `${why}: ${studyId(s, day)} (${want})`);
const lastNew = good.log.findLastIndex((p) => p.fresh.length) + 1;

// 4. 1·2학년과 기록이 섞이지 않는다
for (const [item, v, ok] of [["kor/band", 1, true], ["kor/band", 3, true], ["kor/band", 2, false], ["kor/word34/1-1", [1, 20000, 0], true], ["kor/word34/1-1", [6, 20000, 0], false], ["kor/sent34/12", [20000, 7], true], ["kor/sent34/12", [20000, 8], false], ["kor/today34", [20000, 4, 1], true]]) must(validItem(item, v) === ok, `${item} ${v}`);

if (process.argv.includes("--list")) {
  for (const u of UNITS_34) {
    console.log(`\n## ${u.unit}. ${u.title}`);
    for (const w of u.words) console.log(`${w.id} ${w.word} = ${w.meaning}${w.mate ? ` (${mateOf(w).name} ${w.mate})` : ""}\n   뜻 보기: ${w.otherMeanings.join(" / ")}\n   ${w.guess}\n   ${w.use}  × ${w.others?.join(" / ") ?? "뜻 고르기"}`);
  }
}
console.log(errors.length ? errors.join("\n") : `3·4학년 낱말 ${WORDS_34.length}개 이상 없음. 날마다 하면 ${lastNew}일 동안 새 낱말이 나오고, 하루 복습은 많아야 ${Math.max(...good.log.map((p) => p.review.length))}개. 바른 뜻이 가장 긴 것 ${longest}개`);
process.exit(errors.length ? 1 : 0);
