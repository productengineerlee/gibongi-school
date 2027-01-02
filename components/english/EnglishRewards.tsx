import { dateOf } from "@/lib/attend/rules";
import { attended, SAY_GOAL, type EnglishDay } from "@/lib/english/rewards";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

/** 월요일부터 7일 출석 도장과 날짜. minutes면 공부한 시간도 보여 준다 */
export function WeekStamps({ start, today, days, minutes = false }: { start: number; today: number; days: EnglishDay[]; minutes?: boolean }) {
  return (
    <ol className="grid grid-cols-7 gap-1.5 text-center">
      {WEEKDAYS.map((name, i) => {
        const d = days.find((x) => x.day === start + i);
        const ok = d !== undefined && attended(d);
        return (
          <li key={name} aria-label={`${dateOf(start + i)}일 ${name}요일 ${ok ? "출석" : start + i > today ? "아직" : "출석 안 함"}`} className="flex flex-col items-center gap-1">
            <span className={`text-xs font-semibold ${start + i === today ? "text-[var(--prime)]" : "text-[var(--ink-soft)]"}`}>
              {name} <span className="font-mono-num">{dateOf(start + i)}</span>
            </span>
            <span
              aria-hidden="true"
              className={`flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-lg ${ok ? "bg-[var(--prime)] text-[var(--surface)]" : start + i === today ? "border-2 border-dashed border-[var(--prime)]" : "bg-[var(--surface-soft)]"}`}
            >
              {ok ? "✓" : ""}
            </span>
            {minutes && <span className="text-xs text-[var(--ink-soft)]">{d ? `${Math.floor(d.seconds / 60)}분` : "-"}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** 하루에 한 일 체크 */
export function DoneList({ day }: { day: EnglishDay }) {
  const rows: [name: string, done: boolean, note?: string][] = [
    ["오늘의 학습 마치기", day.learned],
    ["복습 마치기", day.reviewed],
    ["따라 말하기", day.says >= SAY_GOAL, `${Math.min(day.says, SAY_GOAL)} / ${SAY_GOAL}개`],
    ["출석", attended(day)],
  ];
  return (
    <ul className="flex flex-col gap-1.5 text-[15px]">
      {rows.map(([name, done, note]) => (
        <li key={name} className={`flex justify-between gap-3 ${done ? "text-[var(--ink)]" : "text-[var(--ink-soft)]"}`}>
          <span>
            <span role="img" aria-label={done ? "했어요" : "아직"}>{done ? "✅" : "⬜"}</span> {name}
          </span>
          {note && <span className="font-mono-num shrink-0">{note}</span>}
        </li>
      ))}
    </ul>
  );
}
