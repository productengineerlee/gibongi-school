import { notFound } from "next/navigation";
import { OxGateNotice } from "@/components/ox/OxChrome";
import { OxGame } from "@/components/ox/OxGame";
import { callName } from "@/lib/tutor/children";
import { getChild, getParent } from "@/lib/tutor/server";
import { loadBalance, loadSettings } from "@/lib/ox/store";

/** O,X 퀴즈 놀이. 문제 고르기·채점·점수는 서버(app/ox/actions.ts)가 한다. */
export default async function OxPlayPage({ params }: { params: Promise<{ child: string }> }) {
  const { child: childId } = await params;
  const gate = await getParent();
  if (!gate.ok) return <OxGateNotice reason={gate.reason} redirect={`/ox/${childId}`} />;
  const child = await getChild(gate, childId);
  if (!child) notFound();
  const { settings, tableMissing } = await loadSettings(gate);
  if (tableMissing) return <OxGateNotice reason="table_missing" redirect={`/ox/${childId}`} />;
  const { balance } = await loadBalance(gate, child.id);
  return <OxGame childId={child.id} name={callName(child.nickname)} initialBalance={balance} hasPin={settings.hasPin} />;
}
