/** 한글 기초와 시작 단계 찾기를 검사한다: node scripts/check-korean-base.mjs */
import { BASE_LESSONS } from "../content/korean/base.ts";
import { CHECK_BASE, CHECK_MAX, answerCheck, startCheck } from "../lib/korean/check.ts";
import { joinSyllable, splitSyllable } from "../lib/korean/jamo.ts";

const errors = [];
/** 소리로 가를 수 없는 모음은 한데 묶는다 */
const heard = (c) => {
  const [i, v, f] = splitSyllable(c);
  return [i, { ㅔ: "ㅐ", ㅖ: "ㅒ", ㅚ: "ㅙ", ㅞ: "ㅙ" }[v] ?? v, { ㅅ: "ㄷ", ㅆ: "ㄷ", ㅈ: "ㄷ", ㅊ: "ㄷ", ㅌ: "ㄷ", ㅎ: "ㄷ", ㄲ: "ㄱ", ㅋ: "ㄱ", ㅍ: "ㅂ" }[f] ?? f].join();
};
/** 지금까지 배운 글자. 첫소리 ㅇ은 1차시부터 쓴다 */
const known = new Set();
const parts = (c) => splitSyllable(c).map((p, i) => p && `${i === 2 ? "받침 " : ""}${p}`).filter(Boolean);
BASE_LESSONS.forEach((l, n) => {
  const bad = (why) => errors.push(`${l.no}차시: ${why}`);
  if (l.no !== n + 1) bad("번호가 차례와 달라요");
  if (l.items.length !== 5 || l.reads.length < 3) bad("글자 5개, 읽을 낱말 3개 이상이어야 해요");
  l.items.forEach((i) => parts(i.syllable).forEach((p) => known.add(p)));
  for (const i of l.items) {
    if (joinSyllable(splitSyllable(i.syllable)) !== i.syllable) bad(`${i.syllable} 나누고 합치기`);
    const all = [i.syllable, ...i.others];
    if (all.length !== 4 || new Set(all.map(heard)).size !== 4) bad(`${i.syllable} 보기가 겹치거나 소리가 같아요: ${i.others}`);
    for (const c of all) for (const p of parts(c)) if (!known.has(p)) bad(`${i.syllable} 보기 ${c}에 안 배운 ${p}`);
  }
  if (new Set(l.reads.map((r) => r.emoji)).size !== l.reads.length || l.reads.some((r) => !r.emoji)) bad("그림이 겹치거나 없어요");
  for (const r of l.reads) for (const c of r.word) for (const p of parts(c)) if (!known.has(p)) bad(`${r.word}에 안 배운 ${p}`);
});

// 시작 단계 찾기: 실력이 정해진 아이가 답하면 그 단계가 나오는지
let longest = 0;
const run = (answers) => {
  let s = startCheck();
  let n = 0;
  while (!s.result) {
    s = answerCheck(s, answers(s.at, s.hit + s.miss));
    n++;
  }
  longest = Math.max(longest, n);
  return s.result;
};
CHECK_BASE.forEach((g, i) => {
  const r = run((at) => at.kind === "base" && at.group < i);
  if (r.base !== g.from || r.step !== 1) errors.push(`기초 ${i}에서 막히면 ${JSON.stringify(r)}`);
});
for (let level = 1; level <= 11; level++) {
  for (const slip of [-1, 0, 1]) {
    // slip번째 문제를 한 번 실수해도 결과가 같아야 한다
    const r = run((at, nth) => nth !== slip && (at.kind === "base" || at.step < level));
    if (r.base !== 0 || r.step !== Math.min(level, 10)) errors.push(`${level}단계 아이, 실수 ${slip}: ${JSON.stringify(r)}`);
  }
}
if (longest > CHECK_MAX) errors.push(`문제가 ${longest}개까지 나와요`);
console.log(errors.length ? errors.join("\n") : `한글 기초 ${BASE_LESSONS.length}차시, 시작 단계 찾기(많아야 ${longest}문제) 이상 없음`);
process.exit(errors.length ? 1 : 0);
