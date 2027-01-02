import Link from "next/link";
import { OxGateNotice } from "@/components/ox/OxChrome";
import { OxHome } from "@/components/ox/OxHome";
import { Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { callName } from "@/lib/tutor/children";
import { getParent, listChildren } from "@/lib/tutor/server";
import { loadSettings, recentRecords } from "@/lib/ox/store";

/**
 * O,X 퀴즈: 문제 수 고르기, 날짜별 점수, 놀이를 한 화면에서 한다. 문제 고르기·채점·점수는 서버(app/ox/actions.ts)가 한다.
 * 아이 프로필은 AI 튜터와 같이 쓴다.
 */
export default async function OxPage() {
  const gate = await getParent();
  if (!gate.ok) return <OxGateNotice reason={gate.reason} redirect="/ox" />;
  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <OxGateNotice reason="table_missing" redirect="/ox" />;
  if ((await loadSettings(gate)).tableMissing) return <OxGateNotice reason="table_missing" redirect="/ox" />;
  if (children.length) {
    const players = await Promise.all(
      children.map(async (c) => ({ id: c.id, nickname: c.nickname, name: callName(c.nickname), records: await recentRecords(gate, c.id, 20) })),
    );
    return <OxHome players={players} />;
  }

  return (
    <TutorPage>
      <TutorHeader eyebrow="O,X 퀴즈" title="O,X 퀴즈 도전" lede="맞다(O), 틀리다(X), 맞을 수도 틀릴 수도(세모)! 답을 고르고 이유를 말해요." />
      <Panel>
        <p className="text-sm leading-relaxed text-[var(--ink-soft)]">아이 프로필이 아직 없어요. AI 튜터 화면에서 별명과 학년으로 아이 프로필을 먼저 만들어 주세요.</p>
        <Link href="/tutor" className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]">
          아이 프로필 만들기
        </Link>
      </Panel>
    </TutorPage>
  );
}
