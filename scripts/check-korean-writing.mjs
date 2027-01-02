/** 한 줄 쓰기 글감과 글 규칙을 검사한다: node scripts/check-korean-writing.mjs */
import { createJiti } from "jiti";
import { WRITING_PROMPTS } from "../content/korean/writing.ts";
import { addWord, cleanLine, dropWord, hasEnding, LINE_MAX, lineLength, validLine } from "../lib/korean/line.ts";

const errors = [];
for (const p of WRITING_PROMPTS) {
  const bad = (why) => errors.push(`${p.no} ${p.ask}: ${why}`);
  if (!p.ask.endsWith("?")) bad("물음표로 끝나야 해요");
  if (!validLine(p.example) || !/[.]$/.test(p.example)) bad("보기 글이 규칙에 맞지 않아요");
  if (new Set(p.hints).size !== p.hints.length) bad("넣는 말이 겹쳐요");
  // 첫머리와 넣는 말만 눌러서 보기 글을 만들 수 있어야 한다
  const can = (made) => made === p.example || p.hints.some((h) => p.example.startsWith(addWord(made, h)) && can(addWord(made, h)));
  if (!can(p.starter)) bad("넣는 말만으로 보기 글을 만들 수 없어요");
  if (lineLength(p.starter + p.hints.join(" ")) > LINE_MAX) bad("넣는 말을 다 눌러도 넘치지 않아야 해요");
}
for (const key of ["ask", "example"]) if (new Set(WRITING_PROMPTS.map((p) => p[key])).size !== WRITING_PROMPTS.length) errors.push(`${key}가 겹쳐요`);

const same = (what, a, b) => a !== b && errors.push(`${what}: ${JSON.stringify(a)}`);
same("빈칸 정리", cleanLine("  나는\n 밥을  먹었어요.\u0000 "), "나는 밥을 먹었어요.");
same("반쪽 글자", cleanLine("좋아\ud83d"), "좋아");
same("그림 글자", validLine("좋아요 😀"), true);
same("긴 글", validLine("가".repeat(LINE_MAX + 1)), false);
same("지우기", dropWord("나는 밥을 먹었어요. "), "나는 밥을");
same("지우기 끝", dropWord("나는"), "");
same("마침표 없음", hasEnding("나는 밥을 먹었어요"), false);
same("마침표 있음", hasEnding("먹었어요! "), true);
same("그림으로 끝", hasEnding("좋아 😀"), true);

// 저장할 수 있는 값과 글 모음 차례
const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() } });
const { validItem } = await jiti.import("../lib/learn/items.ts");
const { promptOrder, writings } = await jiti.import("../lib/korean/plan.ts");
const { summarizeLearning } = await jiti.import("../lib/learn/summary.ts");
const ok = (v, item = "kor/write/20820") => validItem(item, v);
same("화면에 씀", ok([1, 1, "나는 밥을 먹었어요."]), true);
same("공책에 씀", ok([1, 2, ""]), true);
same("지움", ok([1, 0, ""]), true);
for (const v of [[1, 1, ""], [1, 2, "글"], [1, 1, " 빈칸"], [1, 1, "가\u0000"], [1, 1, "\ud83d"], [1, 1, "가".repeat(61)], [0, 1, "글"], [1, 1], "글"]) same(`저장하면 안 되는 값 ${JSON.stringify(v)}`, ok(v), false);
same("날짜가 아님", ok([1, 2, ""], "kor/write/1"), false);
const writes = { 20818: [1, 1, "하나."], 20819: [2, 0, ""], 20820: [3, 2, ""] };
same("글 모음", writings({ writes }).map((w) => w.day).join(), "20820,20818");
const order = promptOrder({ writes }).map((p) => p.no);
same("글감 차례", [order[0], ...order.slice(-2)].join(), "2,1,3");
const sum = summarizeLearning(Object.entries(writes).map(([d, value]) => ({ item: `kor/write/${d}`, value, changed_at: "2027-01-05T00:00:00Z" })), (d) => d.toISOString().slice(0, 10));
same("내 점수", JSON.stringify(sum.korean.lines.map((l) => [l.day, l.text])), '[["2027-01-02",""],["2026-12-31","하나."]]');
same("날짜별 기록", JSON.stringify(sum.days.map((d) => [d.day, d.text])), '[["2027-01-02","한 줄 쓰기"],["2026-12-31","한 줄 쓰기"]]');
console.log(errors.length ? errors.join("\n") : `글감 ${WRITING_PROMPTS.length}개 이상 없음`);
process.exit(errors.length ? 1 : 0);
