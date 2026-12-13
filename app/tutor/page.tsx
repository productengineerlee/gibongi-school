import Link from "next/link";
import { createChild } from "./actions";
import { ChildForm } from "@/components/tutor/ChildForm";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { Jaryong } from "@/components/hanja/Jaryong";
import { gradeLabel, MAX_CHILDREN } from "@/lib/tutor/children";
import { getParent, listChildren } from "@/lib/tutor/server";
import { unseenFlagCounts } from "@/lib/tutor/lesson-store";

/** 아이 고르기·추가 */
export default async function TutorPickPage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor" />;

  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <GateNotice reason="table_missing" redirect="/tutor" />;
  // 아이도 보는 화면이라 내용은 쓰지 않고, 부모님이 확인할 알림 수만 보여 준다
  const notices = [...(await unseenFlagCounts(gate)).values()].reduce((n, x) => n + x, 0);

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="AI 튜터"
        title={children.length ? "누가 자룡이랑 공부할까?" : "자룡이 산수 교실"}
        lede={children.length ? undefined : "아이 프로필을 만들면, 자룡이가 짧은 놀이로 아이가 어디까지 아는지 먼저 살펴보고 하루 15분 수업을 시작해요."}
      />

      {children.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {children.map((c) => (
            <Link
              key={c.id}
              href={`/tutor/${c.id}`}
              className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] hover:border-[var(--prime)]"
            >
              <Jaryong size={56} />
              <span className="flex flex-col">
                <span className="font-display text-xl font-bold text-[var(--ink)]">{c.nickname}</span>
                <span className="text-sm text-[var(--ink-faint)]">{gradeLabel(c.grade)}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      {children.length < MAX_CHILDREN &&
        (children.length === 0 ? (
          <Panel title="아이 프로필 만들기">
            <ChildForm action={createChild} submitLabel="만들고 시작하기" />
          </Panel>
        ) : (
          <details className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
            <summary className="cursor-pointer font-display text-lg font-bold text-[var(--ink)]">아이 추가하기</summary>
            <div className="mt-5">
              <ChildForm action={createChild} submitLabel="만들기" />
            </div>
          </details>
        ))}

      <p className="text-sm text-[var(--ink-faint)]">
        {gate.email}로 로그인되어 있어요 ·{" "}
        <Link href="/tutor/parent" className="text-[var(--composite)] hover:underline">
          부모님 화면 (설정·보고서)
        </Link>
        {notices > 0 && (
          <span className="ml-2 rounded-full bg-[var(--redpen)] px-2 py-0.5 text-xs font-semibold text-white" title="부모님 화면에서 확인할 알림이 있어요">
            확인할 알림 {notices}
          </span>
        )}
      </p>
    </TutorPage>
  );
}
