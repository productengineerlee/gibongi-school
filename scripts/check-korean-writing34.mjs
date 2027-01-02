/** 초등국어 3·4학년 문단 쓰기 글감과 저장 규칙을 검사한다: node scripts/check-korean-writing34.mjs (--list는 글감을 모두 보여 줌) */
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() } });
const { WRITE_KINDS_34, WRITE_TOPICS_34 } = await jiti.import("../content/korean/writing34.ts");
const { cleanLine, hasEnding, lineLength, PARA_BYTES, PARA_MAX, paraFits, partFits } = await jiti.import("../lib/korean/line.ts");
const { paragraphs34, topicOrder34 } = await jiti.import("../lib/korean/plan34.ts");
const { validItem } = await jiti.import("../lib/learn/items.ts");
const { summarizeLearning } = await jiti.import("../lib/learn/summary.ts");

const errors = [];
const same = (what, a, b) => a !== b && errors.push(`${what}: ${JSON.stringify(a)}`);

// 1. 글감
same("글감 수", WRITE_TOPICS_34.length, 20);
const mains = WRITE_TOPICS_34.flatMap((t) => t.mains);
same("겹치는 중심 문장", new Set(mains).size, 60);
same("겹치는 제목", new Set(WRITE_TOPICS_34.map((t) => t.title)).size, 20);
WRITE_TOPICS_34.forEach((t, i) => {
  const bad = (why) => errors.push(`${t.no} ${t.title}: ${why}`);
  if (t.no !== i + 1) bad("번호가 차례와 달라요");
  if (i && WRITE_TOPICS_34[i - 1].kind === t.kind) bad("같은 갈래가 이어져요");
  if (t.kind === "의견" ? !t.title.endsWith("까요?") : !t.title.endsWith("요")) bad("제목 모양");
  for (const m of t.mains) if (!partFits(m, 0) || cleanLine(m) !== m || !hasEnding(m)) bad(`중심 문장: ${m}`);
  for (const a of t.asks) if (!a.endsWith("?")) bad(`물음: ${a}`);
});
for (const [name, k] of Object.entries(WRITE_KINDS_34)) {
  if (!paraFits(k.example) || !k.example.every(hasEnding)) errors.push(`${name}: 보기 글이 규칙에 맞지 않아요`);
  if (mains.includes(k.example[0])) errors.push(`${name}: 보기 글이 글감과 겹쳐요`);
  if (!k.checks.every((c) => c.endsWith("?")) || new Set(k.checks).size !== 3) errors.push(`${name}: 확인 목록`);
}

// 2. 저장: 표는 값 하나가 1,000바이트까지다 (pg_column_size). 숫자와 머리에 쓰는 크기를 넉넉히 100으로 본다
const ok = (v, item = "kor/para34/20820") => validItem(item, v);
const full = PARA_MAX.map((n) => "가".repeat(n));
same("가장 긴 한글 문단", ok([1, 1, ...full]), true);
if (Buffer.byteLength(full.join("")) > PARA_BYTES || PARA_BYTES + 100 > 1000) errors.push("가장 긴 문단이 저장 크기를 넘어요");
same("공책에 씀", ok([20, 2, "", "", ""]), true);
same("지움", ok([1, 0, "", "", ""]), true);
const emoji = PARA_MAX.map((n) => "😀".repeat(n));
same("글자 수는 맞지만 바이트가 넘는 글", emoji.every((p, i) => lineLength(p) <= PARA_MAX[i]) && ok([1, 1, ...emoji]), false);
for (const v of [[1, 1, "가.", "", "다."], [1, 2, "가.", "나.", "다."], [1, 1, "가".repeat(61), "나.", "다."], [1, 1, "가.", "나".repeat(91), "다."], [1, 1, " 가.", "나.", "다."], [1, 1, "가.\u0000", "나.", "다."], [1, 1, "가.", "나."], [0, 1, "가.", "나.", "다."], [1, 1, "가.", 3, "다."], "글"]) same(`저장하면 안 되는 값 ${JSON.stringify(v).slice(0, 40)}`, ok(v), false);

// 3. 모음, 글감 차례, 내 점수
const paras = { 20818: [1, 1, "하나.", "둘.", "셋."], 20819: [2, 0, "", "", ""], 20820: [3, 2, "", "", ""] };
same("모음", paragraphs34(paras).map((p) => p.day).join(), "20820,20818");
const order = topicOrder34(paras).map((t) => t.no);
same("글감 차례", [order[0], ...order.slice(-2)].join(), "2,1,3");
const rows = [...Object.entries(paras).map(([d, value]) => ({ item: `kor/para34/${d}`, value, changed_at: "2027-01-05T00:00:00Z" })), { item: "kor/write/20818", value: [1, 1, "한 줄."], changed_at: "2027-01-05T00:00:00Z" }];
const sum = summarizeLearning(rows, (d) => d.toISOString().slice(0, 10));
same("내 점수", JSON.stringify(sum.korean.paras.map((l) => [l.day, l.text])), '[["2027-01-02",""],["2026-12-31","하나. 둘. 셋."]]');
same("날짜별 기록", JSON.stringify(sum.days.map((d) => [d.day, d.text]).sort()), '[["2026-12-31","한 줄 쓰기 · 문단 쓰기"],["2027-01-02","문단 쓰기"]]');

if (process.argv.includes("--list")) {
  for (const [name, k] of Object.entries(WRITE_KINDS_34)) {
    console.log(`\n## ${k.name}\n\n${k.how}\n\n- 보기: ${k.example.join(" ")}\n- 첫머리: ${k.starters.map((s) => s.join(", ")).join(" / ")}\n- 스스로 확인: ${k.checks.join(" · ")}\n`);
    for (const t of WRITE_TOPICS_34.filter((x) => x.kind === name)) console.log(`${t.no}. **${t.emoji} ${t.title}**\n   - 중심 문장: ${t.mains.join(" / ")}\n   - 물음: ${t.asks.join(" → ")}`);
  }
  console.log("");
}
console.log(errors.length ? errors.join("\n") : `문단 쓰기 글감 ${WRITE_TOPICS_34.length}개 이상 없음`);
process.exit(errors.length ? 1 : 0);
