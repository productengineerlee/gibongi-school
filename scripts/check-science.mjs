/** 초등과학 차시 내용과 저장 규칙을 검사한다: node scripts/check-science.mjs (--list는 내용을 모두 보여 줌) */
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() } });
const { SCIENCE_LESSONS, SCIENCE_UNITS } = await jiti.import("../content/science/index.ts");
const { ERASED, joinPick, THINK_MAX, thinkNotes, tidy, UNSURE } = await jiti.import("../lib/science/think.ts");
const { validItem } = await jiti.import("../lib/learn/items.ts");
const { summarizeLearning } = await jiti.import("../lib/learn/summary.ts");

const errors = [];
const same = (what, a, b) => a !== b && errors.push(`${what}: ${JSON.stringify(a)}`);

// 1. 차시
same("겹치는 차시", new Set(SCIENCE_LESSONS.map((l) => l.id)).size, SCIENCE_LESSONS.length);
for (const u of SCIENCE_UNITS) for (const l of u.lessons) if (!l.id.startsWith(`${u.id}-`)) errors.push(`${l.id}: 단원 ${u.id}에 맞지 않아요`);
for (const l of SCIENCE_LESSONS) {
  const bad = (why) => errors.push(`${l.id} ${l.title}: ${why}`);
  if (!validItem(`sci/lesson/${l.id}`, [20820, 3])) bad("저장할 수 없는 차시 번호");
  for (const a of [l.before, l.after]) {
    if (new Set([...a.picks, UNSURE]).size !== 5) bad("겹치는 보기");
    for (const p of a.picks) {
      if (tidy(p) !== p || [...p].length > 62) bad(`보기 길이나 모양: ${p}`);
      if (/[.?!]$/.test(p)) bad(`보기 끝의 부호: ${p}`);
    }
  }
  for (const q of l.quizzes) {
    if (new Set(q.choices).size !== 3) bad(`겹치는 보기: ${q.q}`);
    if (q.hint.includes(q.choices[0])) bad(`힌트에 답이 있어요: ${q.q}`);
  }
  if (!l.sources.length || !l.sources.every((s) => s.startsWith("https://"))) bad("근거 링크");
  // 3·4학년에서 다루지 않는 까닭 (고시 해설 4과10-01)
  if (/입자|분자|알갱이/.test(JSON.stringify(l))) bad("입자 설명이 들어 있어요");
}

// 2. 저장: 표는 값 하나가 1,000바이트까지다 (pg_column_size)
const think = (v, item = "sci/think/4-10-4/20820") => validItem(item, v);
const emoji = "😀".repeat(THINK_MAX);
same("가장 긴 생각", think([1, emoji, 2, emoji]), true);
if (Buffer.byteLength(JSON.stringify([1, emoji, 2, emoji])) + 100 > 1000) errors.push("가장 긴 생각이 저장 크기를 넘어요");
same("넘치는 생각", think([1, `${emoji}가`, 2, "나"]), false);
same("지움", think(ERASED), true);
same("하나만 있음", think([1, "가", 0, ""]), false);
same("줄바꿈", think([1, "가\n나", 1, "다"]), false);
same("모르는 차시 모양", think([1, "가", 1, "나"], "sci/think/10-4/20820"), false);
same("마이크", validItem("sci/mic", 1) && !validItem("sci/mic", 2), true);
for (const s of ["  물이\n 새어   나왔어 ", "가".repeat(99) + " 나", "가".repeat(300), emoji + emoji]) same(`다듬은 글 ${s.slice(0, 5)}`, think([1, tidy(s), 2, joinPick(tidy(s).slice(0, 20), s)]), true);

// 3. 생각 공책과 '내 점수'
const notes = thinkNotes({ "4-10-4/20820": [1, "가", 2, "나"], "4-10-4/20821": ERASED, "4-10-4/20822": [2, "다", 1, "라"] });
same("생각 공책 차례", notes.map((n) => n.day).join(), "20822,20820");
const at = "2027-01-02T03:00:00Z";
const sum = summarizeLearning([{ item: "sci/lesson/4-10-4", value: [20820, 2], changed_at: at }, { item: "sci/think/4-10-4/20820", value: [1, "가", 2, "나"], changed_at: at }], (d) => d.toISOString().slice(0, 10));
same("내 점수 차시", sum.science.done, 1);
same("내 점수 생각", sum.science.notes[0]?.after.text, "나");
same("날짜별 기록", sum.days.map((d) => `${d.subject} ${d.text}`).join(), "초등과학 컵에 맺힌 물방울");

if (process.argv.includes("--list")) console.log(JSON.stringify(SCIENCE_LESSONS, null, 2));
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`차시 ${SCIENCE_LESSONS.length}개와 저장 규칙에 문제가 없어요.`);
