import { updateChild } from "../actions";
import { ChildForm } from "@/components/tutor/ChildForm";
import { DeleteChildButton } from "@/components/tutor/DeleteChildButton";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import Link from "next/link";
import { RediagnoseButton } from "@/components/tutor/RediagnoseButton";
import { listAssessments } from "@/lib/tutor/diagnosis-store";
import { getParent, listChildren } from "@/lib/tutor/server";

/** 부모님 화면: 진단보고서, 수업 대본 검토로 가는 길, 아이별 설정. */
export default async function ParentPage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor/parent" />;

  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <GateNotice reason="table_missing" redirect="/tutor/parent" />;
  const reports = await Promise.all(children.map(async (c) => (await listAssessments(gate, c.id)).filter((a) => a.status === "finished")));
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="부모님 화면"
        back={{ href: "/tutor", label: "아이 고르기" }}
        title="부모님 화면"
        lede="진단보고서와 수업 대본을 보고, 아이별 설정을 바꿀 수 있어요. 주간·결과 보고서는 다음 단계에서 이곳에 생겨요."
      />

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
        <Panel key={c.id} title={c.nickname}>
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
          </div>
          <h3 className="border-t border-[var(--border)] pt-4 text-sm font-semibold text-[var(--ink)]">설정</h3>
          <ChildForm action={updateChild} child={c} submitLabel="저장" />
          <div className="border-t border-[var(--border)] pt-4">
            <DeleteChildButton id={c.id} nickname={c.nickname} />
          </div>
        </Panel>
      ))}
    </TutorPage>
  );
}
