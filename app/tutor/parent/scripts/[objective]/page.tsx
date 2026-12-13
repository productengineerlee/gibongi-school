import { notFound } from "next/navigation";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { ApproveForm, CreateScriptForm, RegenerateForm } from "@/components/tutor/ScriptForms";
import { ScriptReview } from "@/components/tutor/ScriptReview";
import { objectiveById, STAGES } from "@/lib/tutor/curriculum";
import { hasApiKey } from "@/lib/tutor/ai";
import { errorCount, isScriptObjective, STATUS_LABEL, unitTitle } from "@/lib/tutor/script";
import { isAdmin, listVersions } from "@/lib/tutor/script-store";
import { getParent } from "@/lib/tutor/server";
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
  const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="수업 대본"
        back={{ href: "/tutor/parent/scripts", label: "차시 목록" }}
        title={row ? row.script.title : o.calc}
        lede={`${STAGES[o.stage].title} · ${unitTitle(o)} · ${o.id} — 계산: ${o.calc} / 생각: ${o.think}`}
      />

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
