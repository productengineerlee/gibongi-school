import Link from "next/link";
import { OxGateNotice } from "@/components/ox/OxChrome";
import { Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { gradeLabel } from "@/lib/tutor/children";
import { getParent, listChildren } from "@/lib/tutor/server";
import { loadBalance, loadSettings } from "@/lib/ox/store";

/** O,X 퀴즈: 아이 고르기. 아이 프로필은 AI 튜터와 같이 쓴다. */
export default async function OxPickPage() {
  const gate = await getParent();
  if (!gate.ok) return <OxGateNotice reason={gate.reason} redirect="/ox" />;
  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <OxGateNotice reason="table_missing" redirect="/ox" />;
  if ((await loadSettings(gate)).tableMissing) return <OxGateNotice reason="table_missing" redirect="/ox" />;
  const balances = await Promise.all(children.map((c) => loadBalance(gate, c.id)));

  return (
    <TutorPage>
      <TutorHeader eyebrow="O,X 퀴즈" title={children.length ? "누가 O,X 퀴즈에 도전할까?" : "O,X 퀴즈 도전"} lede="맞다(O), 틀리다(X), 맞을 수도 틀릴 수도(세모)! 답을 고르고 이유를 말하면 점수를 모아 보상을 받아요. 어린이 영어에서 받은 점수도 함께 쌓여요." />
      {children.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {children.map((c, i) => (
            <Link
              key={c.id}
              href={`/ox/${c.id}`}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] hover:border-[var(--prime)]"
            >
              <span className="flex flex-col">
                <span className="font-display text-xl font-bold text-[var(--ink)]">{c.nickname}</span>
                <span className="text-sm text-[var(--ink-faint)]">{gradeLabel(c.grade)}</span>
              </span>
              <span className="rounded-full bg-[var(--prime-tint)] px-3 py-1 text-sm font-semibold text-[var(--prime)]">{balances[i].balance}점</span>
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
          부모님 화면 (아이가 말한 이유·쿠폰·PIN·문제 설정)
        </Link>
      </p>
    </TutorPage>
  );
}
