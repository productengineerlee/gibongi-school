import type { ReactNode } from "react";
import { areaWord, CHANGE_LABEL, type AreaLevel, type Change, type TermComparison, type UnitComparison } from "@/lib/tutor/compare";
import { STAGES } from "@/lib/tutor/curriculum";
import { StatusChip, LEVEL_COLOR } from "./StatusChip";
import { Section, Stat } from "./WeekReportView";

/**
 * 결과보고서 (부모 전용, 서버 컴포넌트): 단원 결과와 학기(사후 진단) 결과.
 * 점수보다 영역별 '할 수 있어요 / 연습 중 / 아직'을 전후 나란히, 그리고 생각하는 방법의 변화를 먼저 보여 준다.
 */

const CHANGE_COLOR: Record<Change, string> = { up: "#2F9E6E", same: "var(--ink-soft)", down: "#D9534F", new: "var(--composite)", unmeasured: "var(--ink-faint)" };
const stageTitle = (s: number | null) => (s === null ? "아직 없음" : (STAGES.find((x) => x.id === s)?.title ?? `${s}단계`));
const fmt = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });

function AreaBadge({ a }: { a: AreaLevel }) {
  if (a.level === null) return <span className="text-xs text-[var(--ink-faint)]">재지 않음</span>;
  const color = LEVEL_COLOR[a.level];
  return (
    <span
      className="whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold"
      style={a.evidence === "inferred" ? { border: `1.5px dashed ${color}`, color } : { background: color, color: "#fff" }}
    >
      {areaWord(a)}
    </span>
  );
}

