import type { OxRecord } from "@/lib/ox/game";

/** O,X 퀴즈 날짜별 점수 기록 (새것부터). 링크 안에도 넣으므로 span으로만 그린다 */
export function OxRecords({ records }: { records: OxRecord[] }) {
  if (!records.length) return <span className="text-sm text-[var(--ink-soft)]">아직 끝낸 도전이 없어요.</span>;
  return (
    <span className="flex flex-col divide-y divide-[var(--border)]">
      {records.map((r) => (
        <span key={r.id} className="flex items-baseline justify-between gap-3 py-2 text-sm text-[var(--ink-soft)]">
          <span>
            {r.day} · {r.total}문제
          </span>
          <b className="font-mono-num shrink-0 text-base text-[var(--prime)]">{r.score}점</b>
        </span>
      ))}
    </span>
  );
}
