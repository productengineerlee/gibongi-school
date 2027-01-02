/** 초등국어 말놀이를 검사한다: node scripts/check-korean-play.mjs */
import { BASE_LESSONS } from "../content/korean/base.ts";
import { dayPlay, JAMO_NAMES, jamoName, MARK_NAMES, PLAY_ITEMS, PLAY_KINDS } from "../content/korean/play.ts";
import { splitSyllable } from "../lib/korean/jamo.ts";

const errors = [];
for (const p of PLAY_ITEMS) {
  const bad = (why) => errors.push(`${p.kind} ${p.before}${p.answer}${p.after}: ${why}`);
  const all = [p.answer, ...p.wrong];
  if (new Set(all).size !== all.length || p.wrong.length !== (p.kind === "name" ? 3 : 2)) bad(`보기: ${all}`);
  if (p.kind !== "chain" && p.hint.includes(p.answer) && p.kind !== "mark") bad("도움말에 답이 있어요");
  if (p.kind === "chain") {
    const end = p.before.replace(" → ", "").at(-1);
    if (p.answer[0] !== end) bad("끝말이 이어지지 않아요");
    if (p.wrong.some((w) => w[0] === end)) bad("다른 보기도 답이 돼요");
  }
  if (p.kind === "mark" && !all.every((m) => MARK_NAMES[m])) bad("모르는 부호");
  if (p.kind === "sound" && !p.why.startsWith(`‘${p.answer}’`)) bad("까닭이 답과 달라요");
  if (p.kind === "name" && !all.every((j) => JAMO_NAMES[j])) bad("모르는 자음");
}
if (new Set(PLAY_ITEMS.map((p) => p.voice)).size !== PLAY_ITEMS.length) errors.push("같은 문제가 있어요");
const counts = PLAY_KINDS.map((k) => `${k.title} ${PLAY_ITEMS.filter((p) => p.kind === k.kind).length}`);
for (let d = 0; d < 20; d++) if (dayPlay(d).some((p) => !p)) errors.push(`하루 문제가 비어요: ${d}`);
for (const l of BASE_LESSONS) for (const i of l.items) for (const j of splitSyllable(i.syllable).filter(Boolean)) if (!jamoName(j)) errors.push(`이름이 없는 자모: ${j}`);
if (jamoName("ㅏ") !== "아" || jamoName("ㅣ") !== "이") errors.push("모음 이름이 달라요");
console.log(errors.length ? errors.join("\n") : `말놀이 ${PLAY_ITEMS.length}개 (${counts.join(", ")}) 이상 없음`);
process.exit(errors.length ? 1 : 0);
