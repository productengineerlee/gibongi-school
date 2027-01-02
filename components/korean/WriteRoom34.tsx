"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import { markAttend } from "@/lib/attend/store";
import { dayNumber } from "@/lib/day";
import { paragraphs34 } from "@/lib/korean/plan34";
import { savePara34, useKorean } from "@/lib/korean/progress";
import { useSyncStatus } from "@/lib/learn/sync";
import { TodayWrite34 } from "./WriteView34";
import { EditWriting, WritingBook, type Piece } from "./WritingBook";

/** 계정 기록을 기다리는 최대 시간. 다른 기기에서 오늘 쓴 글을 덮어쓰지 않게 잠깐 기다린다. */
const SYNC_WAIT_MS = 4000;

/** 3·4학년 문단 쓰기: 하루에 한 편, 그리고 지금까지 쓴 글 모음 */
export function WriteRoom34() {
  const s = useKorean().g34;
  const { phase } = useSyncStatus();
  const [waited, setWaited] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Piece | null>(null);
  const [saved, setSaved] = useState(false);
  const today = dayNumber();
  const wrote = paragraphs34(s.paras).some((p) => p.day === today);
  const loading = phase === "loading" && !waited;

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), SYNC_WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  if (editing) return <EditWriting piece={editing} onDone={() => setEditing(null)} />;

  return (
    <div className="flex flex-col gap-4">
      {open && !wrote ? (
        <TodayWrite34
          onSave={(no, parts) => {
            savePara34(today, no, parts);
            markAttend();
            setOpen(false);
            setSaved(true);
            window.scrollTo({ top: 0 });
          }}
        />
      ) : (
        <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
          <span className="text-6xl" aria-hidden="true">{wrote ? "🌟" : "✍️"}</span>
          <p className="break-keep text-lg font-bold text-[var(--ink)]">{wrote ? "오늘의 문단을 썼어요!" : "세 문장으로 한 문단을 써 봐요"}</p>
          {wrote ? (
            <p className="break-keep text-[var(--ink-soft)]">문단은 하루에 한 편씩 써요. 쓴 글은 아래에서 고칠 수 있어요.</p>
          ) : (
            <button type="button" disabled={loading} onClick={() => setOpen(true)} className={`w-full ${MAIN_BUTTON}`}>
              {loading ? "기록을 불러오는 중…" : "글감 보기"}
            </button>
          )}
        </div>
      )}
      {saved && wrote && <AttendNudge />}
      <WritingBook onEdit={setEditing} />
      <Link href="/korean" className={`text-center ${SUB_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
