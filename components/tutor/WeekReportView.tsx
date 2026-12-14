import Link from "next/link";
import type { WeekReport } from "@/lib/tutor/reports";
import { isScriptKind } from "@/lib/tutor/lesson";

/** 주간 보고서 (부모 전용, 서버 컴포넌트). "몇 문제 풀었나"보다 "어떻게 생각했나"를 먼저 보여 준다 */

const END_LABEL: Record<string, string> = {
  time: "하루 시간이 다 돼서 마무리",
  tired: "힘들어해서 일찍 마무리",
  done: "할 것을 다 함",
};
const STATUS_LABEL: Record<string, string> = {
  passed: "통과",
  not_passed: "다시 배울 예정",
  stopped: "멈춤",
  in_progress: "이어 할 예정",
};
const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

const dayLabel = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${WEEKDAY[d.getUTCDay()]})`;
};
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "-");
const mmss = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`);

export function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
      <h2 className="font-display text-lg font-bold text-[var(--ink)]">{title}</h2>
      {note && <p className="break-keep text-xs leading-relaxed text-[var(--ink-faint)]">{note}</p>}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-[var(--border)] p-3">
      <span className="text-xs text-[var(--ink-faint)]">{label}</span>
      <span className="font-display text-2xl font-bold text-[var(--ink)]">{value}</span>
      {sub && <span className="text-xs text-[var(--ink-soft)]">{sub}</span>}
    </div>
  );
}

export function WeekNav({ base, report, thisMonday }: { base: string; report: WeekReport; thisMonday: string }) {
  const { week } = report;
  return (
    <nav className="flex items-center justify-between gap-3 text-sm" aria-label="주 바꾸기">
      <Link href={`${base}?w=${week.prev}`} className="font-semibold text-[var(--composite)] hover:underline">
        ← 지난주
      </Link>
      <span className="font-semibold text-[var(--ink)]">
        {dayLabel(week.start)} ~ {dayLabel(week.end)}
      </span>
      {week.next <= thisMonday ? (
        <Link href={`${base}?w=${week.next}`} className="font-semibold text-[var(--composite)] hover:underline">
          다음 주 →
        </Link>
      ) : (
        <span className="text-[var(--ink-faint)]">다음 주 →</span>
      )}
    </nav>
  );
}

