"use client";

import Link from "next/link";
import { useState } from "react";
import { findTopic, idiomLabel, plainText, setItems, type Sokdam } from "@/content/sokdam";
import { findHanja } from "@/content/sokdam/hanja";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { markSetDone } from "@/lib/sokdam/progress";
import { SokdamArt } from "./SokdamArt";
import { ProverbLine, SpeakButton } from "./SokdamParts";

/** 카드 한 장씩 넘기며 배우기. 마지막 카드에서 "다 배웠어요"를 누르면 묶음 완료. */
export function SokdamCards({ topicId, setId }: { topicId: string; setId: string }) {
  const topic = findTopic(topicId)!;
  const items = setItems(topic, setId);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);
  const nextSet = topic.sets[topic.sets.findIndex((s) => s.id === setId) + 1];

  if (finished) {
    return (
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow)]">
        <span className="text-6xl" aria-hidden="true">
          🎉
        </span>
        <p className="font-display text-2xl font-bold text-[var(--ink)]">속담 {items.length}개를 다 배웠어요!</p>
        <div className="flex flex-wrap justify-center gap-3">
          {nextSet ? (
            <Link href={`/sokdam/${topic.id}/${nextSet.id}`} className="rounded-xl bg-[var(--prime)] px-5 py-3 font-semibold text-[var(--surface)]">
              {nextSet.title} 배우기
            </Link>
          ) : null}
          <Link href={`/sokdam/${topic.id}/quiz`} className={`rounded-xl px-5 py-3 font-semibold ${nextSet ? "border border-[var(--border)] text-[var(--ink)]" : "bg-[var(--prime)] text-[var(--surface)]"}`}>
            {topic.title} 퀴즈 풀기
          </Link>
          <Link href={`/sokdam/${topic.id}`} className="rounded-xl border border-[var(--border)] px-5 py-3 font-semibold text-[var(--ink-soft)]">
            주제로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const item = items[index];
  const isLast = index === items.length - 1;
  const go = (to: number) => {
    stopSpeaking();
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

      <Card key={item.id} item={item} revealed={!!revealed[item.id]} onReveal={() => setRevealed((r) => ({ ...r, [item.id]: true }))} />

      <div className="flex gap-3">
        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-3.5 font-semibold text-[var(--ink-soft)] disabled:opacity-40">
          ← 이전
        </button>
        {isLast ? (
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              markSetDone(topic.id, setId);
              setFinished(true);
            }}
            className="flex-[2] rounded-xl bg-[var(--prime)] py-3.5 font-semibold text-[var(--surface)]"
          >
            다 배웠어요 ✓
          </button>
        ) : (
          <button type="button" onClick={() => go(index + 1)} className="flex-[2] rounded-xl bg-[var(--prime)] py-3.5 font-semibold text-[var(--surface)]">
            다음 →
          </button>
        )}
      </div>
    </div>
  );
}

function Card({ item, revealed, onReveal }: { item: Sokdam; revealed: boolean; onReveal: () => void }) {
  const [deepOpen, setDeepOpen] = useState(false);
  const hanja = item.hanja ? findHanja(item.hanja) : undefined;
  const hasDeep = !!(item.idiom || hanja || item.english);

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-6">
      <div className="mx-auto w-full max-w-[400px] overflow-hidden rounded-2xl">
        <SokdamArt name={item.art} />
      </div>

      <div className="flex flex-col gap-3">
        <ProverbLine text={item.text} reveal={revealed} />
        <div className="flex flex-wrap gap-2">
          {!revealed && (
            <button type="button" onClick={onReveal} className="rounded-lg bg-[#E0483F] px-4 py-2 text-sm font-semibold text-white">
              정답 보기
            </button>
          )}
          <SpeakButton
            onClick={() => {
              onReveal();
              speak(plainText(item));
            }}
          />
        </div>
      </div>

      {revealed && (
        <>
          <section className="rounded-2xl bg-[var(--prime-tint)] p-4">
            <h3 className="text-sm font-bold text-[var(--prime)]">무슨 뜻일까?</h3>
            <p className="mt-1 text-[17px] leading-relaxed text-[var(--ink)]">{item.meaning}</p>
            {item.word && <p className="mt-2 text-sm text-[var(--ink-soft)]">📖 {item.word}</p>}
            <div className="mt-2">
              <SpeakButton onClick={() => speak(item.meaning)} label="🔊 뜻 듣기" />
            </div>
          </section>

          <section className="rounded-2xl bg-[rgba(232,147,12,0.12)] p-4">
            <h3 className="text-sm font-bold text-[#B86E00]">이럴 때 써요</h3>
            <p className="mt-1 text-[16px] leading-relaxed text-[var(--ink)]">{item.example}</p>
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
        </>
      )}
    </article>
  );
}
