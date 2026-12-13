import type { MapStage } from "@/lib/tutor/progress-map";

/** 아이용 단원 별 지도: 허용한 단계의 단원마다 별 0~3개. 끝낸 단원은 밝게, 아직 시작 전 단원은 흐리게 */
export function StarMap({ stages }: { stages: MapStage[] }) {
  const units = stages.filter((s) => s.allowed).flatMap((s) => s.units);
  if (units.length === 0) return null;
  // 지금 단원: 처음으로 다 끝내지 못한 단원
  const current = units.find((u) => u.done < u.total);
  return (
    <section aria-label="별 지도" className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
      <h2 className="font-display text-lg font-bold text-[var(--ink)]">⭐ 별 지도</h2>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {units.map((u) => {
          const here = u === current;
          const started = u.done > 0 || here;
          return (
            <li
              key={`${u.stage}-${u.no}`}
              className={`flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-center ${here ? "border-[var(--prime)]" : "border-[var(--border)]"} ${started ? "" : "opacity-45"}`}
            >
              <span className="text-xl leading-none" aria-label={`별 ${u.stars}개`}>
                {"⭐".repeat(u.stars)}
                <span className="opacity-25 grayscale">{"⭐".repeat(3 - u.stars)}</span>
              </span>
              <span className="break-keep text-xs font-semibold leading-snug text-[var(--ink-soft)]">{u.title}</span>
              {here && <span className="text-[11px] font-bold text-[var(--prime)]">지금 여기!</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
