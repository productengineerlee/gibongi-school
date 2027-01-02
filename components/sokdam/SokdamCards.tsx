"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { blankWord, findTopic, idiomLabel, itemsByIds, type Sokdam } from "@/content/sokdam";
import { findHanja } from "@/content/sokdam/hanja";
import { markAttend } from "@/lib/attend/store";
import { josa } from "@/lib/hanja/speech";
import { isTopicLearned, learnedCount, markLearned, useLearned } from "@/lib/sokdam/progress";
import { prepareLines, sayLines, stopLines } from "@/lib/sokdam/speech";
import { exampleLine, meaningLine, proverbLine } from "@/lib/sokdam/voiceLines";
import { SokdamArt, SokdamArtPreload } from "./SokdamArt";
import { ProverbLine, SpeakButton } from "./SokdamParts";

/**
 * 오늘 고른 속담 카드를 한 장씩 넘기며 배우기.
 * "다음"이나 마지막 "다 봤어요"로 넘긴 카드는 배운 속담으로 기억한다.
 */
export function SokdamCards({ topicId, ids, review }: { topicId: string; ids: string[]; review: boolean }) {
  const topic = findTopic(topicId)!;
  const items = itemsByIds(topic, ids);
  const learned = useLearned();
  const [index, setIndex] = useState(0);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);

  if (!items.length) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
        <p className="text-[var(--ink-soft)]">볼 속담이 없어요. 주제 화면에서 몇 개 배울지 골라 주세요.</p>
        <Link href={`/sokdam/${topic.id}`} className="w-fit rounded-xl bg-[var(--prime)] px-5 py-3 font-semibold text-[var(--surface)]">
          주제로 가기
        </Link>
      </div>
    );
  }

  if (finished) {
    const all = isTopicLearned(learned, topic);
    const left = topic.items.length - learnedCount(learned, topic);
    return (
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow)]">
        <span className="text-6xl" aria-hidden="true">
          {all ? "🏆" : "🎉"}
        </span>
        <p className="font-display text-2xl font-bold text-[var(--ink)]">
          속담 {items.length}개를 {review ? "복습했어요!" : "배웠어요!"}
        </p>
        <p className="text-[var(--ink-soft)]">{all ? `${topic.title} 속담 ${topic.items.length}개를 다 배웠어요.` : `${topic.title} 속담이 ${left}개 남았어요.`}</p>
        <AttendNudge />
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/sokdam/${topic.id}`} className="rounded-xl bg-[var(--prime)] px-5 py-3 font-semibold text-[var(--surface)]">
            {all ? "주제로 돌아가기" : "더 배우기"}
          </Link>
          <Link href={`/sokdam/${topic.id}/quiz`} className="rounded-xl border border-[var(--border)] px-5 py-3 font-semibold text-[var(--ink)]">
            {topic.title} 퀴즈 풀기
          </Link>
        </div>
      </div>
    );
  }

  const item = items[index];
  const isLast = index === items.length - 1;
  const go = (to: number) => {
    stopLines();
    setIndex(to);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm font-semibold text-[var(--ink-soft)]">
        <span>
          {index + 1} / {items.length}
        </span>
        <span className="flex gap-1">
          {items.map((it, i) => (
            <button key={it.id} type="button" aria-label={`${i + 1}번 카드`} onClick={() => go(i)} className={`h-2.5 w-2.5 rounded-full ${i === index ? "bg-[var(--prime)]" : i < index ? "bg-[var(--prime-tint)] ring-1 ring-[var(--prime)]" : "bg-[var(--surface-soft)]"}`} />
          ))}
        </span>
      </div>

      <Card key={item.id} item={item} checked={!!checked[item.id]} onCheck={() => setChecked((r) => ({ ...r, [item.id]: true }))} />
      {!isLast && <SokdamArtPreload name={items[index + 1].art} />}

      <div className="flex gap-3">
        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-3.5 font-semibold text-[var(--ink-soft)] disabled:opacity-40">
          ← 이전
        </button>
        {isLast ? (
          <button
            type="button"
            onClick={() => {
              stopLines();
              markLearned(item.id);
              markAttend();
              setFinished(true);
            }}
            className="flex-[2] rounded-xl bg-[var(--prime)] py-3.5 font-semibold text-[var(--surface)]"
          >
            다 봤어요 ✓
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              markLearned(item.id);
              go(index + 1);
            }}
            className="flex-[2] rounded-xl bg-[var(--prime)] py-3.5 font-semibold text-[var(--surface)]"
          >
            다음 →
          </button>
        )}
      </div>
    </div>
  );
}

/** 카드 순서: 그림 → 속담(정답 낱말 표시) → 뜻 → 이럴 때 써요 → 초성으로 확인 → 더 알아보기 */
function Card({ item, checked, onCheck }: { item: Sokdam; checked: boolean; onCheck: () => void }) {
  const [deepOpen, setDeepOpen] = useState(false);
  useEffect(() => {
    prepareLines([proverbLine(item), meaningLine(item), exampleLine(item)]);
    return stopLines;
  }, [item]);
  const hanja = item.hanja ? findHanja(item.hanja) : undefined;
  const hasDeep = !!(item.idiom || hanja || item.english);

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-6">
      <div className="mx-auto w-full max-w-[400px] overflow-hidden rounded-2xl">
        <SokdamArt name={item.art} />
      </div>

      <div className="flex flex-col gap-3">
        <ProverbLine text={item.text} reveal />
        <div className="flex flex-wrap gap-2">
          <SpeakButton onClick={() => sayLines(proverbLine(item))} />
        </div>
      </div>

          <section className="rounded-2xl bg-[var(--prime-tint)] p-4">
            <h3 className="text-sm font-bold text-[var(--prime)]">무슨 뜻일까?</h3>
            <p className="mt-1 text-[17px] leading-relaxed text-[var(--ink)]">{item.meaning}</p>
            {item.word && <p className="mt-2 text-sm text-[var(--ink-soft)]">📖 {item.word}</p>}
            <div className="mt-2">
              <SpeakButton onClick={() => sayLines(meaningLine(item))} label="🔊 뜻 듣기" />
            </div>
          </section>

          <section className="rounded-2xl bg-[rgba(232,147,12,0.12)] p-4">
            <h3 className="text-sm font-bold text-[#B86E00]">이럴 때 써요</h3>
            <p className="mt-1 text-[16px] leading-relaxed text-[var(--ink)]">{item.example}</p>
            <div className="mt-2">
              <SpeakButton onClick={() => sayLines(exampleLine(item))} label="🔊 상황 듣기" />
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border-2 border-[rgba(224,72,63,0.35)] bg-[rgba(224,72,63,0.05)] p-4">
            <h3 className="text-sm font-bold text-[#D03B32]">🧩 초성으로 확인해요</h3>
            <p className="text-sm text-[var(--ink-soft)]">위에서 배운 속담이에요. 빨간 동그라미에 들어갈 말을 소리 내어 말해 보세요.</p>
            <ProverbLine text={item.text} reveal={checked} size="md" />
            {checked ? (
              <p className="text-[15px] font-semibold text-[#2E9E5B]">잘했어요! 정답은 &ldquo;{blankWord(item)}&rdquo;{josa(blankWord(item), "이에요", "예요")}. 👍</p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onCheck();
                  sayLines(proverbLine(item));
                }}
                className="w-fit rounded-lg bg-[#E0483F] px-4 py-2 text-sm font-semibold text-white"
              >
                정답 확인
              </button>
            )}
          </section>

          {hasDeep && (
            <section className="rounded-2xl border border-dashed border-[var(--composite)]">
              <button type="button" onClick={() => setDeepOpen((o) => !o)} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-[var(--composite)]">
                <span>🔎 더 알아보기 (심화)</span>
                <span>{deepOpen ? "접기 ▲" : "펴기 ▼"}</span>
              </button>
              {deepOpen && (
                <div className="flex flex-col gap-3 px-4 pb-4">
                  {item.idiom && (
                    <div className="rounded-xl bg-[var(--composite-tint)] p-3">
                      <p className="text-xs font-bold text-[var(--composite)]">{idiomLabel(item.idiom.hanja)}</p>
                      <p className="mt-1 font-display text-2xl font-bold text-[var(--ink)]">{item.idiom.hanja}</p>
                      <p className="text-[15px] text-[var(--ink)]">
                        <b>{item.idiom.reading}</b> — {item.idiom.meaning}
                      </p>
                    </div>
                  )}
                  {hanja && (
                    <div className="flex items-center gap-4 rounded-xl bg-[var(--composite-tint)] p-3">
                      <span className="font-display text-5xl font-bold text-[var(--ink)]">{hanja.char}</span>
                      <div>
                        <p className="text-xs font-bold text-[var(--composite)]">한자</p>
                        <p className="text-[17px] font-semibold text-[var(--ink)]">
                          {hanja.hun} {hanja.eum}
                        </p>
                      </div>
                    </div>
                  )}
                  {item.english && (
                    <div className="rounded-xl bg-[var(--composite-tint)] p-3">
                      <p className="text-xs font-bold text-[var(--composite)]">영어 속담</p>
                      <p className="mt-1 text-[17px] font-semibold text-[var(--ink)]">{item.english.text}</p>
                      <p className="text-sm text-[var(--ink-soft)]">{item.english.meaning}</p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
    </article>
  );
}
