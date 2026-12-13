import { updateChild } from "../actions";
import { ChildForm } from "@/components/tutor/ChildForm";
import { DeleteChildButton } from "@/components/tutor/DeleteChildButton";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { getParent, listChildren } from "@/lib/tutor/server";

/** 부모님 화면: 지금은 아이별 설정만. 보고서·대본 검토는 다음 단계에서 붙는다. */
export default async function ParentPage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor/parent" />;

  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <GateNotice reason="table_missing" redirect="/tutor/parent" />;

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="부모님 화면"
        back={{ href: "/tutor", label: "아이 고르기" }}
        title="부모님 화면"
        lede="아이별 설정을 바꿀 수 있어요. 진단·주간·결과 보고서와 수업 대본 검토는 다음 단계에서 이곳에 생겨요."
      />

      {children.length === 0 && (
        <Panel>
          <p className="text-sm text-[var(--ink-soft)]">아직 아이 프로필이 없어요. 아이 고르기 화면에서 먼저 만들어 주세요.</p>
        </Panel>
      )}

      {children.map((c) => (
        <Panel key={c.id} title={`${c.nickname} 설정`}>
          <ChildForm action={updateChild} child={c} submitLabel="저장" />
          <div className="border-t border-[var(--border)] pt-4">
            <DeleteChildButton id={c.id} nickname={c.nickname} />
          </div>
        </Panel>
      ))}
    </TutorPage>
  );
}
