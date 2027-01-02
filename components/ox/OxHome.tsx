"use client";

import { useState } from "react";
import { useActiveChild } from "@/lib/learn/sync";
import type { OxRecord } from "@/lib/ox/game";
import { OxGame } from "./OxGame";

export type OxPlayer = { id: string; nickname: string; name: string; records: OxRecord[] };

/** 누가 풀지 정한다. 아이가 하나면 바로 시작하고, 여럿이면 다른 과목에서 고른 아이를 먼저 보여 주고 바꿀 수 있게 한다. */
export function OxHome({ players }: { players: OxPlayer[] }) {
  const active = useActiveChild();
  const [picked, setPicked] = useState<string | null>(null);
  const player = players.find((p) => p.id === picked) ?? players.find((p) => p.id === active?.id) ?? players[0];

  const picker = players.length > 1 && (
    <div role="group" aria-label="누가 풀까?" className="flex flex-wrap gap-2">
      {players.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={p.id === player.id}
          onClick={() => setPicked(p.id)}
          className={`h-11 rounded-full border-2 px-5 font-bold ${p.id === player.id ? "border-[var(--prime)] bg-[var(--prime-tint)] text-[var(--prime)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]"}`}
        >
          {p.nickname}
        </button>
      ))}
    </div>
  );

  return <OxGame key={player.id} childId={player.id} name={player.name} initialRecords={player.records} picker={picker} />;
}
