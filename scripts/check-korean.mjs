/** 초등국어 낱말 데이터를 검사한다: node scripts/check-korean.mjs */
import { KOREAN_STEPS, KOREAN_WORDS, plainSentence } from "../content/korean/words.ts";

const errors = [];
const bad = (w, why) => errors.push(`${w.id} ${w.word}: ${why}`);
const syllables = /^[가-힣]+$/;

if (KOREAN_STEPS.length !== 10 || KOREAN_WORDS.length !== 100) errors.push(`단계 ${KOREAN_STEPS.length}개, 낱말 ${KOREAN_WORDS.length}개`);
for (const key of ["id", "word", "sentence", "meaning"]) {
  const seen = new Set();
  for (const w of KOREAN_WORDS) {
    if (seen.has(w[key])) bad(w, `${key} 겹침`);
    seen.add(w[key]);
  }
}
for (const w of KOREAN_WORDS) {
  const step = Number(w.id.split("-")[0]);
  const marks = w.sentence.match(/\[[^\]]+\]/g) ?? [];
  if (marks.length !== 1) bad(w, "문장의 [ ]는 하나여야 해요");
  // 움직임·상태를 나타내는 낱말(~다)은 모양이 바뀌므로 첫 글자의 첫소리만 본다
  const inside = marks[0]?.slice(1, -1) ?? "";
  const first = (s) => Math.floor((s.charCodeAt(0) - 0xac00) / 588);
  if (w.word.endsWith("다") ? first(inside) !== first(w.word) : inside !== w.word) bad(w, `[ ] 안이 낱말과 달라요: ${inside}`);
  const plain = plainSentence(w);
  if (!plain.endsWith(".")) bad(w, "문장은 마침표로 끝나야 해요");
  const n = plain.split(" ").length;
  if (n < 3 || n > 5) bad(w, `문장이 ${n}낱말이에요 (3~5)`);
  if (!syllables.test(w.word) || !syllables.test(w.sound)) bad(w, "낱말과 소리는 한글이어야 해요");
  if (w.sound.length !== w.word.length) bad(w, "소리의 글자 수가 달라요");
  if (w.extra[0] === w.extra[1] || w.extra.some((x) => !x || !syllables.test(x) || w.word.includes(x))) bad(w, `섞는 글자가 잘못됐어요: ${w.extra}`);
  if (w.meaning.split(/[ ,]/).includes(w.word)) bad(w, "뜻에 낱말이 그대로 들어 있어요");
  if (step >= 5 && !w.tip) bad(w, "도움말이 없어요");
}
console.log(errors.length ? errors.join("\n") : `낱말 ${KOREAN_WORDS.length}개 이상 없음`);
process.exit(errors.length ? 1 : 0);
