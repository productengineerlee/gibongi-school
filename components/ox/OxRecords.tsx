import type { OxRecord } from "@/lib/ox/game";

/** O,X 퀴즈 날짜별 점수 목록 (새것부터). 같은 날은 날짜를 한 번만 보여 준다 */
export function OxRecords({ records }: { records: OxRecord[] }) {
  if (!records.length) return <p className="text-sm text-[var(--ink-soft)]">아직 끝낸 도전이 없어요.</p>;
  return (
    <ul>
      {records.map((r, i) => {
        const same = records[i - 1]?.day === r.day;
        return (
          <li key={r.id} className={`grid grid-cols-[1fr_4rem_4rem] items-baseline gap-3 py-2 text-[15px] text-[var(--ink-soft)] ${same || i === 0 ? "" : "border-t border-[var(--border)]"}`}>
            <span className={same ? "sr-only" : "text-[var(--ink)]"}>{r.day}</span>
            <span className="col-start-2 text-right">{r.total}문제</span>
            <b className="font-mono-num text-right text-[var(--prime)]">{r.score}점</b>
          </li>
        );
      })}
    </ul>
  );
}
