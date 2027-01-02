"use client";

import Link from "next/link";
import { useState } from "react";
import { CARD, SUB_BUTTON } from "@/components/english/EnglishParts";
import { findScience, SCIENCE_UNITS } from "@/content/science";
import { eraseThink, saveMic, useScience } from "@/lib/science/progress";
import { thinkNotes } from "@/lib/science/think";
import { TwoThoughts } from "./ScienceParts";

const dateOf = (day: number) => new Date(day * 86_400_000).toLocaleDateString("ko-KR", { timeZone: "UTC", month: "long", day: "numeric", weekday: "short" });

/** 초등과학 홈: 주제별 차시, 생각 공책, 마이크 설정 */
export function ScienceHome() {
  const s = useScience();
  const notes = thinkNotes(s.thinks);
  const [erasing, setErasing] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      {SCIENCE_UNITS.map((u) => (
        <section key={u.id} className={`flex flex-col gap-3 ${CARD}`}>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">{u.emoji} {u.title}</h2>
          <ul className="flex flex-col gap-2">
            {u.lessons.map((l) => (
              <li key={l.id}>
                <Link href={`/science/${l.id}`} className="flex min-h-14 items-center justify-between gap-3 break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-3 hover:outline-2 hover:outline-[var(--prime)]">
                  <span className="text-lg font-bold text-[var(--ink)]">{l.emoji} {l.title}</span>
                  <span className="shrink-0 text-sm text-[var(--ink-soft)]">{s.lessons[l.id] ? "✅ 해 봤어요" : "시작하기"}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-sm text-[var(--ink-soft)]">다른 차시는 만들고 있어요.</p>
        </section>
      ))}

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">📓 생각 공책</h2>
        {notes.length === 0 && <p className="break-keep text-[var(--ink-soft)]">내가 말하거나 고른 생각이 여기에 모여요.</p>}
        {notes.map((n) => {
          const key = `${n.lesson}/${n.day}`;
          return (
            <article key={key} className="flex flex-col gap-2 border-t border-[var(--border)] pt-4 first-of-type:border-0 first-of-type:pt-0">
              <p className="break-keep text-sm text-[var(--ink-soft)]">{dateOf(n.day)} · {findScience(n.lesson)?.title}</p>
              <TwoThoughts before={n.before} after={n.after} />
              {erasing === key ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[var(--ink)]">정말 지울까요?</span>
                  <button type="button" onClick={() => (eraseThink(n.lesson, n.day), setErasing(null))} className={SUB_BUTTON}>지우기</button>
                  <button type="button" onClick={() => setErasing(null)} className={SUB_BUTTON}>그대로 두기</button>
                </div>
              ) : (
                <button type="button" onClick={() => setErasing(key)} className="min-h-10 w-fit text-sm font-semibold text-[var(--ink-soft)] hover:underline">지우기</button>
              )}
            </article>
          );
        })}
      </section>

      <label className="flex items-start gap-3 break-keep text-sm leading-relaxed text-[var(--ink-soft)]">
        <input type="checkbox" checked={s.mic === 1} onChange={(e) => saveMic(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--prime)]" />
        <span>
          <b className="text-[var(--ink)]">마이크로 생각 말하기</b> (부모님이 정해 주세요) · 녹음은 하지 않고 글자만 남겨요. 브라우저에 따라 목소리가 브라우저 회사의 서버에서 글자로 바뀔 수 있어요.
        </span>
      </label>
    </div>
  );
}
