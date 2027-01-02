"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { WritingPrompt } from "@/content/korean/writing";
import { markAttend } from "@/lib/attend/store";
import { dayNumber } from "@/lib/day";
import { promptOrder, writings } from "@/lib/korean/plan";
import { readKorean, saveLine, useKorean } from "@/lib/korean/progress";
import { useSyncStatus } from "@/lib/learn/sync";
import { TodayWrite } from "./WriteView";
import { EditWriting, WritingBook, type Piece } from "./WritingBook";

/** 계정 기록을 기다리는 최대 시간. 다른 기기에서 오늘 쓴 글을 덮어쓰지 않게 잠깐 기다린다. */
const SYNC_WAIT_MS = 4000;

/** 한 줄 쓰기: 오늘의 글감과 지금까지 쓴 글 모음 */
export function WriteRoom() {
  const s = useKorean();
  const { phase } = useSyncStatus();
  const [waited, setWaited] = useState(false);
  const [prompts, setPrompts] = useState<WritingPrompt[] | null>(null);
  const [editing, setEditing] = useState<Piece | null>(null);
  const [saved, setSaved] = useState(false);
  const today = dayNumber();
  const wrote = writings(s).some((w) => w.day === today);
  const loading = phase === "loading" && !waited;

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), SYNC_WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  if (editing) return <EditWriting piece={editing} onDone={() => setEditing(null)} />;

  return (
    <div className="flex flex-col gap-4">
      {prompts && !wrote ? (
        <TodayWrite
          prompts={prompts}
          onSave={(no, text) => {
            saveLine(today, no, text);
            markAttend();
            setPrompts(null);
            setSaved(true);
            window.scrollTo({ top: 0 });
          }}
        />
      ) : (
        <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
          <span className="text-6xl" aria-hidden="true">{wrote ? "🌟" : "✏️"}</span>
          <p className="break-keep text-lg font-bold text-[var(--ink)]">{wrote ? "오늘의 한 줄을 썼어요!" : "오늘은 어떤 글을 써 볼까요?"}</p>
          {!wrote && (
            <button type="button" disabled={loading} onClick={() => setPrompts(promptOrder(readKorean()))} className={`w-full ${MAIN_BUTTON}`}>
              {loading ? "기록을 불러오는 중…" : "글감 보기"}
            </button>
          )}
          {wrote && <p className="break-keep text-[var(--ink-soft)]">내일은 새 글감이 기다려요.</p>}
        </div>
      )}
      {saved && wrote && <AttendNudge />}

      <WritingBook onEdit={setEditing} />
      <Link href="/korean" className={`text-center ${SUB_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
