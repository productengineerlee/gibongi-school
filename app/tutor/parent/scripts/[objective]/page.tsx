import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { ApproveForm, CreateScriptForm, RegenerateForm } from "@/components/tutor/ScriptForms";
import { ScriptReview } from "@/components/tutor/ScriptReview";
import { objectiveById, STAGES } from "@/lib/tutor/curriculum";
import { hasApiKey } from "@/lib/tutor/ai";
import { errorCount, isScriptObjective, scriptObjectives, STATUS_LABEL, unitTitle } from "@/lib/tutor/script";
import { isAdmin, listScriptSummaries, listVersions, reviewQueue } from "@/lib/tutor/script-store";
import { getParent, listChildren } from "@/lib/tutor/server";
import Link from "next/link";

/** 이 화면의 대본 만들기(Claude 호출 두 번, 약 80초)가 서버 시간 제한에 걸리지 않게 (Vercel 최대 300초) */
export const maxDuration = 300;

/** 차시 대본 검토: 아이가 듣는 순서대로 읽기·듣기, 고치기, 부분 다시 만들기, 승인 */
export default async function ScriptPage({ params, searchParams }: { params: Promise<{ objective: string }>; searchParams: Promise<{ v?: string }> }) {
  const { objective } = await params;
  const { v } = await searchParams;
  if (!isScriptObjective(objective)) notFound();
  const path = `/tutor/parent/scripts/${objective}`;
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect={path} />;

  const o = objectiveById(objective);
  const admin = await isAdmin(gate);
  const versions = await listVersions(gate, objective);
  const row = versions.find((r) => String(r.version) === v) ?? versions.find((r) => r.status === "draft") ?? versions[0] ?? null;
  const canAi = admin && hasApiKey();

  // 검토할 초안 차례: 이 차시 다음(커리큘럼 순서)의 초안, 끝이면 처음으로
  const order = scriptObjectives().map((x) => x.id);
  const queue = admin ? reviewQueue((await listScriptSummaries(gate)).rows, order) : [];
  const after = queue.filter((id) => order.indexOf(id) > order.indexOf(objective));
  const nextDraft = (after[0] ?? queue[0]) !== objective ? (after[0] ?? queue[0]) : undefined;
  const others = queue.filter((id) => id !== objective).length;
  // 수업 미리보기는 아이 한 명의 화면에서 한다 (기록은 미리보기로 표시, 진도·보고서에 안 씀)
  const children = admin && row ? (await listChildren(gate)).children : [];
  const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="수업 대본"
        back={{ href: "/tutor/parent/scripts", label: "차시 목록" }}
        title={row ? row.script.title : o.calc}
        lede={`${STAGES[o.stage].title} · ${unitTitle(o)} · ${o.id} — 계산: ${o.calc} / 생각: ${o.think}`}
      />

      {admin && (
        <nav className="flex flex-wrap items-center gap-3 text-sm">
          {nextDraft ? (
            <Link href={`/tutor/parent/scripts/${nextDraft}`} className="rounded-lg bg-[var(--prime)] px-3 py-1.5 font-semibold text-[var(--surface)]">
              다음 초안으로 ({nextDraft}) →
            </Link>
          ) : (
            <span className="text-[var(--ink-faint)]">다른 검토할 초안이 없어요.</span>
          )}
          {others > 0 && <span className="text-xs text-[var(--ink-faint)]">이 차시 말고 검토할 초안 {others}개</span>}
        </nav>
      )}

      {!row && (
        <Panel title="대본 만들기">
          {admin ? (
            <CreateScriptForm objectiveId={objective} disabled={!canAi} />
          ) : (
            <p className="text-sm text-[var(--ink-soft)]">아직 대본이 없어요. 대본은 관리자가 만들어요.</p>
          )}
        </Panel>
      )}

      {row && (
        <>
          <Panel>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {versions.map((r) => (
                <Link
                  key={r.id}
                  href={`${path}?v=${r.version}`}
                  className={`rounded-full border px-3 py-1 ${r.id === row.id ? "border-[var(--prime)] font-semibold text-[var(--ink)]" : "border-[var(--border)] text-[var(--ink-soft)]"}`}
                >
                  v{r.version} {STATUS_LABEL[r.status]}
                </Link>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-faint)]">
              v{row.version} · {STATUS_LABEL[row.status]} · {fmt(row.created_at)} · {row.model}
              {row.note && ` · ${row.note}`}
              {row.approved_at && ` · 승인 ${fmt(row.approved_at)}`}
            </p>
            {admin && <ApproveForm scriptId={row.id} status={row.status} errors={errorCount(row.lint)} />}
            {admin && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-[var(--ink-soft)]">v{row.version}로 수업 미리보기:</span>
                {children.length > 0 ? (
                  children.map((c) => (
                    <Link
                      key={c.id}
                      href={`/tutor/${c.id}/lesson?objective=${objective}&v=${row.version}`}
                      target="_blank"
                      className="rounded-full border border-[var(--border)] px-3 py-1 text-[var(--ink)] hover:border-[var(--prime)]"
                    >
                      {c.nickname} 화면 ↗
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-[var(--ink-faint)]">아이를 먼저 등록하면 미리 해 볼 수 있어요.</span>
                )}
                <span className="w-full text-xs text-[var(--ink-faint)]">새 탭에서 열려요. 미리보기 기록은 진도·보고서에 쓰지 않아요.</span>
              </div>
            )}
          </Panel>

          <ScriptReview scriptId={row.id} script={row.script} lint={row.lint} editable={admin} />

          {admin && (
            <Panel title="부분 다시 만들기">
              <RegenerateForm scriptId={row.id} disabled={!canAi} />
            </Panel>
          )}
          {admin && (
            <Panel title="처음부터 새로 만들기">
              <CreateScriptForm objectiveId={objective} disabled={!canAi} again />
            </Panel>
          )}
        </>
      )}
    </TutorPage>
  );
}
