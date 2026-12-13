import type { MapStage } from "@/lib/tutor/progress-map";
import { StatusChip } from "./StatusChip";

/** 부모용 진도 지도 (서버 컴포넌트). 단원은 접어 두고, 배우는 중이거나 일부 끝낸 단원만 펼친다 */

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
  });

function Bar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <span className="flex items-center gap-2">
      <span className="h-2 w-28 overflow-hidden rounded-full bg-[var(--surface-soft)]" aria-hidden>
        <span className="block h-full rounded-full bg-[#2F9E6E]" style={{ width: `${pct}%` }} />
      </span>
      <span className="font-mono-num text-xs text-[var(--ink-soft)]">
        {done}/{total}
      </span>
    </span>
  );
}

export function ProgressMap({ stages, now }: { stages: MapStage[]; now: string }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="break-keep text-xs leading-relaxed text-[var(--ink-faint)]">
        목표 하나는 계산과 생각 모두 문제로 직접 확인한 &lsquo;할 수 있어요&rsquo;일 때 끝난 것으로 셉니다. 색이 찬 칸은 확인됨, 점선은 추정, &lsquo;?&rsquo;는 아직 모르는 것이에요.
      </p>
      {stages.map((s) => (
        <section key={s.stage} className={`flex flex-col gap-2 ${s.allowed ? "" : "opacity-60"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-[var(--ink)]">
              {s.title}
              {!s.allowed && <span className="ml-2 text-xs font-normal text-[var(--ink-faint)]">(설정한 선행 범위 밖)</span>}
            </h3>
            <Bar done={s.done} total={s.total} />
          </div>
          {s.units.map((u) => {
            const open = u.objectives.some((o) => o.learning) || (u.done > 0 && u.done < u.total);
            return (
              <details key={`${u.stage}-${u.no}`} open={open} className="rounded-lg border border-[var(--border)] px-3 py-2">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--ink-soft)]">
                  <span>
                    {u.title}{" "}
                    <span aria-label={`별 ${u.stars}개`}>
                      {"★".repeat(u.stars)}
                      <span className="text-[var(--border)]">{"★".repeat(3 - u.stars)}</span>
                    </span>
                  </span>
                  <Bar done={u.done} total={u.total} />
                </summary>
                <ul className="mt-2 flex flex-col gap-2">
                  {u.objectives.map((o) => (
                    <li key={o.id} className={`flex flex-col gap-1 rounded-lg p-2 ${o.learning ? "bg-[var(--surface-soft)]" : ""}`}>
                      <span className="break-keep text-sm text-[var(--ink)]">
                        <span className="font-mono-num text-xs text-[var(--ink-faint)]">{o.id}</span> {o.calc}
                        {o.done && <b className="ml-1 text-[#2F9E6E]">✓</b>}
                        {o.learning && <b className="ml-1 text-[var(--composite)]">배우는 중</b>}
                      </span>
                      <span className="break-keep text-xs text-[var(--ink-faint)]">생각: {o.think}</span>
                      <span className="flex flex-wrap gap-1.5">
                        <StatusChip status={o.calcStatus} kind="계산" />
                        <StatusChip status={o.thinkStatus} kind="생각" />
                      </span>
                      {o.misconceptions.length > 0 && <span className="break-keep text-xs text-[var(--redpen)]">남은 헷갈림: {o.misconceptions.join(", ")}</span>}
                      {o.reviewDueAt && <span className="text-xs text-[var(--ink-soft)]">복습 {o.reviewDueAt <= now ? "할 때가 됐어요" : `예정: ${fmt(o.reviewDueAt)}`}</span>}
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </section>
      ))}
    </div>
  );
}
