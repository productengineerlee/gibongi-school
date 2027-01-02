import Link from "next/link";
import { OxRecords } from "@/components/ox/OxRecords";
import { OxGateNotice } from "@/components/ox/OxChrome";
import { Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { gradeLabel } from "@/lib/tutor/children";
import { getParent, listChildren } from "@/lib/tutor/server";
import { loadSettings, recentRecords } from "@/lib/ox/store";

/** O,X 퀴즈: 아이 고르기. 아이 프로필은 AI 튜터와 같이 쓴다. */
export default async function OxPickPage() {
  const gate = await getParent();
  if (!gate.ok) return <OxGateNotice reason={gate.reason} redirect="/ox" />;
  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <OxGateNotice reason="table_missing" redirect="/ox" />;
  if ((await loadSettings(gate)).tableMissing) return <OxGateNotice reason="table_missing" redirect="/ox" />;
  const records = await Promise.all(children.map((c) => recentRecords(gate, c.id, 5)));

  return (
    <TutorPage>
      <TutorHeader eyebrow="O,X 퀴즈" title={children.length ? "누가 O,X 퀴즈에 도전할까?" : "O,X 퀴즈 도전"} lede="맞다(O), 틀리다(X), 맞을 수도 틀릴 수도(세모)! 답을 고르고 이유를 말해요. 끝나면 100점 만점으로 점수를 알려 줘요." />
      {children.length > 0 ? (
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {children.map((c, i) => (
            <Link
              key={c.id}
              href={`/ox/${c.id}`}
              className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] hover:border-[var(--prime)]"
            >
              <span className="flex flex-col">
                <span className="font-display text-xl font-bold text-[var(--ink)]">{c.nickname}</span>
                <span className="text-sm text-[var(--ink-faint)]">{gradeLabel(c.grade)}</span>
              </span>
              <OxRecords records={records[i]} />
            </Link>
          ))}
        </div>
      ) : (
        <Panel>
          <p className="text-sm leading-relaxed text-[var(--ink-soft)]">아이 프로필이 아직 없어요. AI 튜터 화면에서 별명과 학년으로 아이 프로필을 먼저 만들어 주세요.</p>
          <Link href="/tutor" className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
            아이 프로필 만들기
          </Link>
        </Panel>
      )}
      <p className="text-sm text-[var(--ink-faint)]">
        <Link href="/ox/parent" className="text-[var(--composite)] hover:underline">
          부모님 화면 (아이가 말한 이유·점수·문제 설정)
        </Link>
      </p>
    </TutorPage>
  );
}
