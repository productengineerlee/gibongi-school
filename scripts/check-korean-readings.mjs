/** 초등국어 짧은 글을 검사한다: node scripts/check-korean-readings.mjs */
import { READINGS } from "../content/korean/readings.ts";

const errors = [];
READINGS.forEach((r, i) => {
  const bad = (why) => errors.push(`${r.id} ${r.title}: ${why}`);
  if (r.id !== i + 1) bad("번호가 차례와 달라요");
  if (r.sentences.length < 4 || r.sentences.length > 7) bad(`문장이 ${r.sentences.length}개예요 (4~7)`);
  for (const s of r.sentences) {
    if (!/^[가-힣 ,]+\.$/.test(s)) bad(`문장 모양: ${s}`);
    if (s.length > 34) bad(`문장이 길어요 (${s.length}자): ${s}`);
  }
  if (new Set(r.sentences).size !== r.sentences.length) bad("같은 문장이 있어요");
  for (const s of r.phrased) {
    const parts = s.split(" / ");
    if (parts.length < 2 || parts.length > 4) bad(`쉬는 곳이 ${parts.length - 1}개예요: ${s}`);
    if (s.replaceAll(" / ", " ").includes("/")) bad(`쉬는 표시 모양: ${s}`);
  }
  for (const q of r.questions) {
    if (!q.ask.endsWith("?")) bad(`물음표: ${q.ask}`);
    if (new Set([q.answer, ...q.wrong]).size !== 3) bad(`보기가 겹쳐요: ${q.ask}`);
    if (!q.at.length || q.at.some((n) => !r.sentences[n])) bad(`근거 문장이 없어요: ${q.ask}`);
    const longest = Math.max(...q.wrong.map((w) => w.length));
    if (q.answer.length > longest + 6) bad(`답만 길어요: ${q.answer}`);
  }
});
console.log(errors.length ? errors.join("\n") : `글 ${READINGS.length}편, 문장 ${READINGS.reduce((n, r) => n + r.sentences.length, 0)}개, 문제 ${READINGS.length * 3}개 이상 없음`);
process.exit(errors.length ? 1 : 0);
