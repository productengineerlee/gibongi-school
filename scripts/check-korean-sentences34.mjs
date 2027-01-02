/**
 * 초등국어 3·4학년 문장 공부를 검사한다: node scripts/check-korean-sentences34.mjs
 *   --list  차시마다 설명, 문제, 답, 까닭을 모두 보여 준다 (답이 둘이 되지 않는지 눈으로 볼 때)
 */
import { cutUnits, SENTENCES_34 } from "../content/korean/sentences34.ts";

const errors = [];
const TERMS = /주어|서술어|목적어|보어|관형|부사|명사|동사|형용사|조사|어미|품사|의존|문장 성분/;
const LETTERS = /[^가-힣ㄱ-ㅎ .,!?‘’“”/|_()○×→∨·+=□…:\n-]/u;
const texts = (i) => (i.kind === "sort" ? [...i.bins, ...i.groups.flat()] : i.kind === "cut" ? [i.text] : [i.frame, ...i.answer, ...i.extra]);

if (SENTENCES_34.length !== 12) errors.push("열두 차시여야 해요");
const counts = { sort: 0, cut: 0, fill: 0 };
/** 빈칸이 하나인 문제 가운데 답이 가장 긴 것, 자르는 자리(낱말) */
let single = 0, longest = 0;
const places = {};
const seen = new Set();
SENTENCES_34.forEach((l, n) => {
  const bad = (why) => errors.push(`${l.no} ${l.title}: ${why}`);
  if (l.no !== n + 1) bad("번호가 차례와 달라요");
  if (l.items.length !== 7) bad(`문제가 ${l.items.length}개예요. 7개가 아니면 lib/learn/items.ts의 점수 범위도 고쳐요`);
  if (l.lead.length < 1 || l.lead.length > 2 || !l.examples.length) bad("설명이나 보기가 없거나 길어요");
  for (const s of l.lead) if (s.length > 110 || !s.endsWith("요.")) bad(`설명 모양: ${s}`);
  if (new Set(l.items.map((i) => i.kind)).size < 2) bad("놀이가 한 가지뿐이에요");
  for (const s of [l.title, ...l.lead, ...l.examples.flatMap((e) => [e.text, e.note]), ...l.items.flatMap((i) => [i.ask, i.hint, i.why, ...texts(i)])]) {
    if (TERMS.test(s)) bad(`5·6학년 문법 낱말: ${s}`);
    if (/ {2}/.test(s) || LETTERS.test(s)) bad(`쓰지 않는 글자: ${s}`);
  }
  for (const i of l.items) {
    counts[i.kind]++;
    if (!/[요?]\.?$/.test(i.ask) || !/[요?]\.?$/.test(i.hint) || !i.why.endsWith("요.")) bad(`물음이나 까닭 모양: ${i.ask}`);
    if (i.hint === i.why) bad(`도움말과 까닭이 같아요: ${i.ask}`);
    const same = JSON.stringify([i.ask, i.cue, texts(i)]);
    if (seen.has(same)) bad(`겹치는 문제: ${i.ask}`);
    seen.add(same);
    if (l.examples.some((e) => texts(i).includes(e.text))) bad(`보기가 그대로 문제로 나와요: ${texts(i)}`);
    if (i.kind === "sort") {
      const tiles = i.groups.flat();
      if (i.bins.length < 2 || i.bins.length > 3 || i.bins.length !== i.groups.length || i.groups.some((g) => !g.length)) bad(`상자 수: ${i.ask}`);
      if (tiles.length < 4 || tiles.length > 6) bad(`타일이 ${tiles.length}개예요: ${i.ask}`);
      if (new Set(tiles).size !== tiles.length) bad(`같은 타일이 있어요: ${i.ask}`);
    } else if (i.kind === "cut") {
      const { units, cuts } = cutUnits(i);
      if (units.join("") !== i.text.replace(/[ |]/g, "")) bad(`조각이 문장과 달라요: ${i.text}`);
      if (!/[.?]$/.test(i.text)) bad(`문장 부호: ${i.text}`);
      if (cuts.some((c) => c < 0 || c >= units.length - 1) || new Set(cuts).size !== cuts.length) bad(`자르는 자리: ${i.text}`);
      if (i.by === "word") {
        if (cuts.length !== 1 || units.length < 3 || units.length > 6) bad(`두 부분으로 나눌 수 없어요: ${i.text}`);
        places[cuts[0]] = (places[cuts[0]] ?? 0) + 1;
      } else if (cuts.length < 2 || cuts.length > 5 || units.length > 14) bad(`띄어 쓸 곳이 너무 적거나 많아요: ${i.text}`);
      // 모든 글자 사이를 띄는 문장은 생각하지 않아도 맞는다
      if (i.by === "letter" && cuts.length === units.length - 1) bad(`모든 곳을 띄는 문장이에요: ${i.text}`);
      if (i.by === "letter" && i.hint.includes(i.text.slice(0, -1))) bad(`도움말에 답이 있어요: ${i.text}`);
    } else {
      const holes = i.frame.split("_").length - 1;
      if (holes !== i.answer.length || holes < 1 || holes > 4) bad(`빈칸 ${holes}개, 답 ${i.answer.length}개: ${i.ask}`);
      if (i.answer.some((a) => i.extra.includes(a))) bad(`답이 쓰지 않는 타일에도 있어요: ${i.ask}`);
      if (i.answer.length + i.extra.length < 3) bad(`타일이 적어요: ${i.ask}`);
      const marks = /^[.,?!]$/;
      if (!i.answer.every((a) => marks.test(a)) && new Set([...i.answer, ...i.extra]).size !== i.answer.length + i.extra.length) bad(`같은 타일이 있어요: ${i.ask}`);
      if (holes === 1) {
        if (i.extra.length !== 2) bad(`보기가 셋이 아니에요: ${i.ask}`);
        const most = Math.max(...i.extra.map((x) => x.length));
        single++;
        if (i.answer[0].length > most) longest++;
        if (i.answer[0].length > most + 4) bad(`답만 길어요: ${i.answer[0]}`);
        if (i.hint.includes(`‘${i.answer[0]}’`)) bad(`도움말에 답이 있어요: ${i.hint}`);
      }
      const full = i.frame.split("_").reduce((a, t, n) => a + i.answer[n - 1] + t);
      if (/[.?!]{2}/.test(full)) bad(`문장 부호가 겹쳐요: ${full}`);
    }
  }
});
if (longest > single / 2) errors.push(`답이 가장 긴 문제가 ${single}개 가운데 ${longest}개예요`);
const words = Object.values(places).reduce((a, b) => a + b, 0);
if (Object.keys(places).length < 3 || Math.max(...Object.values(places)) > words * 0.6) errors.push(`자르는 자리가 한곳에 몰렸어요: ${JSON.stringify(places)}`);