function ChangeTag({ c }: { c: Change }) {
  return (
    <span className="whitespace-nowrap text-xs font-semibold" style={{ color: CHANGE_COLOR[c] }}>
      {c === "up" ? "▲ " : c === "down" ? "▼ " : ""}
      {CHANGE_LABEL[c]}
    </span>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-faint)]">
            {head.map((h) => (
              <th key={h} className="py-2 pr-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// ───────────────────────── 학기(사후 진단) 결과 ─────────────────────────

export function TermResultView({ cmp, firstDate, postDate }: { cmp: TermComparison; firstDate: string; postDate: string }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="문제를 맞힌 가장 높은 단계" value={stageTitle(cmp.reachAfter)} sub={`처음: ${stageTitle(cmp.reachBefore)}`} />
        <Stat label="올라간 영역" value={`${cmp.counts.up}개`} sub={cmp.counts.down ? `내려간 영역 ${cmp.counts.down}개` : "내려간 영역 없음"} />
        <Stat label="새로 확인한 영역" value={`${cmp.counts.new}개`} sub="처음에는 재지 않았던 단원" />
        <Stat label="남은 과제" value={`${cmp.remaining.length}개`} sub="지금 다시 다질 목표" />
      </div>

      <Section title="영역별 처음과 지금" note={`처음 진단(${firstDate})과 다시 재 본 날(${postDate})의 단원별 수준이에요. 직접 문제로 확인한 것끼리만 '올라감·내려감'을 말해요. 점선은 더 어려운 문제를 맞혀서 할 수 있다고 본 것(추정)이에요.`}>
        <Table head={["단원", "처음", "지금", "변화"]}>
          {cmp.areas.map((a) => (
            <tr key={a.unit} className="border-b border-[var(--border)] align-top">
              <td className="py-2.5 pr-3">
                <div className="font-semibold text-[var(--ink)]">{a.title}</div>
                <div className="text-xs text-[var(--ink-faint)]">{stageTitle(a.stage)}</div>
                {a.objectives.length > 0 && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs text-[var(--composite)]">목표 {a.objectives.length}개 자세히</summary>
                    <ul className="mt-2 flex flex-col gap-2">
                      {a.objectives.map((o) => (
                        <li key={o.id} className="flex flex-col gap-1">
                          <span className="break-keep text-xs text-[var(--ink)]">
                            <span className="font-mono-num text-[var(--ink-faint)]">{o.id}</span> {o.calc}
                          </span>
                          <span className="flex flex-wrap items-center gap-1">
                            <StatusChip status={o.before.calc} kind="계산" /> → <StatusChip status={o.after.calc} kind="계산" /> <ChangeTag c={o.calcChange} />
                          </span>
                          {(o.before.think.evidence !== "unknown" || o.after.think.evidence !== "unknown") && (
                            <span className="flex flex-wrap items-center gap-1">
                              <StatusChip status={o.before.think} kind="생각" /> → <StatusChip status={o.after.think} kind="생각" /> <ChangeTag c={o.thinkChange} />
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </td>
              <td className="py-2.5 pr-3">
                <AreaBadge a={a.before} />
              </td>
              <td className="py-2.5 pr-3">
                <AreaBadge a={a.after} />
              </td>
              <td className="py-2.5 pr-3">
                <ChangeTag c={a.change} />
              </td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="생각하는 방법의 변화" note="맞혔는지보다 어떻게 풀었는지예요. 숫자는 두 번의 숫자 놀이에서 센 것이에요.">
        {cmp.method.lines.length ? (
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-[var(--ink)]">
            {cmp.method.lines.map((l) => (
              <li key={l} className="break-keep">
                {l}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--ink-soft)]">비교할 만한 기록이 아직 적어요.</p>
        )}
      </Section>

      <Section title="남은 과제" note="다시 재 본 숫자 놀이에서 직접 확인했는데 아직 '할 수 있어요'가 아닌 목표예요. 진도는 수업 기록으로 정하고, 이 결과로 바꾸지는 않아요.">
        {cmp.remaining.length ? (
          <ul className="flex flex-col gap-2 text-sm text-[var(--ink)]">
            {cmp.remaining.map((r) => (
              <li key={r.objectiveId} className="break-keep">
                <span className="font-mono-num text-xs text-[var(--ink-faint)]">{r.objectiveId}</span> {r.calc}
                {r.misconceptions.length > 0 && <span className="text-[var(--ink-soft)]"> — 헷갈림: {r.misconceptions.join(", ")}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--ink-soft)]">이번에 확인한 목표는 모두 &lsquo;할 수 있어요&rsquo;였어요.</p>
        )}
      </Section>

      <Section title="정직하게 알려 드려요">
        <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">{cmp.growthNote}</p>
      </Section>
    </div>
  );
}

// ───────────────────────── 단원 결과 ─────────────────────────

const CHECK_WORD = { pass: "맞힘", miss: "놓침" } as const;

export function UnitResultView({ uc }: { uc: UnitComparison }) {
  const missedNow = uc.objectives.filter((o) => o.check && (o.check.calc === "miss" || o.check.think === "miss"));
  const first = uc.tests[0];
  const hinted = uc.objectives.filter((o) => o.check?.neededHint).map((o) => o.id);
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="처음 진단" value={areaWord(uc.before)} sub={uc.before.level === null ? "이 단원은 진단에서 재지 않았어요" : "단원 수준"} />
        <Stat label="첫 단원 평가" value={areaWord(uc.after)} sub={first ? `${fmt(first.finishedAt)} · ${first.result.total}문제` : undefined} />
        <Stat label="지금" value={uc.passedNow ? "모두 통과" : `다시 배우는 중 ${missedNow.length}개`} sub={uc.tests.length > 1 ? `평가 ${uc.tests.length}번 (놓친 목표 다시 보기 포함)` : undefined} />
      </div>

      <Section title="목표별로 보면" note="처음 진단 → 수업 → 단원 평가 순서예요. 단원 평가는 가장 최근에 그 목표를 본 결과예요. 놓친 목표는 '연습 중'으로 돌아가 다음 수업에서 다시 배워요.">
        <Table head={["목표", "처음 진단", "수업", "단원 평가", "지금"]}>
          {uc.objectives.map((o) => (
            <tr key={o.id} className="border-b border-[var(--border)] align-top">
              <td className="py-2.5 pr-3">
                <div className="break-keep text-[var(--ink)]">
                  <span className="font-mono-num text-xs text-[var(--ink-faint)]">{o.id}</span> {o.calc}
                </div>
                <div className="break-keep text-xs text-[var(--ink-faint)]">생각: {o.think}</div>
              </td>
              <td className="py-2.5 pr-3">
                {o.before ? (
                  <span className="flex flex-col gap-1">
                    <StatusChip status={o.before.calc} kind="계산" />
                    <StatusChip status={o.before.think} kind="생각" />
                  </span>
                ) : (
                  <span className="text-xs text-[var(--ink-faint)]">-</span>
                )}
              </td>
              <td className="py-2.5 pr-3 text-xs text-[var(--ink-soft)]">{o.taught ? "수업으로 배움" : "건너뜀·확인 문제"}</td>
              <td className="py-2.5 pr-3 text-xs">
                {o.check ? (
                  <span className="flex flex-col gap-0.5">
                    {o.check.calc && <span style={{ color: o.check.calc === "pass" ? "#2F9E6E" : "#D9534F" }}>계산 {CHECK_WORD[o.check.calc]}</span>}
                    {o.check.think && <span style={{ color: o.check.think === "pass" ? "#2F9E6E" : "#D9534F" }}>생각 {CHECK_WORD[o.check.think]}</span>}
                  </span>
                ) : (
                  <span className="text-[var(--ink-faint)]">-</span>
                )}
              </td>
              <td className="py-2.5 pr-3 text-xs">{o.doneNow ? <span className="text-[#2F9E6E]">다 됨</span> : <span className="text-[#E0A100]">다시 배우는 중</span>}</td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="생각하는 방법" note="단원 평가에서 본 것이에요.">
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-[var(--ink)]">
          <li className="break-keep">
            {uc.oneByOne.length
              ? `하나씩 눌러 세어서 맞힌 목표: ${uc.oneByOne.join(", ")}. 꼼꼼히 센 것이에요. 다음에는 한눈에 보거나 이어 세는 방법도 함께 연습해요.`
              : "계산 문제를 하나씩 세지 않고 풀었어요."}
          </li>
          {hinted.length > 0 && <li className="break-keep">다시 보기 힌트를 듣고 스스로 고쳐 맞힌 목표: {hinted.join(", ")}.</li>}
          {uc.objectives.some((o) => o.openMisconceptions.length) && (
            <li className="break-keep">
              아직 남은 헷갈림:{" "}
              {uc.objectives
                .flatMap((o) => o.openMisconceptions)
                .filter((t, i, xs) => xs.indexOf(t) === i)
                .join(", ")}
            </li>
          )}
        </ul>
      </Section>

      <Section title="평가 기록" note="부모님만 보는 숫자예요. 아이에게는 점수를 보여 주지 않았어요.">
        <ul className="flex flex-col gap-1.5 text-sm text-[var(--ink)]">
          {uc.tests.map((t) => (
            <li key={t.finishedAt} className="break-keep">
              {fmt(t.finishedAt)} · {t.retest ? "놓친 목표 다시 보기" : "단원 평가"} · {t.result.total}문제 중 {t.result.right}개 맞힘
              {t.result.missed.length ? ` · 놓친 목표 ${t.result.missed.join(", ")}` : " · 모두 통과"}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
