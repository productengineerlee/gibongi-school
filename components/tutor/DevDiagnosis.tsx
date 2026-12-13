"use client";

import { useMemo, useState } from "react";
import { DiagnosisPlay, type DiagnosisApi } from "./DiagnosisPlay";
import { ReportView } from "./ReportView";
import { Scene } from "./Scene";
import { ChoicePad } from "./AnswerPad";
import { clientItem, computeResult, itemOf, itemSeed, judgeRow, planNext, type DiagnosisResult, type ItemRow } from "@/lib/tutor/assessment";
import { makeItem, TEMPLATES } from "@/lib/tutor/diagnosis";

/**
 * 개발용: 서버·DB 없이 브라우저 안에서 같은 진단 엔진으로 진단을 돌려 본다.
 * 실제 화면은 정답을 모르지만, 여기서는 확인을 위해 판정·정답을 옆에 보여 준다.
 */
export function DevDiagnosis() {
  const [log, setLog] = useState<string[]>([]);
  const [result, setResult] = useState<string | null>(null);
  const [report, setReport] = useState<{ result: DiagnosisResult; rows: ItemRow[] } | null>(null);
  const [runKey, setRunKey] = useState(0);
  const seed = useMemo(() => 4242 + runKey, [runKey]);

  const api: DiagnosisApi = useMemo(() => {
    // 개발용 엔진의 기록은 화면 상태가 아니라 이 함수 안에만 둔다 (새로 돌리기마다 새로 만듦)
    const rows: ItemRow[] = [];
    const push = () => {
      const step = planNext(rows);
      if (step.kind === "done") {
        const r = computeResult(rows, step.stopReason);
        setResult(JSON.stringify({ startPoint: r.startPoint, stopReason: r.stopReason, modules: r.modules }, null, 1));
        setReport({ result: r, rows: rows.map((x) => ({ ...x })) });
        return { ok: true as const, next: null, done: true };
      }
      const row: ItemRow = { idx: rows.length, module_id: step.module_id, slot_id: step.slot_id, item_seed: itemSeed(seed, rows.length), given: null, seconds: null, counted_one_by_one: false, refused: false, answered_at: null };
      rows.push(row);
      return { ok: true as const, next: clientItem(rows, row), done: false };
    };
    return {
      start: async () => {
        rows.length = 0;
        setLog([]);
        setResult(null);
        setReport(null);
        return push();
      },
      answer: async (idx, input) => {
        const row = rows[idx];
        Object.assign(row, { given: input.given, seconds: input.seconds, counted_one_by_one: input.countedOneByOne, refused: input.refused, answered_at: "now" });
        const j = judgeRow(row);
        setLog((l) => [...l, `${row.slot_id} → ${input.refused ? "그만" : (input.given ?? "모름")} (정답 ${itemOf(row).answer}) ${j.verdict} ${input.seconds.toFixed(1)}초${input.countedOneByOne ? " 하나씩" : ""}${j.misconceptionId ? " 오개념 " + j.misconceptionId : ""}`]);
        return push();
      },
    };
  }, [seed]);

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl border-2 border-dashed border-[var(--border)]">
        <DiagnosisPlay key={runKey} name="로하야" voiceMode="text" api={api} homeHref="/tutor/dev" />
      </div>
      <div className="flex flex-col gap-2 px-4 text-sm">
        <button type="button" onClick={() => setRunKey((k) => k + 1)} className="w-fit rounded-lg border px-3 py-1.5">
          새로 돌리기
        </button>
        <ol className="list-decimal pl-5 font-mono-num text-xs" data-testid="dev-log">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
        {report && (
          <div className="mt-4 flex flex-col gap-2" data-testid="dev-report">
            <h2 className="font-display text-xl font-bold">진단보고서 미리보기</h2>
            <ReportView result={report.result} rows={report.rows} />
          </div>
        )}
        {result && <pre className="overflow-auto rounded-lg bg-[var(--surface-soft)] p-3 text-xs" data-testid="dev-result">{result}</pre>}
      </div>
    </div>
  );
}

/** 문항 틀 34종 모아 보기 */
export function ItemGallery() {
  const [seed, setSeed] = useState(7);
  return (
    <div className="flex flex-col gap-4 px-4">
      <label className="flex items-center gap-2 text-sm">
        씨앗
        <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value) || 1)} className="w-24 rounded border px-2 py-1" />
      </label>
      {Object.keys(TEMPLATES).map((slot) => {
        const it = makeItem(slot, seed);
        return (
          <section key={slot} className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="self-stretch text-xs text-[var(--ink-faint)]">
              {slot} · {it.objectiveId} · {it.target} · {it.format} · 정답 {it.answer}
            </div>
            <p className="break-keep text-center text-[17px]">{it.say}</p>
            {it.scene && <Scene scene={it.scene} />}
            {it.choices && <ChoicePad choices={it.choices} scene={it.scene} onPick={() => {}} />}
          </section>
        );
      })}
    </div>
  );
}
