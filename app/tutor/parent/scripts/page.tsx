import Link from "next/link";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { STAGES } from "@/lib/tutor/curriculum";
import { hasApiKey } from "@/lib/tutor/ai";
import { scriptObjectives, STATUS_LABEL, unitTitle } from "@/lib/tutor/script";
import { isAdmin, listScriptSummaries } from "@/lib/tutor/script-store";
import { getParent } from "@/lib/tutor/server";

/** 수업 대본 차시 목록 (관리자) */
export default async function ScriptsPage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor/parent/scripts" />;
  const admin = await isAdmin(gate);
  const { rows, tableMissing } = await listScriptSummaries(gate);
  const objectives = scriptObjectives();
  const units = [...new Set(objectives.map((o) => `${o.stage}-${o.unit}`))];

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
            대본 표가 아직 없어요. Supabase SQL Editor에서 <code>supabase/tutor.sql</code>을 다시 실행해 주세요.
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

      {units.map((key) => {
        const list = objectives.filter((o) => `${o.stage}-${o.unit}` === key);
        return (
          <Panel key={key} title={`${STAGES[list[0].stage].title} · ${unitTitle(list[0])}`}>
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
