import { updateChild } from "../actions";
import { ChildForm } from "@/components/tutor/ChildForm";
import { DeleteChildButton } from "@/components/tutor/DeleteChildButton";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import Link from "next/link";
import { RediagnoseButton } from "@/components/tutor/RediagnoseButton";
import { listAssessments } from "@/lib/tutor/diagnosis-store";
import { recentFlags } from "@/lib/tutor/lesson-store";
import { FlagsSeenButton } from "@/components/tutor/FlagsSeenButton";
import { getParent, listChildren } from "@/lib/tutor/server";

/** 부모님 화면: 진단보고서, 수업 대본 검토로 가는 길, 아이별 설정. */
export default async function ParentPage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor/parent" />;

  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <GateNotice reason="table_missing" redirect="/tutor/parent" />;
  const reports = await Promise.all(children.map(async (c) => (await listAssessments(gate, c.id)).filter((a) => a.status === "finished")));
  const flags = await Promise.all(children.map((c) => recentFlags(gate, c.id)));
  const unseen = (i: number) => flags[i].filter((f) => !f.seen_at).length;
  const waiting = children.map((c, i) => ({ c, n: unseen(i) })).filter((x) => x.n > 0);
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="부모님 화면"
        back={{ href: "/tutor", label: "아이 고르기" }}
        title="부모님 화면"
        lede="진단보고서·주간 보고서·진도 지도와 수업 대본을 보고, 아이별 설정을 바꿀 수 있어요. 단원·학기 결과보고서는 다음 단계에서 생겨요."
      />

      {waiting.length > 0 && (
        <div role="status" className="flex flex-col gap-1 rounded-2xl border-2 border-[var(--redpen)] bg-[var(--surface)] p-5">
          <p className="font-semibold text-[var(--redpen)]">확인하지 않은 걱정 이야기가 있어요</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {waiting.map(({ c, n }) => (
              <li key={c.id}>
                <a href={`#child-${c.id}`} className="text-[var(--composite)] hover:underline">
                  {c.nickname} · {n}개 →
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--ink-soft)]">자룡이 수업에 쓰는 차시별 대본을 읽고, 고치고, 승인해요.</p>
          <Link href="/tutor/parent/scripts" className="text-sm font-semibold text-[var(--composite)] hover:underline">
            수업 대본 검토 →
          </Link>
        </div>
      </Panel>

      {children.length === 0 && (
        <Panel>
          <p className="text-sm text-[var(--ink-soft)]">아직 아이 프로필이 없어요. 아이 고르기 화면에서 먼저 만들어 주세요.</p>
        </Panel>
      )}

      {children.map((c, i) => (
        <div key={c.id} id={`child-${c.id}`} className="scroll-mt-20">
          <Panel title={c.nickname}>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-[var(--ink)]">진단보고서</h3>
            {reports[i].length === 0 ? (
              <p className="text-sm text-[var(--ink-faint)]">아직 끝난 진단이 없어요. 아이가 자룡이 홈에서 &lsquo;숫자 놀이 시작&rsquo;을 누르면 시작돼요.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {reports[i].map((a) => (
                  <li key={a.id}>
                    <Link href={`/tutor/parent/report/${a.id}`} className="text-sm text-[var(--composite)] hover:underline">
                      {fmt(a.finished_at ?? a.started_at)} 진단보고서 →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {reports[i].length > 0 && <RediagnoseButton id={c.id} />}
            <Link href={`/tutor/parent/week/${c.id}`} className="text-sm font-semibold text-[var(--composite)] hover:underline">
              이번 주 보고서 →
            </Link>
            <Link href={`/tutor/parent/progress/${c.id}`} className="text-sm font-semibold text-[var(--composite)] hover:underline">
              진도 지도 →
            </Link>
          </div>
          {flags[i].length > 0 && (
            <div className={`flex flex-col gap-2 rounded-xl border-2 p-4 ${unseen(i) ? "border-[var(--redpen)]" : "border-[var(--border)]"}`}>
              <h3 className={`text-sm font-semibold ${unseen(i) ? "text-[var(--redpen)]" : "text-[var(--ink-soft)]"}`}>
                걱정 이야기 {unseen(i) ? `· 새로 ${unseen(i)}개` : "· 모두 확인함"}
              </h3>
              <p className="break-keep text-xs text-[var(--ink-soft)]">
                수업 중에 아이가 자룡이에게 쓴 말이에요. 자룡이는 상담하지 않고 &ldquo;엄마 아빠께 꼭 말해 보자&rdquo;라고만 답했어요. 아이와 이야기해 주세요.
              </p>
              <ul className="flex flex-col gap-1 text-sm text-[var(--ink)]">
                {flags[i].map((f) => (
                  <li key={f.id} className={`break-keep ${f.seen_at ? "text-[var(--ink-faint)]" : ""}`}>
                    <span className="text-xs text-[var(--ink-faint)]">{fmt(f.created_at)}</span> {f.excerpt}
                    {f.seen_at ? <span className="ml-1 text-xs">(확인함)</span> : <b className="ml-1 text-xs text-[var(--redpen)]">새로</b>}
                  </li>
                ))}
              </ul>
              {unseen(i) > 0 && <FlagsSeenButton id={c.id} />}
            </div>
          )}
          <h3 className="border-t border-[var(--border)] pt-4 text-sm font-semibold text-[var(--ink)]">설정</h3>
          <ChildForm action={updateChild} child={c} submitLabel="저장" />
          <div className="border-t border-[var(--border)] pt-4">
            <DeleteChildButton id={c.id} nickname={c.nickname} />
          </div>
          </Panel>
        </div>
      ))}
    </TutorPage>
  );
}
