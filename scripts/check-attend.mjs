/** 자룡이 출석부 검사: node scripts/check-attend.mjs */
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() }, jsx: { runtime: "automatic" } });
const A = await jiti.import("../lib/attend/rules.ts");
const { validItem } = await jiti.import("../lib/learn/items.ts");
const { dayNumber } = await jiti.import("../lib/day.ts");
const { STAMP_POSES } = await jiti.import("../components/attend/AttendStamp.tsx");

const day = (s) => Date.parse(`${s}T00:00:00Z`) / 86_400_000;

// 날짜는 한국 시간 0시에 바뀐다.
assert.equal(dayNumber(Date.parse("2026-12-27T23:59:59+09:00")), day("2026-12-27"));
assert.equal(dayNumber(Date.parse("2026-12-28T00:00:00+09:00")), day("2026-12-28"));
assert.equal(A.dayStart(day("2026-12-27")).getTime(), Date.parse("2026-12-27T00:00:00+09:00"));

// 달력: 앞 빈칸 수가 1일의 요일과 같고, 날 수가 맞다.
for (let y = 2024; y <= 2030; y++)
  for (let m = 1; m <= 12; m++) {
    const cells = A.monthCells({ year: y, month: m });
    const blanks = cells.filter((c) => c === null).length;
    assert.equal(blanks, new Date(Date.UTC(y, m - 1, 1)).getUTCDay());
    assert.equal(cells.length - blanks, new Date(Date.UTC(y, m, 0)).getUTCDate());
    assert.deepEqual(A.monthOf(cells[blanks]), { year: y, month: m });
    assert.equal(A.dateOf(cells.at(-1)), cells.length - blanks);
  }
assert.equal(A.sundayOf(day("2026-12-27")), day("2026-12-27"));
assert.equal(A.sundayOf(day("2027-01-02")), day("2026-12-27"));
assert.deepEqual(A.shiftMonth({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
assert.deepEqual(A.shiftMonth({ year: 2027, month: 1 }, -13), { year: 2025, month: 12 });

// 도장 그림: 수가 맞고, 12일 안에 겹치지 않는다.
assert.equal(STAMP_POSES.length, A.POSES);
for (let d = 20000; d < 20100; d++) assert.equal(new Set(Array.from({ length: A.POSES }, (_, i) => A.poseOf(d + i))).size, A.POSES);

// 찍은 도장만 센다. 연동 항목 모양.
const t = day("2026-12-27");
assert.equal(A.stampCount({ [t]: 2, [t - 1]: 1, [t - 40]: 2 }, { year: 2026, month: 12 }), 1);
assert.ok(validItem(A.attendItem(t), 1) && validItem(A.attendItem(t), 2));
assert.ok(!validItem(A.attendItem(t), 3) && !validItem(A.attendItem(t), 0) && !validItem("attend/x", 1) && !validItem("attend/204490", 1));

console.log("출석부 검사 통과");
