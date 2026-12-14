import Link from "next/link";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { UnitDraftAll } from "@/components/tutor/UnitDraftAll";
import { STAGES } from "@/lib/tutor/curriculum";
import { hasApiKey } from "@/lib/tutor/ai";
import { scriptObjectives, STATUS_LABEL, unitTitle } from "@/lib/tutor/script";
import { isAdmin, listScriptSummaries, objectiveScriptState, reviewQueue } from "@/lib/tutor/script-store";
import { getParent, listChildren } from "@/lib/tutor/server";
import { todayView } from "@/lib/tutor/lesson-store";

/** 단원 일괄 만들기가 이 화면의 서버 액션으로 묶음마다 최대 3개를 동시에 만든다 (하나에 1~2분) */
export const maxDuration = 300;

/** 수업 대본 차시 목록 (관리자) */
export default async function ScriptsPage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor/parent/scripts" />;
  const admin = await isAdmin(gate);
  const { rows, tableMissing } = await listScriptSummaries(gate);
  const objectives = scriptObjectives();
  const units = [...new Set(objectives.map((o) => `${o.stage}-${o.unit}`))];
  const queue = reviewQueue(rows, objectives.map((o) => o.id));
  const total = countStates(rows, objectives.map((o) => o.id));

  // 아이마다 오늘 배울 차시에 승인된 대본이 있는지: 없으면 그 아이는 수업 대신 복습 놀이를 한다
  const { children } = await listChildren(gate);
  const needs = (
    await Promise.all(
      children.map(async (c) => {
        const v = await todayView(gate, c);
        return v.ok && v.plan.kind === "lesson" ? { nickname: c.nickname, objectiveId: v.plan.objectiveId, hasScript: Boolean(v.script) } : null;
      }),
    )
  ).filter((x) => x !== null);
  const nextFor = (id: string) => needs.filter((n) => n.objectiveId === id).map((n) => n.nickname);

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="수업 대본"
        back={{ href: "/tutor/parent", label: "부모님 화면" }}
        title="수업 대본 검토"
        lede="차시마다 큰 AI 모델이 대본 초안을 만들고, 부모님이 읽고 고친 뒤 승인해요. 승인된 대본만 자룡이 수업에서 써요."
      />

      {tableMissing && (
        <Panel>
          <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
            대본 표가 아직 없어요. Supabase SQL Editor에서 <code>supabase/tutor/03_stage5_scripts_usage.sql</code>을 실행해 주세요.
          </p>
        </Panel>
      )}
      {!tableMissing && !admin && (
        <Panel>
          <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
            대본은 관리자만 만들고 승인할 수 있어요. 관리자라면 SQL Editor에서{" "}
            <code>insert into hanja_admins (email) values (&apos;이메일&apos;) on conflict do nothing;</code> 을 실행해 주세요.
          </p>
        </Panel>
      )}
      {admin && !hasApiKey() && (
        <Panel>
          <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
            이곳에는 API 키가 없어 대본을 새로 만들 수는 없어요. 읽기·고치기·승인은 할 수 있어요. 대본 만들기는 로컬(.env.local에 ANTHROPIC_API_KEY)에서 해 주세요.
          </p>
        </Panel>
      )}

      {!tableMissing && (
        <Panel title="전체 진행">
          <Progress counts={total} />
          {queue.length > 0 ? (
            <p className="text-sm text-[var(--ink-soft)]">
              검토할 초안 {queue.length}개{" "}
              <Link href={`/tutor/parent/scripts/${queue[0]}`} className="font-semibold text-[var(--composite)] hover:underline">
                첫 초안부터 검토하기 ({queue[0]}) →
              </Link>
            </p>
          ) : (
            <p className="text-sm text-[var(--ink-faint)]">검토할 초안이 없어요.</p>
          )}
        </Panel>
      )}

      {needs.some((n) => !n.hasScript) && (
        <Panel title="다음 차시에 대본이 필요해요">
          <ul className="flex flex-col gap-1 text-sm text-[var(--ink-soft)]">
            {needs
              .filter((n) => !n.hasScript)
              .map((n) => (
                <li key={n.nickname + n.objectiveId} className="break-keep">
                  {n.nickname}: <span className="font-mono-num">{n.objectiveId}</span>{" "}
                  <Link href={`/tutor/parent/scripts/${n.objectiveId}`} className="font-semibold text-[var(--composite)] hover:underline">
                    대본 만들기·승인 →
                  </Link>
                </li>
              ))}
          </ul>
          <p className="text-xs text-[var(--ink-faint)]">승인될 때까지 아이는 자룡이 홈에서 수업 대신 복습 놀이를 해요.</p>
        </Panel>
      )}

      {units.map((key) => {
        const list = objectives.filter((o) => `${o.stage}-${o.unit}` === key);
        const title = `${STAGES[list[0].stage].title} · ${unitTitle(list[0])}`;
        // 대본 없음 = 초안도 승인도 없음 (지난 버전만 있는 것도 포함)
        const missing = list.filter((o) => !rows.some((r) => r.objective_id === o.id && (r.status === "draft" || r.status === "approved"))).map((o) => o.id);
        return (
          <Panel key={key} title={title}>
            {!tableMissing && <Progress counts={countStates(rows, list.map((o) => o.id))} />}
            {admin && !tableMissing && <UnitDraftAll unitLabel={title} missing={missing} canGenerate={hasApiKey()} />}
            <ul className="flex flex-col divide-y divide-[var(--border)]">
              {list.map((o) => {
                const versions = rows.filter((r) => r.objective_id === o.id);
                const approved = versions.find((r) => r.status === "approved");
                const latest = versions[0];
                return (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-mono-num text-xs text-[var(--ink-faint)]">{o.id}</span>
                      <span className="break-keep text-[15px] text-[var(--ink)]">{o.calc}</span>
                      {nextFor(o.id).length > 0 && <span className="text-xs font-semibold text-[var(--composite)]">다음 차시: {nextFor(o.id).join(", ")}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[var(--ink-soft)]">
                        {latest ? (
                          <>
                            {approved ? `승인 v${approved.version}` : "승인 전"}
                            {latest !== approved && ` · ${STATUS_LABEL[latest.status]} v${latest.version}`}
                            {latest.errors > 0 && <span className="text-[var(--redpen)]"> · 고칠 곳 {latest.errors}</span>}
                          </>
                        ) : (
                          "대본 없음"
                        )}
                      </span>
                      <Link href={`/tutor/parent/scripts/${o.id}`} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink)] hover:bg-[var(--surface-2,transparent)]">
                        {latest ? "열기" : "만들기"}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        );
      })}
    </TutorPage>
  );
}

type Counts = { none: number; draft: number; approved: number };

function countStates(rows: Parameters<typeof objectiveScriptState>[0], ids: string[]): Counts {
  const c: Counts = { none: 0, draft: 0, approved: 0 };
  for (const id of ids) c[objectiveScriptState(rows, id).state]++;
  return c;
}

/** 승인·초안·대본 없음 막대 (초안 = 승인 대본 없이 초안만 있는 차시) */
function Progress({ counts }: { counts: Counts }) {
  const n = counts.none + counts.draft + counts.approved;
  if (n === 0) return null;
  const pct = (k: number) => `${(k / n) * 100}%`;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-[var(--border)]" aria-hidden>
        <div style={{ width: pct(counts.approved) }} className="bg-[var(--composite)]" />
        <div style={{ width: pct(counts.draft) }} className="bg-[var(--ochre,#b7791f)]" />
      </div>
      <p className="text-xs text-[var(--ink-soft)]">
        승인 <b className="text-[var(--composite)]">{counts.approved}</b> · 초안 <b className="text-[var(--ochre,#b7791f)]">{counts.draft}</b> · 대본 없음 <b>{counts.none}</b> / {n}차시
      </p>
    </div>
  );
}
