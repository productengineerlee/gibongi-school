"use client";

import { useMemo, useState } from "react";
import { publicQuizItem } from "@/lib/tutor/items";
import { UNITS } from "@/lib/tutor/curriculum";
import { applyUnitTest, isTestableUnit, unitKeyOf, unitAttempt, unitItem, unitObjectives, unitTestEndLine, unitTestResult, unitTestSpecs, unitTitle, type UnitItemRow, type UnitKey, type UnitTestResult } from "@/lib/tutor/unit-test";
import { emptyMastery, fullMap } from "@/lib/tutor/progression";
import type { UnitTestStep } from "@/app/tutor/unit-test-actions";
import { UnitTestPlay, type UnitTestApi } from "./UnitTestPlay";

/**
 * 개발용: 서버·DB 없이 브라우저 안에서 같은 규칙(unit-test.ts)으로 단원 평가를 돌려 본다.
 * 실제 화면은 정답을 모르지만, 여기서는 확인을 위해 판정·정답·진도 반영 결과를 옆에 보여 준다.
 */
export function DevUnitTest() {
  const [unit, setUnit] = useState<UnitKey>("0-1");
  const [runKey, setRunKey] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [result, setResult] = useState<{ r: UnitTestResult; changes: string[] } | null>(null);
  const seed = 777 + runKey;

  const api: UnitTestApi = useMemo(() => {
    const ids = unitObjectives(unit);
    const rows: UnitItemRow[] = unitTestSpecs({ objectives: ids, retest: false }, seed).map((s) => ({ ...s, given: null, seconds: null, countedOneByOne: false, hintLevel: 0, verdict: null, misconceptionId: null }));
    const title = unitTitle(unit);
    const step = (line: string | null, retry: boolean): UnitTestStep => {
      const cur = rows.find((r) => r.verdict === null);
      if (!cur) {
        const r = unitTestResult(rows);
        // 모든 목표가 '다 됨'인 지도에 반영해 무엇이 바뀌는지 보여 준다
        const done = fullMap(ids.map((id) => ({ ...emptyMastery(id), calc: { level: "can", evidence: "confirmed" }, think: { level: "can", evidence: "confirmed" } })));
        const after = applyUnitTest(done, r, new Date());
        const changes = ids.filter((id) => JSON.stringify(after.get(id)) !== JSON.stringify(done.get(id))).map((id) => `${id}: 계산 ${after.get(id)!.calc.level}, 생각 ${after.get(id)!.think.level}`);
        setResult({ r, changes });
        return { ok: true, testId: "dev", title, line: unitTestEndLine(r, title), next: null, retry: false, done: true, passed: r.passed };
      }
      return { ok: true, testId: "dev", title, line, next: { idx: cur.idx, item: publicQuizItem(unitItem(cur)), answered: rows.filter((r) => r.verdict !== null).length, total: rows.length }, retry, done: false };
    };
    return {
      start: async () => {
        setLog([]);
        setResult(null);
        return step(null, false);
      },
      answer: async (_id, idx, input) => {
        const row = rows[idx];
        const item = unitItem(row);
        const a = unitAttempt(item, idx, row.hintLevel, input);
        Object.assign(row, { given: input.given, seconds: input.seconds, countedOneByOne: input.countedOneByOne, hintLevel: a.hint, verdict: a.done ? a.verdict : null, misconceptionId: a.misconceptionId });
        setLog((l) => [...l, `${idx} ${row.templateId} → ${input.given ?? "모름"} (정답 ${item.answer}) ${a.done ? a.verdict : "다시 보기"}${a.misconceptionId ? " 오개념 " + a.misconceptionId : ""}`]);
        return step(a.line, !a.done);
      },
      stop: async () => ({ ok: true }),
    };
  }, [unit, seed]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3 px-4 text-sm">
        {UNITS.map((u) => unitKeyOf(u.stage, u.no)).filter(isTestableUnit).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => {
              setUnit(u);
              setRunKey((k) => k + 1);
            }}
            className={`rounded-lg border px-3 py-1.5 ${u === unit ? "border-[var(--prime)] font-semibold" : ""}`}
          >
            {u} {unitTitle(u)}
          </button>
        ))}
        <button type="button" onClick={() => setRunKey((k) => k + 1)} className="rounded-lg border px-3 py-1.5">
          새로 돌리기
        </button>
      </div>
      <div className="rounded-2xl border-2 border-dashed border-[var(--border)]">
        <UnitTestPlay key={`${unit}-${runKey}`} name="로하야" voiceMode="text" api={api} homeHref="/tutor/dev?view=unit" />
      </div>
      <div className="flex flex-col gap-2 px-4 text-sm">
        <ol className="list-decimal pl-5 font-mono-num text-xs" data-testid="dev-log">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
        {result && (
          <pre className="overflow-auto rounded-lg bg-[var(--surface-soft)] p-3 text-xs" data-testid="dev-result">
            {JSON.stringify({ passed: result.r.passed, right: `${result.r.right}/${result.r.total}`, missed: result.r.missed, 진도반영: result.changes }, null, 1)}
          </pre>
        )}
      </div>
    </div>
  );
}
