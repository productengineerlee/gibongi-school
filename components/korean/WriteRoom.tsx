"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import { WRITING_PROMPTS, type WritingPrompt } from "@/content/korean/writing";
import { markAttend } from "@/lib/attend/store";
import { dayNumber } from "@/lib/day";
import { promptOrder, writings, type Writing } from "@/lib/korean/plan";
import { eraseLine, readKorean, saveLine, useKorean } from "@/lib/korean/progress";
import { useSyncStatus } from "@/lib/learn/sync";
import { TodayWrite, WriteView } from "./WriteView";

/** 계정 기록을 기다리는 최대 시간. 다른 기기에서 오늘 쓴 글을 덮어쓰지 않게 잠깐 기다린다. */
const SYNC_WAIT_MS = 4000;
const dateOf = (day: number) => new Date(day * 86_400_000).toLocaleDateString("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "short" });
const promptOf = (w: Writing) => WRITING_PROMPTS.find((p) => p.no === w.no);

/** 한 줄 쓰기: 오늘의 글감과 지금까지 쓴 글 모음 */
export function WriteRoom() {
  const s = useKorean();
  const { phase } = useSyncStatus();
  const [waited, setWaited] = useState(false);
  const [prompts, setPrompts] = useState<WritingPrompt[] | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [erasing, setErasing] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const mine = writings(s);
  const today = dayNumber();
  const wrote = mine.some((w) => w.day === today);
  const loading = phase === "loading" && !waited;

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), SYNC_WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  const target = mine.find((w) => w.day === editing);
  const prompt = target && promptOf(target);
  if (target && prompt) {
    return (
      <WriteView
        prompt={prompt}
        initial={target.text}
        onSave={(text) => {
          saveLine(target.day, target.no, text);
          setEditing(null);
        }}
        onSkip={() => setEditing(null)}
        skipLabel="그만두기"
      />
    );
  }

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

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">내 글 모음</h2>
          <span className="text-sm text-[var(--ink-soft)]">{mine.length}편</span>
        </div>
        {mine.length === 0 && <p className="break-keep text-[var(--ink-soft)]">쓴 글이 여기에 모여요.</p>}
        <ul className="flex flex-col gap-3">
          {mine.map((w) => (
            <li key={w.day} className="flex flex-col gap-2 rounded-2xl bg-[var(--surface-soft)] p-4">
              <p className="break-keep text-sm text-[var(--ink-soft)]">
                {dateOf(w.day)} · {promptOf(w)?.ask}
              </p>
              <p className="break-keep break-words text-xl font-semibold leading-relaxed text-[var(--ink)]">{w.text || "📒 공책에 썼어요"}</p>
              {erasing === w.day ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[var(--ink)]">정말 지울까요?</span>
                  <button
                    type="button"
                    onClick={() => {
                      eraseLine(w.day, w.no);
                      setErasing(null);
                    }}
                    className={SUB_BUTTON}
                  >
                    지우기
                  </button>
                  <button type="button" onClick={() => setErasing(null)} className={SUB_BUTTON}>그대로 두기</button>
                </div>
              ) : (
                <div className="flex gap-4 text-sm font-semibold text-[var(--ink-soft)]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(w.day);
                      window.scrollTo({ top: 0 });
                    }}
                    className="min-h-11 hover:underline"
                  >
                    {w.text ? "고치기" : "여기에도 쓰기"}
                  </button>
                  <button type="button" onClick={() => setErasing(w.day)} className="min-h-11 hover:underline">지우기</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      <Link href="/korean" className={`text-center ${SUB_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
