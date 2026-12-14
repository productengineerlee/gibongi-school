import { OBJECTIVES, STAGES, UNITS, objectiveById } from "@/lib/tutor/curriculum";
import { itemOf, judgeRow, type DiagnosisResult, type ItemRow } from "@/lib/tutor/assessment";
import { josa, type ObjectiveStatus } from "@/lib/tutor/diagnosis";
import { StatusChip } from "./StatusChip";

/** 진단보고서 (부모 전용, 서버 컴포넌트). 결과는 진단이 끝날 때 저장한 것, 문항 기록은 다시 채점해 보여 준다 */

const STOP_LABEL: Record<string, string> = {
  wrong_streak: "연속으로 어려워해서 쉬운 문제로 마무리했어요",
  refused: "아이가 '그만할래'를 두 번 눌러 멈췄어요",
  hesitation: "오래 머뭇거린 문제가 많아 일찍 멈췄어요",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
      <h2 className="font-display text-lg font-bold text-[var(--ink)]">{title}</h2>
      {children}
    </section>
  );
}

const misconceptionText = (id: string) => {
  const ob = objectiveById(id.split(":")[0]);
  return ob.misconceptions.find((m) => m.id === id)?.text ?? id;
};

export function ReportView({ result, rows }: { result: DiagnosisResult; rows: ItemRow[] }) {
  const sp = result.startPoint;
  const statuses = result.statuses as Record<string, ObjectiveStatus>;
  const answered = rows.filter((r) => r.answered_at);
  const judged = answered.map((r) => ({ row: r, j: judgeRow(r), item: itemOf(r) }));
  const misconceptions = Array.from(new Set(Object.values(statuses).flatMap((s) => s.misconceptions)));

  const oneByOne = answered.filter((r) => r.counted_one_by_one).length;
  const skipped = answered.filter((r) => r.given === null && !r.refused).length;
  const refused = answered.filter((r) => r.refused).length;
  const slow = answered.filter((r) => (r.seconds ?? 0) > 30).length;
  const avg = answered.length ? answered.reduce((a, r) => a + (r.seconds ?? 0), 0) / answered.length : 0;
  const thinkRows = judged.filter((x) => x.j.target === "think" && x.row.module_id !== "finish" && x.row.module_id !== "warmup");

  const start = sp.startObjective ? objectiveById(sp.startObjective) : null;

  return (
    <div className="flex flex-col gap-6">
      <Section title="출발점">
        {sp.needsSecondSession ? (
          <p className="break-keep text-[15px] leading-relaxed text-[var(--ink-soft)]">
            {STAGES[sp.boundaryStage].title} 문제까지 모두 잘 풀었어요.{" "}
            {sp.boundaryStage < STAGES[STAGES.length - 1].id
              ? `이제 ${STAGES[STAGES.length - 1].title}까지 잴 수 있어요. 수업은 그다음 단계 처음부터 이어 가고, 더 정확히 알고 싶으면 부모님 화면에서 ‘진단 다시 하기’로 다시 재 보세요.`
              : "지금 있는 가장 높은 단계까지 통과해서, 같은 학년 안에서 생각을 넓히는 도전 문제부터 해요."}
          </p>
        ) : (
          <>
            <p className="break-keep text-[15px] leading-relaxed text-[var(--ink-soft)]">
              아는 것과 아직 모르는 것의 경계는 <b className="text-[var(--ink)]">{STAGES[sp.boundaryStage].title}</b>
              {josa(STAGES[sp.boundaryStage].title, "이에요", "예요").slice(STAGES[sp.boundaryStage].title.length)}.
            </p>
            {start && (
              <div className="rounded-xl bg-[var(--surface-soft)] p-4">
                <div className="text-xs text-[var(--ink-faint)]">첫 수업 목표 · {start.id}</div>
                <div className="mt-1 font-semibold text-[var(--ink)]">{start.calc}</div>
                <div className="mt-1 text-sm text-[var(--ink-soft)]">생각: {start.think}</div>
              </div>
            )}
            {sp.toVerify.length > 0 && (
              <p className="break-keep text-sm text-[var(--ink-soft)]">
                그 앞의 목표 {sp.toVerify.length}개는 진단에서 직접 확인하지 못했거나(미확인), 더 어려운 문제를 맞혀 할 수 있다고 본(추정) 것이에요. 처음 수업들에서 한두 문제씩 짧게 확인하고, 모르면 거기부터 다시 가르쳐요.
              </p>
            )}
          </>
        )}
        {result.stopReason && <p className="text-sm text-[var(--redpen)]">⏸ {STOP_LABEL[result.stopReason] ?? result.stopReason}</p>}
      </Section>

      <Section title="눈여겨볼 생각 실수">
        {misconceptions.length === 0 ? (
          <p className="text-sm text-[var(--ink-faint)]">이번 진단에서는 알려진 실수 패턴이 보이지 않았어요.</p>
        ) : (
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] text-[var(--ink-soft)]">
            {misconceptions.map((m) => (
              <li key={m} className="break-keep">
                {misconceptionText(m)} <span className="text-xs text-[var(--ink-faint)]">({m.split(":")[0]})</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-[var(--ink-faint)]">한 번의 답으로 정한 것이 아니라 &lsquo;후보&rsquo;예요. 수업에서 같은 실수가 다시 나오는지 확인해요.</p>
      </Section>

      <Section title="푸는 모습">
        <ul className="grid gap-2 text-[15px] text-[var(--ink-soft)] sm:grid-cols-2">
          <li>푼 문제: {answered.length}개 · 평균 {avg.toFixed(1)}초</li>
          <li>하나씩 눌러서 센 문제: {oneByOne}개</li>
          <li>&lsquo;모르겠어&rsquo;를 누른 문제: {skipped}개</li>
          <li>&lsquo;그만할래&rsquo;: {refused}번 · 30초 넘게 머뭇거림: {slow}번</li>
        </ul>
        {thinkRows.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-[var(--ink)]">생각 문제 (이야기·방법 고르기·자룡이 실수 찾기)</h3>
            {thinkRows.map(({ row, j, item }) => (
              <p key={row.idx} className="break-keep text-sm text-[var(--ink-soft)]">
                {j.verdict === "wrong" ? "△" : "○"} {objectiveById(item.objectiveId).think} — 아이 답: {row.refused ? "그만" : (row.given ?? "모르겠어")}
              </p>
            ))}
          </div>
        )}
      </Section>

      <Section title="학습목표 지도">
        <p className="text-xs text-[var(--ink-faint)]">색이 찬 칸은 진단 문제로 확인한 것, 점선은 추정, &lsquo;?&rsquo;는 아직 모르는 것이에요.</p>
        {STAGES.map((stage) => (
          <div key={stage.id} className="flex flex-col gap-2">
            <h3 className="mt-2 font-semibold text-[var(--ink)]">{stage.title}</h3>
            {UNITS.filter((u) => u.stage === stage.id).map((u) => (
              <details key={`${u.stage}-${u.no}`} className="rounded-lg border border-[var(--border)] px-3 py-2" open={OBJECTIVES.some(
                  (o) => o.stage === u.stage && o.unit === u.no && (o.id === sp.startObjective || statuses[o.id].calc.evidence === "confirmed" || statuses[o.id].think.evidence === "confirmed"),
                )}>
                <summary className="cursor-pointer text-sm font-semibold text-[var(--ink-soft)]">{u.title}</summary>
                <ul className="mt-2 flex flex-col gap-2">
                  {OBJECTIVES.filter((o) => o.stage === u.stage && o.unit === u.no).map((o) => (
                    <li key={o.id} className={`flex flex-col gap-1 ${o.id === sp.startObjective ? "rounded-lg bg-[var(--surface-soft)] p-2" : ""}`}>
                      <span className="break-keep text-sm text-[var(--ink)]">
                        <span className="font-mono-num text-xs text-[var(--ink-faint)]">{o.id}</span> {o.calc}
                        {o.id === sp.startObjective && <b className="ml-1 text-[var(--composite)]">← 출발</b>}
                      </span>
                      <span className="flex flex-wrap gap-1.5">
                        <StatusChip status={statuses[o.id].calc} kind="계산" />
                        <StatusChip status={statuses[o.id].think} kind="생각" />
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        ))}
      </Section>

      <Section title="문제별 기록">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="text-xs text-[var(--ink-faint)]">
              <tr>
                <th className="py-1 pr-2">#</th>
                <th className="py-1 pr-2">문제</th>
                <th className="py-1 pr-2">정답</th>
                <th className="py-1 pr-2">아이 답</th>
                <th className="py-1 pr-2">시간</th>
                <th className="py-1">판정</th>
              </tr>
            </thead>
            <tbody>
              {judged.map(({ row, j, item }) => (
                <tr key={row.idx} className="border-t border-[var(--border)] align-top text-[var(--ink-soft)]">
                  <td className="py-2 pr-2 font-mono-num text-xs">{row.module_id === "warmup" ? "준비" : row.module_id === "finish" ? "마무리" : row.slot_id}</td>
                  <td className="break-keep py-2 pr-2">{item.text}</td>
                  <td className="py-2 pr-2">{item.answer}</td>
                  <td className="py-2 pr-2">{row.refused ? "그만" : (row.given ?? "모르겠어")}{row.counted_one_by_one ? " (하나씩 셈)" : ""}</td>
                  <td className="py-2 pr-2">{(row.seconds ?? 0).toFixed(0)}초</td>
                  <td className="py-2">{j.verdict === "strong" ? "○ 바로 앎" : j.verdict === "weak" ? "○ 천천히" : "△"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--ink-faint)]">&lsquo;준비&rsquo;와 &lsquo;마무리&rsquo; 문제는 성공 경험을 위한 것이라 결과 계산에 넣지 않아요. 아이에게는 맞았는지 알려 주지 않았어요.</p>
      </Section>
    </div>
  );
}
