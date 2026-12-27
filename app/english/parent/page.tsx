import Link from "next/link";
import { EnglishReport } from "@/components/english/EnglishReport";
import { Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { dayNumber, type WordState } from "@/lib/english/plan";
import { weekStart } from "@/lib/english/rewards";
import { loadDays, loadTalks } from "@/lib/english/store";
import { validItem } from "@/lib/learn/items";
import { listCoupons, loadBalance } from "@/lib/ox/store";
import { unseenFlagCounts } from "@/lib/tutor/lesson-store";
import { getParent, listChildren, type ParentGate } from "@/lib/tutor/server";

export const metadata = { title: "어린이 영어 부모님 화면 · 기본기 학교", robots: { index: false } };

const LINK = "w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)]";

type Words = { words: Record<string, WordState>; reads: Record<string, WordState> };

async function loadWords(gate: Extract<ParentGate, { ok: true }>, childId: string): Promise<Words | null> {
  const { data, error } = await gate.supabase.from("learn_progress").select("item, value").eq("parent_email", gate.email).eq("child_id", childId).or("item.like.eng/word/%,item.like.eng/read/%");
  if (error) return null;
  const rows = (data as { item: string; value: unknown }[]).filter((r) => validItem(r.item, r.value));
  const pick = (prefix: string) => Object.fromEntries(rows.filter((r) => r.item.startsWith(prefix)).map((r) => [r.item.slice(prefix.length), r.value as WordState]));
  return { words: pick("eng/word/"), reads: pick("eng/read/") };
}

/** 어린이 영어 부모 화면: 아이마다 출석과 공부 시간, 단어, O,X 퀴즈와 합친 점수 */
export default async function EnglishParentPage() {
  const gate = await getParent();
  const today = dayNumber();
  const { children, tableMissing } = gate.ok ? await listChildren(gate) : { children: [], tableMissing: false };
  const flags = gate.ok ? await unseenFlagCounts(gate) : new Map<string, number>();
  const reports = gate.ok
    ? await Promise.all(
        children.map(async (c) => {
          const [days, learned, points, coupons, talks] = await Promise.all([loadDays(gate, c.id, weekStart(today) - 7), loadWords(gate, c.id), loadBalance(gate, c.id), listCoupons(gate, c.id), loadTalks(gate, c.id, weekStart(today))]);
          return { id: c.id, nickname: c.nickname, days, learned, points, coupons, talks, flags: flags.get(c.id) ?? 0 };
        }),
      )
    : [];

  return (
    <TutorPage>
      <TutorHeader eyebrow="어린이 영어" back={{ href: "/english", label: "영어 홈" }} title="부모님 화면" lede="아이의 출석과 공부 시간, 배운 단어, O,X 퀴즈와 합친 점수를 볼 수 있어요." />
      {!gate.ok ? (
        <Panel>
          {gate.reason === "signed_out" ? (
            <>
              <p className="text-sm text-[var(--ink-soft)]">로그인한 부모님만 볼 수 있어요.</p>
              <Link href="/login?redirect=/english/parent" className={LINK}>
                부모님 로그인
              </Link>
            </>
          ) : (
            <p className="text-sm text-[var(--ink-soft)]">로그인 기능이 아직 연결되지 않았어요.</p>
          )}
        </Panel>
      ) : reports.length === 0 ? (
        <Panel>
          <p className="break-keep text-sm text-[var(--ink-soft)]">{tableMissing ? "아이 기록을 지금은 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요." : "아이 프로필을 만들면 출석과 점수가 쌓여요."}</p>
          {!tableMissing && (
            <Link href="/tutor" className={LINK}>
              아이 프로필 만들기
            </Link>
          )}
        </Panel>
      ) : (
        reports.map(({ id, ...r }) => <EnglishReport key={id} today={today} {...r} />)
      )}
    </TutorPage>
  );
}
