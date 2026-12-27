"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { ENGLISH_TOPICS, ENGLISH_WORDS } from "@/content/english/words";
import { LESSONS, READ_WORDS } from "@/content/english/phonics";
import { useGamePlays } from "@/lib/english/game-store";
import { ROOM_PLAYS, roomLeft, starsOf } from "@/lib/english/games";
import { dayNumber, lessonDone, MASTERED, metAllWords, planDay } from "@/lib/english/plan";
import { saveMic, useEnglish } from "@/lib/english/progress";
import { canListen } from "@/lib/ox/listen";
import { CARD, MAIN_BUTTON, SUB_BUTTON, useEnglishVoice } from "./EnglishParts";

/** 어린이 영어 홈: 오늘의 학습, 진도, 말하기 켜기 */
export function EnglishHome({ rewards }: { rewards?: ReactNode }) {
  const s = useEnglish();
  const voice = useEnglishVoice();
  const micReady = useSyncExternalStore(() => () => {}, canListen, () => false);
  const p = planDay(s, dayNumber());
  const plays = useGamePlays();
  const left = roomLeft(plays, dayNumber());
  const states = Object.values(s.words);
  const mastered = states.filter((w) => w[0] === MASTERED).length;
  const lessons = LESSONS.filter((l) => lessonDone(s, l)).length;
  const reads = Object.values(s.reads);

  return (
    <div className="flex flex-col gap-6">
      {!voice && (
        <p className="break-keep rounded-2xl border border-[var(--redpen)] p-4 text-sm leading-relaxed text-[var(--ink)]">
          이 기기에서 영어 음성을 찾지 못했어요. 기기 설정에서 영어(미국) 음성을 설치하거나 크롬·사파리·엣지로 열어 주세요.
        </p>
      )}

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">오늘의 학습</h2>
        {p.done ? (
          <>
            <p className="break-keep text-[17px] text-[var(--ink)]">오늘 할 것을 다 했어요! 🏆 내일 또 만나요.</p>
            <Link href="/english/today" className={`text-center ${SUB_BUTTON}`}>🔄 오늘 배운 것 다시 하기</Link>
          </>
        ) : (
          <>
            <p className="break-keep text-[17px] text-[var(--ink-soft)]">
              {[p.review.length && `복습 ${p.review.length}개`, p.fresh.length && `새 단어 ${Math.min(p.newLimit, p.fresh.length)}개`, p.lesson && (p.lesson.lesson.sounds.length ? `새 소리 ${p.lesson.lesson.title}` : p.lesson.lesson.title), p.again.length && "배운 단어 다시 읽기", "문장 말하기"].filter(Boolean).join(" · ")}
            </p>
            <Link href="/english/today" className={`text-center ${MAIN_BUTTON}`}>
              {p.started ? "이어서 하기" : "시작하기"}
            </Link>
          </>
        )}
      </section>

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">🎮 놀이방</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            모은 별 <b className="text-[var(--ink)]">{starsOf(plays)}</b>개
          </span>
        </div>
        {p.done ? (
          <Link href="/english/play" className={`text-center ${MAIN_BUTTON}`}>
            {left ? `게임 하러 가기 · 오늘 ${left}판` : "놀이방 보기"}
          </Link>
        ) : (
          <p className="break-keep text-[17px] text-[var(--ink-soft)]">🔒 오늘의 학습을 마치면 게임을 {ROOM_PLAYS}판 할 수 있어요.</p>
        )}
      </section>

      {rewards}

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">1단계 그림 단어</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            배운 단어 <b className="text-[var(--ink)]">{states.length}</b> / {ENGLISH_WORDS.length} · 익힌 단어 <b className="text-[var(--prime)]">{mastered}</b>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ENGLISH_TOPICS.map((t) => {
            const words = ENGLISH_WORDS.filter((w) => w.topic === t.id);
            const n = words.filter((w) => s.words[w.id]).length;
            return (
              <Link key={t.id} href={`/english/words#${t.id}`} className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--surface-soft)] p-3 hover:outline-2 hover:outline-[var(--prime)]">
                <span className="text-3xl" aria-hidden="true">{t.emoji}</span>
                <span className="font-bold text-[var(--ink)]">{t.title}</span>
                <span className="text-xs text-[var(--ink-soft)]">
                  {n} / {words.length}
                </span>
              </Link>
            );
          })}
        </div>
        <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">배운 단어는 1일, 3일, 7일, 14일 뒤에 다시 나와요. 끝까지 맞히면 익힌 단어가 돼요.</p>
      </section>

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">2단계 소리와 짧은 문장</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            배운 차시 <b className="text-[var(--ink)]">{lessons}</b> / {LESSONS.length} · 읽는 단어 <b className="text-[var(--ink)]">{reads.length}</b> / {READ_WORDS.length} · 익힌 단어 <b className="text-[var(--prime)]">{reads.filter((r) => r[0] === MASTERED).length}</b>
          </span>
        </div>
        <p className="break-keep leading-relaxed text-[var(--ink-soft)]">
          글자 소리를 듣고, 이어서 읽고, 짧은 문장을 만들어요. {metAllWords(s) ? "하루에 한 차시씩 오늘의 학습에 나와요." : "1단계 단어를 모두 만나면 오늘의 학습에 나와요."}
        </p>
        <Link href="/english/sounds" className="w-fit font-semibold text-[var(--composite)] underline underline-offset-2">
          🔤 소리책 보기
        </Link>
      </section>

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">🦊 AI 영어 친구</h2>
        <p className="break-keep leading-relaxed text-[var(--ink-soft)]">배운 단어로 짧게 이야기해요. 하루 5분, 로그인하고 아이를 골랐을 때 만날 수 있어요.</p>
        <Link href="/english/talk" className="w-fit font-semibold text-[var(--composite)] underline underline-offset-2">
          영어 친구 만나기
        </Link>
      </section>

      {micReady && (
        <label className="flex items-start gap-3 break-keep text-sm leading-relaxed text-[var(--ink-soft)]">
          <input type="checkbox" checked={s.mic === 1} onChange={(e) => saveMic(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--prime)]" />
          <span>
            <b className="text-[var(--ink)]">마이크로 따라 말하기</b> (부모님이 정해 주세요) · 녹음은 그 자리에서 들어 보기만 하고 저장하지 않아요. 말을 알아듣는 기능은 브라우저에 따라 목소리가 브라우저 회사의 서버에서 글자로 바뀔 수 있어요.
          </span>
        </label>
      )}
    </div>
  );
}