export function WeekReportView({ report: r }: { report: WeekReport }) {
  if (r.empty) {
    return (
      <Section title="기록이 없는 주예요">
        <p className="break-keep text-sm text-[var(--ink-soft)]">이 주에는 수업한 기록이 없어요. 지난주를 보거나, 아이가 자룡이 홈에서 오늘의 수업을 시작하면 여기에 쌓여요.</p>
      </Section>
    );
  }
  const t = r.thinking;
  const passed = r.lessons.filter((l) => l.status === "passed" && isScriptKind(l.kind)).length;
  const ch = r.challenge;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="수업한 날" value={`${r.playedDays}일`} sub={`모두 ${r.minutes}분`} />
        <Stat label="수업" value={`${r.lessons.length}번`} sub={`통과 ${passed}번`} />
        <Stat label="새로 끝낸 목표" value={`${r.learned.length}개`} />
        <Stat label="진도" value={pct(r.progress.done, r.progress.total)} sub={`${r.progress.done}/${r.progress.total} 목표`} />
      </div>

      <Section title="생각하는 힘" note="답을 맞혔는지보다, 어떤 생각을 골랐고 어떤 방법을 썼는지예요.">
        <ul className="flex flex-col gap-2 text-sm text-[var(--ink)]">
          <li>
            생각 고르기: {t.choices}번 중 <b>{t.sound}번</b> 이치에 맞는 생각을 골랐어요{t.choices ? ` (${pct(t.sound, t.choices)})` : ""}.
          </li>
          {t.doubtTotal > 0 && (
            <li>
              자룡이 실수 찾기: {t.doubtTotal}번 중 <b>{t.doubtFound}번</b> 자룡이가 틀린 걸 알아챘어요.
            </li>
          )}
          {t.otherWays.length > 0 && <li>또 다른 방법으로 고른 것: {t.otherWays.map((w) => `‘${w}’`).join(", ")}</li>}
          {t.oneByOne !== null && (
            <li>
              계산 문제를 하나씩 눌러 세어서 푼 비율: <b>{pct(Math.round(t.oneByOne * 100), 100)}</b>
              <span className="text-[var(--ink-faint)]"> — 줄어들면 수를 한눈에 보거나 이어 세기 시작한 신호예요.</span>
            </li>
          )}
        </ul>
      </Section>

      {ch.tried > 0 && (
        <Section title="도전 문제 🏔️" note="빠르게 해낸 날의 보너스와 도전 놀이에서 푼 어려운 문제예요. 진도에는 반영하지 않아요.">
          <ul className="flex flex-col gap-1.5 text-sm text-[var(--ink)]">
            <li>
              도전 문제 {ch.tried}개 중 <b>{ch.stamps}개</b>를 해냈어요{ch.solo ? ` (그중 ${ch.solo}개는 힌트 없이 또는 첫 힌트만 듣고)` : ""}. 도전 도장 {ch.stamps}개.
            </li>
            {ch.byObjective.map((c) => (
              <li key={c.objectiveId} className="break-keep text-[var(--ink-soft)]">
                {c.calc} <span className="text-xs text-[var(--ink-faint)]">{c.objectiveId}</span> · {c.stamps}/{c.tried}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(r.misconceptions.length > 0 || r.guesses.length > 0) && (
        <Section title="헷갈린 생각" note="서버가 확인한 것은 함정 답을 골랐을 때예요. 다시 맞히면 '해결'로 바뀌어요.">
          {r.misconceptions.length > 0 && (
            <ul className="flex flex-col gap-1.5 text-sm">
              {r.misconceptions.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold text-white ${m.resolved ? "bg-[#2F9E6E]" : "bg-[#D9534F]"}`}>{m.resolved ? "해결" : "남아 있음"}</span>
                  <span className="text-[var(--ink)]">{m.text}</span>
                  <span className="text-xs text-[var(--ink-faint)]">
                    {m.objectiveId} · {m.count}번
                  </span>
                </li>
              ))}
            </ul>
          )}
          {r.guesses.length > 0 && (
            <div className="flex flex-col gap-1 rounded-lg bg-[var(--surface-soft)] p-3 text-sm">
              <span className="text-xs font-semibold text-[var(--ink-soft)]">자룡이(AI)의 추정 — 확정이 아니에요</span>
              {r.guesses.map((g) => (
                <span key={g.id} className="text-[var(--ink)]">
                  {g.text} <span className="text-xs text-[var(--ink-faint)]">({g.count}번)</span>
                </span>
              ))}
            </div>
          )}
        </Section>
      )}

      <Section title="수업별 기록" note="힌트는 1~4단계예요. 5는 힌트를 다 쓰고 자룡이가 풀이를 보여 준 것이에요.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs text-[var(--ink-faint)]">
              <tr>
                <th className="py-1 pr-2 font-normal">날짜</th>
                <th className="py-1 pr-2 font-normal">목표</th>
                <th className="py-1 pr-2 font-normal">결과</th>
                <th className="py-1 pr-2 font-normal">혼자 푼 계산</th>
                <th className="py-1 pr-2 font-normal">힌트</th>
                <th className="py-1 font-normal">문제 시간</th>
              </tr>
            </thead>
            <tbody>
              {r.lessons.map((l) => (
                <tr key={l.id} className="border-t border-[var(--border)] align-top">
                  <td className="py-2 pr-2 whitespace-nowrap text-[var(--ink-soft)]">{dayLabel(l.day)}</td>
                  <td className="py-2 pr-2 break-keep text-[var(--ink)]">
                    {l.calc}
                    <span className="block text-xs text-[var(--ink-faint)]">
                      {l.objectiveId} · {l.kindLabel}
                    </span>
                  </td>
                  <td className="py-2 pr-2 whitespace-nowrap">
                    {l.kind === "practice" ? `${l.right}/${l.answered} 맞힘` : l.kind === "challenge" ? `도전 ${l.stamps}/${l.challengeTried}` : STATUS_LABEL[l.status]}
                    {l.stars !== null && <span className="ml-1">{"⭐".repeat(l.stars)}</span>}
                    {l.kind !== "challenge" && l.challengeTried > 0 && <span className="ml-1 text-xs text-[var(--ink-soft)]">· 🏔️ {l.stamps}/{l.challengeTried}</span>}
                  </td>
                  <td className="py-2 pr-2 whitespace-nowrap">{l.calcTotal ? `${l.calcSolo}/${l.calcTotal}` : "-"}</td>
                  <td className="py-2 pr-2 whitespace-nowrap">{l.maxHint ? `최고 ${l.maxHint}단계` : "없이"}</td>
                  <td className="py-2 whitespace-nowrap">{l.seconds ? mmss(l.seconds) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {r.shown > 0 && <p className="text-xs text-[var(--ink-soft)]">힌트를 다 쓰고 자룡이가 풀이를 보여 준 문제: {r.shown}개</p>}
      </Section>

      {r.decisions.length > 0 && (
        <Section title="진도 결정과 이유" note="진도는 AI가 아니라 서버 규칙이 정해요.">
          <ul className="flex flex-col gap-2 text-sm">
            {r.decisions.map((d, i) => (
              <li key={i} className="flex flex-col">
                <span className="text-[var(--ink)]">
                  <b>{d.label}</b>
                  {d.calc && (
                    <>
                      {" "}
                      · {d.calc} <span className="text-xs text-[var(--ink-faint)]">{d.objectiveId}</span>
                    </>
                  )}
                </span>
                <span className="break-keep text-xs text-[var(--ink-soft)]">{d.reason}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(r.review.total > 0 || r.verify.total > 0) && (
        <Section title="복습과 빠른 확인">
          <ul className="flex flex-col gap-1 text-sm text-[var(--ink)]">
            {r.review.total > 0 && (
              <li>
                복습 문제 {r.review.total}개 중 {r.review.right}개 맞힘 ({pct(r.review.right, r.review.total)})
              </li>
            )}
            {r.verify.total > 0 && (
              <li>
                빠른 확인 문제 {r.verify.total}개 중 {r.verify.right}개 맞힘 ({pct(r.verify.right, r.verify.total)})
              </li>
            )}
          </ul>
        </Section>
      )}

      <Section title="날마다" note="활동 시간은 오래 멈춘 시간을 빼고 셌어요.">
        <ul className="flex flex-col gap-1 text-sm">
          {r.days.map((d) => (
            <li key={d.day} className="flex flex-wrap gap-2">
              <span className="w-28 text-[var(--ink-soft)]">{dayLabel(d.day)}</span>
              <span className="text-[var(--ink)]">{d.minutes}분</span>
              {d.endReason && <span className="text-xs text-[var(--ink-faint)]">{END_LABEL[d.endReason]}</span>}
            </li>
          ))}
        </ul>
        {r.tiredDays > 0 && <p className="break-keep text-xs text-[var(--ink-soft)]">힘들어해서 일찍 마친 날이 {r.tiredDays}일 있어요. 쉬는 것도 배우는 과정이에요.</p>}
      </Section>

      {r.flags.length > 0 && (
        <section className="flex flex-col gap-2 rounded-2xl border-2 border-[var(--redpen)] bg-[var(--surface)] p-6">
          <h2 className="font-display text-lg font-bold text-[var(--redpen)]">걱정 이야기 ({r.flags.length})</h2>
          <p className="break-keep text-xs text-[var(--ink-soft)]">수업 중에 아이가 쓴 말이에요(개인정보는 가렸어요). 자룡이는 상담하지 않고 &ldquo;엄마 아빠께 꼭 말해 보자&rdquo;라고만 답했어요.</p>
          <ul className="flex flex-col gap-1 text-sm text-[var(--ink)]">
            {r.flags.map((f) => (
              <li key={f.id} className="break-keep">
                <span className="text-xs text-[var(--ink-faint)]">{dayLabel(new Date(Date.parse(f.created_at) + 9 * 3600 * 1000).toISOString().slice(0, 10))}</span> {f.excerpt}
                {f.seen_at ? <span className="ml-1 text-xs text-[var(--ink-faint)]">(확인함)</span> : <b className="ml-1 text-xs text-[var(--redpen)]">새로</b>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.homePlays.length > 0 && (
        <Section title="집에서 이렇게 해 보세요">
          <ul className="flex flex-col gap-2 text-sm text-[var(--ink)]">
            {r.homePlays.map((h) => (
              <li key={h.objectiveId} className="break-keep">
                {h.text}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

/** 보고서 맨 위 요약. AI가 쓴 것인지 숫자로 만든 것인지 밝혀 둔다 */
export function SummaryBox({
  text,
  by,
  pending,
  title = "한 주 요약",
  codeNote = "아래 기록의 숫자로 만든 요약이에요. 주가 끝나면 자룡이가 더 자세한 요약을 써요.",
}: {
  text: string;
  by: "ai" | "code";
  pending?: boolean;
  title?: string;
  /** 숫자로 만든 요약일 때 아래 작은 글 */
  codeNote?: string;
}) {
  return (
    <section className="flex flex-col gap-2 rounded-2xl border-2 border-[var(--prime)] bg-[var(--surface)] p-6">
      <h2 className="font-display text-lg font-bold text-[var(--ink)]">{title}</h2>
      <p className="break-keep text-[15px] leading-relaxed text-[var(--ink)]">{text}</p>
      <p className="text-xs text-[var(--ink-faint)]">
        {pending
          ? "자룡이가 요약을 다듬고 있어요…"
          : by === "ai"
            ? "아래 기록의 숫자만 보고 AI(Claude)가 쓴 요약이에요. 판단과 진도는 서버 규칙으로 정해요."
            : codeNote}
      </p>
    </section>
  );
}
