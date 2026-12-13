import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { CHILD_DAILY_CALLS, dailyBudgetUsd } from "@/lib/tutor/chat-ai";
import { kstDay } from "@/lib/tutor/lesson-store";
import { isAdmin } from "@/lib/tutor/script-store";
import { getParent } from "@/lib/tutor/server";
import { buildUsageReport, type PurposeLine, type UsageIn } from "@/lib/tutor/usage-report";

/** AI 사용량 (관리자 전용). tutor_usage는 RLS로 관리자만 읽는다 */

const usd = (n: number) => `$${n < 0.01 && n > 0 ? n.toFixed(4) : n.toFixed(2)}`;
const krw = (n: number) => `약 ${Math.round(n * 1400).toLocaleString("ko-KR")}원`;

function PurposeTable({ lines }: { lines: PurposeLine[] }) {
  if (lines.length === 0) return <p className="text-sm text-[var(--ink-faint)]">기록이 없어요.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="text-xs text-[var(--ink-faint)]">
          <tr>
            <th className="py-1 pr-2 font-normal">용도</th>
            <th className="py-1 pr-2 font-normal">호출</th>
            <th className="py-1 pr-2 font-normal">실패</th>
            <th className="py-1 pr-2 font-normal">입력 / 출력 토큰</th>
            <th className="py-1 font-normal">비용</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((p) => (
            <tr key={p.purpose} className="border-t border-[var(--border)]">
              <td className="py-1.5 pr-2 text-[var(--ink)]">{p.label}</td>
              <td className="py-1.5 pr-2">{p.calls}</td>
              <td className={`py-1.5 pr-2 ${p.failed ? "text-[var(--redpen)]" : ""}`}>{p.failed}</td>
              <td className="py-1.5 pr-2 font-mono-num text-xs">
                {p.inputTokens.toLocaleString()} / {p.outputTokens.toLocaleString()}
                {p.cacheRead > 0 && <span className="text-[var(--ink-faint)]"> (캐시 {p.cacheRead.toLocaleString()})</span>}
              </td>
              <td className="py-1.5 font-mono-num">{usd(p.costUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-[var(--border)] p-3">
      <span className="text-xs text-[var(--ink-faint)]">{label}</span>
      <span className="font-display text-2xl font-bold text-[var(--ink)]">{value}</span>
      {sub && <span className="text-xs text-[var(--ink-soft)]">{sub}</span>}
    </div>
  );
}

export default async function UsagePage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor/parent/usage" />;
  if (!(await isAdmin(gate))) notFound();

  const today = kstDay();
  const since = new Date(Date.parse(`${today}T00:00:00+09:00`) - 6 * 24 * 3600 * 1000).toISOString();
  const { data } = await gate.supabase
    .from("tutor_usage")
    .select("purpose, model, child_id, input_tokens, output_tokens, cache_read_tokens, cost_usd, ok, error, created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(20000);
  const r = buildUsageReport((data ?? []) as UsageIn[], today, dailyBudgetUsd(), CHILD_DAILY_CALLS);
  const used = r.budgetUsd > 0 ? Math.min(1, r.budgetCost / r.budgetUsd) : 1;
  const maxDay = Math.max(0.0001, ...r.days.map((d) => d.costUsd));

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="AI 사용량"
        back={{ href: "/tutor/parent", label: "부모님 화면" }}
        title="AI 사용량 (관리자)"
        lede="서비스 전체의 Claude 호출 수와 추정 비용이에요(서울 날짜). 비용은 호출마다 토큰으로 계산해 기록한 값이라 청구서와 조금 다를 수 있어요."
      />

      <Panel title="오늘">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile label="비용" value={usd(r.todayCost)} sub={krw(r.todayCost)} />
          <Tile label="하루 예산" value={usd(r.budgetUsd)} sub={`${usd(r.budgetCost)} · ${Math.round(used * 100)}% 사용`} />
          <Tile label="호출" value={`${r.todayCalls}번`} />
          <Tile label="수업 AI를 쓴 아이" value={`${r.childrenToday}명`} sub={`최다 ${r.maxChildCalls}/${r.childLimit}번`} />
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]" role="meter" aria-valuenow={Math.round(used * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="오늘 예산 사용">
          <div className={`h-full rounded-full ${used >= 0.8 ? "bg-[#D9534F]" : "bg-[#2F9E6E]"}`} style={{ width: `${used * 100}%` }} />
        </div>
        <p className="break-keep text-xs text-[var(--ink-faint)]">
          예산은 환경 변수 TUTOR_DAILY_BUDGET_USD로 바꿔요. 넘으면 수업 중 AI는 대본 문장으로, 보고서 요약은 숫자 요약으로 대신해요. 대본 만들기는 관리자가 누를 때만 쓰고 하루 예산에는 세지 않아요(위 비용 합계에는 들어가요).
        </p>
        <PurposeTable lines={r.byPurposeToday} />
      </Panel>

      <Panel title="최근 7일">
        <ul className="flex flex-col gap-1.5">
          {r.days.map((d) => (
            <li key={d.day} className="grid grid-cols-[4rem_1fr_5rem_6rem] items-center gap-2 text-sm">
              <span className="text-[var(--ink-soft)]">{d.day.slice(5)}</span>
              <span className="h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]" aria-hidden>
                <span className="block h-full rounded-full bg-[var(--composite)]" style={{ width: `${(d.costUsd / maxDay) * 100}%` }} />
              </span>
              <span className="text-right font-mono-num">{usd(d.costUsd)}</span>
              <span className={`text-right text-xs ${d.failed ? "text-[var(--redpen)]" : "text-[var(--ink-faint)]"}`}>
                {d.calls}번{d.failed ? ` (실패 ${d.failed})` : ""}
              </span>
            </li>
          ))}
        </ul>
        <PurposeTable lines={r.byPurposeWeek} />
      </Panel>

      {r.errors.length > 0 && (
        <Panel title="최근 실패">
          <p className="break-keep text-xs text-[var(--ink-faint)]">
            실패하면 아이에게는 대본 문장이 나가요. guard는 안전 검사에 걸린 것(정답 누설·금지 말 등), refusal은 모델이 거절한 것이에요.
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {r.errors.map((e) => (
              <li key={e.error} className="break-all">
                <span className="font-mono-num text-xs text-[var(--ink-faint)]">{e.count}번</span> {e.error}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </TutorPage>
  );
}
