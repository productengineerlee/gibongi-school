"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createDraftBatch, type DraftResult } from "@/app/tutor/script-actions";
import { SCRIPT_BATCH_MAX } from "@/lib/tutor/script";

/** 차시 하나 대본의 대략 비용 (10-2 시험 초안 평균) */
const EST_USD = 0.22;
const usd = (n: number) => `$${n.toFixed(2)}`;
const krw = (n: number) => `약 ${Math.round(n * 1400).toLocaleString("ko-KR")}원`;

type Item = DraftResult | { objectiveId: string; status: "pending" | "working" };

/**
 * 단원의 대본 없는 차시(초안도 승인도 없는 것)를 차례로 초안으로 만든다.
 * 한 번에 SCRIPT_BATCH_MAX개씩 서버 액션 하나로 동시에 만들고, 끝나면 다음 묶음으로 간다.
 * 멈추거나 실패해도 다시 누르면 아직 대본이 없는 차시만 이어서 만든다 (missing은 서버가 매번 새로 센다).
 */
export function UnitDraftAll({ unitLabel, missing, canGenerate }: { unitLabel: string; missing: string[]; canGenerate: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [running, setRunning] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const stopRef = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  if (!canGenerate) {
    return (
      <p className="text-xs text-[var(--ink-faint)]">
        단원 초안 모두 만들기는 API 키가 있는 로컬(.env.local에 ANTHROPIC_API_KEY)에서만 할 수 있어요.
      </p>
    );
  }

  const made = items.filter((i) => i.status === "made").length;
  const failed = items.filter((i) => i.status === "failed").length;
  const spent = items.reduce((s, i) => s + (i.status === "made" || i.status === "failed" ? i.costUsd : 0), 0);
  const left = running ? items.filter((i) => i.status === "pending" || i.status === "working").length : missing.length;

  async function run() {
    const queue = [...missing];
    if (queue.length === 0) return;
    const est = queue.length * EST_USD;
    if (
      !window.confirm(
        `${unitLabel}: 대본 없는 차시 ${queue.length}개의 초안을 만들까요?\n` +
          `한 번에 ${SCRIPT_BATCH_MAX}개씩, 하나에 1~2분 걸려요. 예상 비용 ${usd(est)} (${krw(est)}).\n` +
          `중간에 멈춰도 만든 초안은 남고, 다시 누르면 남은 것만 이어서 만들어요.`,
      )
    )
      return;

    stopRef.current = false;
    setStopping(false);
    setNotice(null);
    setRunning(true);
    setItems(queue.map((objectiveId): Item => ({ objectiveId, status: "pending" })));

    for (let i = 0; i < queue.length; i += SCRIPT_BATCH_MAX) {
      if (stopRef.current) {
        setNotice("멈췄어요. 다시 누르면 남은 차시만 이어서 만들어요.");
        break;
      }
      const batch = queue.slice(i, i + SCRIPT_BATCH_MAX);
      setItems((prev) => prev.map((it) => (batch.includes(it.objectiveId) ? ({ objectiveId: it.objectiveId, status: "working" } as Item) : it)));
      let res;
      try {
        res = await createDraftBatch(batch);
      } catch {
        res = { ok: false as const, error: "서버에 연결하지 못했어요. 개발 서버가 켜져 있는지 확인해 주세요." };
      }
      if (!res.ok) {
        const error = res.error;
        setItems((prev) => prev.map((it) => (batch.includes(it.objectiveId) ? ({ objectiveId: it.objectiveId, status: "failed", error, costUsd: 0 } as Item) : it)));
        setNotice(`${error} 다시 누르면 남은 차시만 이어서 만들어요.`);
        break;
      }
      const byId = new Map(res.results.map((r) => [r.objectiveId, r]));
      setItems((prev) => prev.map((it) => byId.get(it.objectiveId) ?? it));
      // 키·권한·크레딧 문제는 다음 묶음도 똑같이 실패하므로 바로 멈춘다
      const fatal = res.results.find((r) => r.status === "failed" && r.fatal);
      if (fatal && fatal.status === "failed") {
        setNotice(`${fatal.error} 다시 누르면 남은 차시만 이어서 만들어요.`);
        break;
      }
    }
    setItems((prev) => prev.filter((it) => it.status !== "pending"));
    setRunning(false);
    // 묶음마다 서버가 목록을 새로 그려 보내도, 다음 액션이 줄 서 있으면 화면에 안 붙을 수 있다 → 끝나면 한 번 새로 받는다
    router.refresh();
    setStopping(false);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-[var(--border)] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={run}
          disabled={running || missing.length === 0}
          className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2 text-sm font-semibold text-[var(--surface)] disabled:opacity-50"
        >
          {running ? "만드는 중…" : missing.length === 0 ? "모든 차시에 대본이 있어요" : `이 단원 초안 모두 만들기 (${missing.length}개)`}
        </button>
        {running && (
          <button
            type="button"
            onClick={() => {
              stopRef.current = true;
              setStopping(true);
            }}
            disabled={stopping}
            className="w-fit rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--ink)] disabled:opacity-50"
          >
            {stopping ? "지금 것까지 만들고 멈춰요" : "멈추기"}
          </button>
        )}
        {!running && missing.length > 0 && items.length === 0 && (
          <span className="text-xs text-[var(--ink-faint)]">
            예상 {usd(missing.length * EST_USD)} ({krw(missing.length * EST_USD)}) · 한 번에 {SCRIPT_BATCH_MAX}개씩
          </span>
        )}
      </div>

      {items.length > 0 && (
        <>
          <p className="text-sm text-[var(--ink-soft)]">
            완료 <b className="text-[var(--composite)]">{made}</b> · 실패 <b className={failed ? "text-[var(--redpen)]" : ""}>{failed}</b> · 남음{" "}
            <b>{left}</b> · 쓴 비용 <b>{usd(spent)}</b> ({krw(spent)})
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {items.map((it) => (
              <li key={it.objectiveId} className="flex flex-wrap items-baseline gap-2 break-keep">
                <span className="font-mono-num text-xs text-[var(--ink-faint)]">{it.objectiveId}</span>
                <ItemStatus item={it} />
              </li>
            ))}
          </ul>
          {running && <p className="text-xs text-[var(--ink-faint)]">이 화면을 닫지 말아 주세요. 묶음 하나가 끝날 때마다 결과가 바뀌어요.</p>}
        </>
      )}
      {notice && <p className="text-sm text-[var(--ink-soft)]">{notice}</p>}
    </div>
  );
}

function ItemStatus({ item }: { item: Item }) {
  if (item.status === "pending") return <span className="text-[var(--ink-faint)]">기다리는 중</span>;
  if (item.status !== "made" && item.status !== "skipped" && item.status !== "failed") return <span className="text-[var(--ink-soft)]">만드는 중…</span>;
  if (item.status === "skipped") return <span className="text-[var(--ink-faint)]">건너뜀 ({item.reason})</span>;
  if (item.status === "failed")
    return (
      <span className="text-[var(--redpen)]">
        실패: {item.error}
        {item.costUsd > 0 && ` (${usd(item.costUsd)})`}
      </span>
    );
  return (
    <span className="text-[var(--composite)]">
      초안 v{item.version} · {usd(item.costUsd)}
      {item.errors > 0 && <span className="text-[var(--redpen)]"> · 고칠 곳 {item.errors}</span>}{" "}
      <Link href={`/tutor/parent/scripts/${item.objectiveId}?v=${item.version}`} className="font-semibold hover:underline">
        검토 →
      </Link>
    </span>
  );
}
