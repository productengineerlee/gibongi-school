"use client";

import Link from "next/link";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import { BASE_LESSONS } from "@/content/korean/base";
import { PLAY_KINDS } from "@/content/korean/play";
import { READINGS } from "@/content/korean/readings";
import { KOREAN_STEPS, KOREAN_WORDS } from "@/content/korean/words";
import { dayNumber } from "@/lib/day";
import { basePassed, DICTATION, nextReading, planDay, writings } from "@/lib/korean/plan";
import { useKorean } from "@/lib/korean/progress";
import { sayWordAndSentence } from "@/lib/korean/voice";
import { MASTERED } from "@/lib/review";

/** 초등국어 홈: 시작 단계 찾기, 오늘의 공부, 한글 기초, 말놀이, 한 줄 쓰기, 이야기책, 단계별 낱말 */
export function KoreanHome() {
  const s = useKorean();
  const p = planDay(s, dayNumber());
  const story = nextReading(s, dayNumber());
  const lines = writings(s);
  const wroteToday = lines[0]?.day === dayNumber();
  const states = Object.values(s.words);
  // 처음 온 아이에게는 시작 단계 찾기를 먼저 권한다.
  const newcomer = !s.start && !p.done && states.length === 0;

  return (
    <div className="flex flex-col gap-6">
      {newcomer && (
        <section className={`flex flex-col gap-3 ${CARD}`}>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">🧭 어디부터 시작할까요?</h2>
          <p className="break-keep text-[17px] text-[var(--ink-soft)]">문제를 몇 개 풀면 나에게 맞는 시작 단계를 찾아 줘요. 5분이면 돼요.</p>
          <Link href="/korean/check" className={`text-center ${MAIN_BUTTON}`}>시작 단계 찾기</Link>
        </section>
      )}

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">오늘의 공부</h2>
        {p.done ? (
          <>
            <p className="break-keep text-[17px] text-[var(--ink)]">오늘 할 것을 다 했어요! 🏆 내일 또 만나요.</p>
            <Link href="/korean/today" className={`text-center ${SUB_BUTTON}`}>🔄 오늘 배운 것 다시 하기</Link>
          </>
        ) : (
          <>
            <p className="break-keep text-[17px] text-[var(--ink-soft)]">
              {[p.review.length && `복습 ${p.review.length}개`, p.base && `한글 기초 ${p.base.no} ‘${p.base.title}’`, p.fresh.length && `새 낱말 ${p.fresh.length}개`, !p.base && `받아쓰기 ${DICTATION}문장`, !p.base && story && `짧은 글 ‘${story.title}’`, !p.base && "말놀이", !p.base && !wroteToday && "한 줄 쓰기"].filter(Boolean).join(" · ")}
            </p>
            <Link href="/korean/today" className={`text-center ${newcomer ? SUB_BUTTON : MAIN_BUTTON}`}>
              {p.started ? "이어서 하기" : newcomer ? "처음부터 시작하기" : "시작하기"}
            </Link>
          </>
        )}
      </section>

      <details open={!!p.base} className={CARD}>
        <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2">
          <span className="font-display text-xl font-bold text-[var(--ink)]">한글 기초</span>
          <span className="text-sm text-[var(--ink-soft)]">
            배운 차시 <b className="text-[var(--ink)]">{BASE_LESSONS.filter((l) => s.base[l.no]).length}</b> / {BASE_LESSONS.length}
          </span>
        </summary>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {BASE_LESSONS.map((l) => (
            <li key={l.no}>
              <Link href={`/korean/base/${l.no}`} className="flex min-h-12 items-center justify-between gap-3 break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-3 hover:outline-2 hover:outline-[var(--prime)]">
                <span className="font-bold text-[var(--ink)]">{l.no}. {l.title}</span>
                <span className="shrink-0 text-sm text-[var(--ink-soft)]">{basePassed(s, l) ? "✅" : p.base?.no === l.no ? "다음 차례" : ""}</span>
              </Link>
            </li>
          ))}
        </ul>
      </details>

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">말놀이</h2>
        <ul className="grid grid-cols-2 gap-2">
          {PLAY_KINDS.map((k) => (
            <li key={k.kind}>
              <Link href={`/korean/play/${k.kind}`} className="flex h-full flex-col items-center gap-1 break-keep rounded-2xl bg-[var(--surface-soft)] p-3 text-center font-bold text-[var(--ink)] hover:outline-2 hover:outline-[var(--prime)]">
                <span className="text-3xl" aria-hidden="true">{k.emoji}</span>
                {k.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">한 줄 쓰기</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            모은 글 <b className="text-[var(--ink)]">{lines.length}</b>
          </span>
        </div>
        {lines[0] && <p className="break-keep break-words rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-lg font-semibold text-[var(--ink)]">{lines[0].text || "📒 공책에 썼어요"}</p>}
        <Link href="/korean/write" className={`text-center ${SUB_BUTTON}`}>{wroteToday ? "📒 내 글 모음 보기" : "✏️ 오늘의 한 줄 쓰기"}</Link>
      </section>

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">이야기책</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            읽은 글 <b className="text-[var(--ink)]">{READINGS.filter((r) => s.reads[r.id]).length}</b> / {READINGS.length}
          </span>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {READINGS.map((r) => {
            const read = s.reads[r.id];
            return (
              <li key={r.id}>
                <Link href={`/korean/read/${r.id}`} className="flex h-full flex-col items-center gap-1 break-keep rounded-2xl bg-[var(--surface-soft)] p-3 text-center hover:outline-2 hover:outline-[var(--prime)]">
                  <span className="text-3xl" aria-hidden="true">{r.emoji}</span>
                  <span className="font-bold text-[var(--ink)]">{r.title}</span>
                  <span className="text-xs text-[var(--ink-soft)]">{read ? `✅ ${read[1]} / ${r.questions.length} 한 번에` : r.kind}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">낱말장</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            배운 낱말 <b className="text-[var(--ink)]">{states.length}</b> / {KOREAN_WORDS.length} · 익힌 낱말 <b className="text-[var(--prime)]">{states.filter((w) => w[0] === MASTERED).length}</b>
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {KOREAN_STEPS.map((step) => {
            const learned = step.words.filter((w) => s.words[w.id]);
            return (
              <details key={step.step} className="rounded-2xl bg-[var(--surface-soft)] px-4">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 break-keep font-bold text-[var(--ink)]">
                  <span>
                    {step.step}. {step.title}
                    {s.start && !s.start[1] && s.start[2] === step.step && <span className="ml-2 text-sm font-normal text-[var(--prime)]">시작한 곳</span>}
                  </span>
                  <span className="shrink-0 text-sm font-normal text-[var(--ink-soft)]">
                    {learned.length === step.words.length ? "✅ " : ""}
                    {learned.length} / {step.words.length}
                  </span>
                </summary>
                {learned.length === 0 ? (
                  <p className="pb-4 text-sm text-[var(--ink-soft)]">아직 배운 낱말이 없어요.</p>
                ) : (
                  <ul className="flex flex-col gap-2 pb-4">
                    {learned.map((w) => (
                      <li key={w.id}>
                        <button type="button" onClick={() => sayWordAndSentence(w)} className="w-full break-keep rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left hover:border-[var(--prime)]">
                          <span className="text-lg font-bold text-[var(--ink)]">🔊 {w.word}</span>
                          <span className="block text-sm text-[var(--ink-soft)]">{w.meaning}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            );
          })}
        </div>
        <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">배운 낱말은 1일, 3일, 7일, 14일 뒤에 다시 나와요. 끝까지 맞히면 익힌 낱말이 돼요.</p>
      </section>
      {!newcomer && (
        <Link href="/korean/check" className={`text-center ${SUB_BUTTON}`}>🧭 {s.start ? "시작 단계 다시 찾기" : "시작 단계 찾기"}</Link>
      )}
    </div>
  );
}