if (process.argv.includes("--list")) {
  for (const l of SENTENCES_34) {
    console.log(`\n## ${l.no}. ${l.emoji} ${l.title}\n\n${l.lead.join("\n")}\n`);
    for (const e of l.examples) console.log(`- 보기: ${e.text.replace("|", " | ")} (${e.note})`);
    console.log("");
    l.items.forEach((i, n) => {
      console.log(`${n + 1}. **${i.ask}**${i.cue ? ` (${i.cue})` : ""}`);
      if (i.kind === "sort") i.bins.forEach((b, k) => console.log(`   - ✅ ${b}: ${i.groups[k].join(" / ")}`));
      else if (i.kind === "cut") console.log(`   - ✅ ${i.by === "word" ? i.text.replace("|", " | ") : i.text.replaceAll(" ", " ∨ ")}`);
      else console.log(`   - 문장: ${i.frame.replaceAll("_", "▢").replaceAll("\n", " ⏎ ")}\n   - ✅ ${i.answer.join("  →  ")}${i.extra.length ? `\n   - 쓰지 않는 타일: ${i.extra.join("  ·  ")}` : ""}`);
      console.log(`   - 처음 틀리면: ${i.hint}\n   - 까닭: ${i.why}`);
    });
  }
}
console.log(errors.length ? errors.join("\n") : `${process.argv.includes("--list") ? "\n" : ""}3·4학년 문장 공부 ${SENTENCES_34.length}차시, 문제 ${SENTENCES_34.length * 7}개 이상 없음 (나누기 ${counts.sort}, 자르기 ${counts.cut}, 옮기기 ${counts.fill}). 빈칸 하나짜리 ${single}개 가운데 답이 가장 긴 것 ${longest}개, 자르는 자리 ${JSON.stringify(places)}`);
process.exit(errors.length ? 1 : 0);
