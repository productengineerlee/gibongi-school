/** 초등국어 3·4학년 글을 검사한다: node scripts/check-korean-readings34.mjs */
import { placeOf, READINGS_34 } from "../content/korean/readings34.ts";

const errors = [];
const KINDS = { "설명하는 글": 8, "의견을 말하는 글": 5, 이야기: 5, 시: 2 };
const ORDER = { "설명하는 글": "사실과 의견", "의견을 말하는 글": "사실과 의견", 이야기: "마음", 시: "마음" };
for (const [kind, n] of Object.entries(KINDS)) if (READINGS_34.filter((r) => r.kind === kind).length !== n) errors.push(`${kind}이 ${n}편이 아니에요`);

let longest = 0;
/** 중심 문장이 문단 첫 문장이 아닌 글. 늘 첫 문장이면 읽지 않고도 맞힐 수 있다 */
let late = 0;
const lengths = [];
READINGS_34.forEach((r, i) => {
  const bad = (why) => errors.push(`${r.id} ${r.title}: ${why}`);
  const poem = r.kind === "시";
  const all = r.paragraphs.flat();
  const text = r.paragraphs.map((p) => p.join(" ")).join("\n");
  if (r.id !== i + 1) bad("번호가 차례와 달라요");
  if (i && READINGS_34[i - 1].kind === r.kind) bad("같은 갈래가 이틀 이어져요");
  if (r.paragraphs.length < 2 || r.paragraphs.length > 3) bad(`문단이 ${r.paragraphs.length}개예요`);
  if (!poem) {
    lengths.push(text.length);
    if (text.length < 280 || text.length > 500) bad(`글이 ${text.length}자예요 (280~500)`);
    for (const s of all) {
      if (!/[.!?][”’]?$/.test(s)) bad(`문장 부호: ${s}`);
      if (s.length > 60) bad(`문장이 길어요 (${s.length}자): ${s}`);
    }
  }
  for (const s of all) if (/ {2}|[^가-힣 .,!?‘’“”]/.test(s)) bad(`쓰지 않는 글자: ${s}`);
  if (new Set(all).size !== all.length) bad("같은 문장이 있어요");
  if (new Set(r.guesses).size !== 3) bad("짐작 보기가 겹쳐요");
  if (r.questions.map((q) => q.kind).join() !== `중심,낱말,${ORDER[r.kind]},간추리기`) bad("문제 차례가 달라요");
  for (const q of r.questions) {
    if (!q.ask.endsWith("?") || !q.why.endsWith("요.")) bad(`물음이나 까닭 모양: ${q.ask}`);
    if (new Set([q.answer, ...q.wrong]).size !== 3) bad(`보기가 겹쳐요: ${q.ask}`);
    for (const at of q.at) if (!placeOf(r, at).text) bad(`없는 곳: ${at}`);
    const most = Math.max(...q.wrong.map((w) => w.length));
    if (q.answer.length > most) longest++;
    if (q.answer.length > most + 12) bad(`답만 길어요: ${q.answer}`);
    // 낱말 문제에서 묻는 말은 짚어 주는 곳에 있어야 한다.
    for (const [, w] of q.ask.matchAll(/‘([^’]+)’/g)) if (!q.at.some((at) => placeOf(r, at).text.replaceAll(" / ", " ").includes(w))) bad(`묻는 말이 근거에 없어요: ${w}`);
    // 문장을 고르는 문제: 보기가 모두 글에 있는 문장이고, 답은 짚어 주는 곳에 있다.
    if (q.kind === "사실과 의견" || (q.kind === "중심" && q.ask.includes("중심 문장"))) {
      for (const s of [q.answer, ...q.wrong]) if (!all.includes(s)) bad(`글에 없는 문장: ${s}`);
      if (!q.at.some((at) => placeOf(r, at).text.includes(q.answer))) bad(`답이 근거에 없어요: ${q.answer}`);
      if (q.kind === "중심") {
        const n = ["첫째", "둘째", "셋째"].findIndex((w) => q.ask.startsWith(w));
        if (r.paragraphs[n]?.[0] !== q.answer) late++;
        if (!r.paragraphs[n]?.includes(q.answer) || q.wrong.some((w) => !r.paragraphs[n].includes(w))) bad(`다른 문단의 문장이 보기에 있어요: ${q.ask}`);
      }
    }
  }
});
if (late < 4) errors.push(`중심 문장이 문단 첫 문장이 아닌 글이 ${late}편뿐이에요`);
const total = READINGS_34.length * 4;
if (longest > total / 2) errors.push(`답이 가장 긴 문제가 ${longest}개예요. 길이로 답을 알 수 있어요`);
console.log(errors.length ? errors.join("\n") : `3·4학년 글 ${READINGS_34.length}편 (${Math.min(...lengths)}~${Math.max(...lengths)}자, 시 빼고), 문제 ${total}개 이상 없음. 답이 가장 긴 문제 ${longest}개`);
process.exit(errors.length ? 1 : 0);
