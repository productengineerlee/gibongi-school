"use client";

import Link from "next/link";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import { READINGS_34 } from "@/content/korean/readings34";
import { SENTENCES_34 } from "@/content/korean/sentences34";
import { plain34, UNITS_34, WORDS_34 } from "@/content/korean/words34";
import { dayNumber } from "@/lib/day";
import { studyQuery } from "@/lib/hanja/sets";
import { nextStudy34, paragraphs34, planDay34, studyName34 } from "@/lib/korean/plan34";
import { useKorean } from "@/lib/korean/progress";
import { sayKorean } from "@/lib/korean/voice";
import { MASTERED } from "@/lib/review";

/** 3·4학년 홈: 오늘의 공부, 글 모음, 문장 공부, 문단 쓰기, 묶음별 낱말장 */
export function Home34() {
  const s = useKorean().g34;
  const p = planDay34(s, dayNumber());
  const study = nextStudy34(s, dayNumber());
  const paras = paragraphs34(s.paras);
  const states = Object.values(s.words);
  const todo = [p.review.length && `복습 ${p.review.length}개`, p.fresh.length && `새 낱말 ${p.fresh.length}개`, study && studyName34(study)].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-6">
      <section className={`flex flex-col gap-3 ${CARD}`}>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">오늘의 공부</h2>
        {p.done ? (
          <>
            <p className="break-keep text-[17px] text-[var(--ink)]">오늘 할 것을 다 했어요! 🏆 내일 또 만나요.</p>
            <Link href="/korean/today34" className={`text-center ${SUB_BUTTON}`}>🔄 오늘 배운 것 다시 하기</Link>
          </>
        ) : (
          <>
            <p className="break-keep text-[17px] text-[var(--ink-soft)]">{todo || "배운 낱말 한 번 더 보기"}</p>
            <Link href="/korean/today34" className={`text-center ${MAIN_BUTTON}`}>{p.started ? "이어서 하기" : "시작하기"}</Link>
          </>
        )}
      </section>

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">글 읽기</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            읽은 글 <b className="text-[var(--ink)]">{READINGS_34.filter((r) => s.reads[r.id]).length}</b> / {READINGS_34.length}
          </span>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {READINGS_34.map((r) => (
            <li key={r.id}>
              <Link href={`/korean/read34/${r.id}`} className="flex h-full flex-col items-center gap-1 break-keep rounded-2xl bg-[var(--surface-soft)] p-3 text-center hover:outline-2 hover:outline-[var(--prime)]">
                <span className="text-3xl" aria-hidden="true">{r.emoji}</span>
                <span className="font-bold text-[var(--ink)]">{r.title}</span>
                <span className="text-xs text-[var(--ink-soft)]">{s.reads[r.id] ? `✅ ${s.reads[r.id][1]} / ${r.questions.length} 한 번에` : r.kind}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">문장 공부</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            해 본 차시 <b className="text-[var(--ink)]">{SENTENCES_34.filter((l) => s.sents[l.no]).length}</b> / {SENTENCES_34.length}
          </span>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SENTENCES_34.map((l) => (
            <li key={l.no}>
              <Link href={`/korean/sent34/${l.no}`} className="flex h-full flex-col items-center gap-1 break-keep rounded-2xl bg-[var(--surface-soft)] p-3 text-center hover:outline-2 hover:outline-[var(--prime)]">
                <span className="text-3xl" aria-hidden="true">{l.emoji}</span>
                <span className="font-bold text-[var(--ink)]">{l.no}. {l.title}</span>
                <span className="text-xs text-[var(--ink-soft)]">{s.sents[l.no] ? `✅ ${s.sents[l.no][1]} / ${l.items.length} 한 번에` : "5분쯤"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`flex flex-col gap-3 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">문단 쓰기</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            모은 글 <b className="text-[var(--ink)]">{paras.length}</b>
          </span>
        </div>
        {paras[0] && <p className="break-keep break-words rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-lg font-semibold text-[var(--ink)]">{paras[0].parts.join(" ").trim() || "📒 공책에 썼어요"}</p>}
        <Link href="/korean/write34" className={`text-center ${SUB_BUTTON}`}>{paras[0]?.day === dayNumber() ? "📒 내 글 모음 보기" : "✍️ 세 문장으로 문단 쓰기"}</Link>
      </section>

      <section className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">낱말장</h2>
          <span className="text-sm text-[var(--ink-soft)]">
            배운 낱말 <b className="text-[var(--ink)]">{states.length}</b> / {WORDS_34.length} · 익힌 낱말 <b className="text-[var(--prime)]">{states.filter((w) => w[0] === MASTERED).length}</b>
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {UNITS_34.map((u) => {
            const learned = u.words.filter((w) => s.words[w.id]);
            // 한자 묶음은 배운 글자를 초등한자에서 쓸 수 있게 잇는다.
            const hanja = [...new Set(learned.map((w) => w.mate ?? "").join("").match(/\p{Script=Han}/gu) ?? [])].join("");
            return (
              <details key={u.unit} className="rounded-2xl bg-[var(--surface-soft)] px-4">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 break-keep font-bold text-[var(--ink)]">
                  <span>{u.unit}. {u.title}</span>
                  <span className="shrink-0 text-sm font-normal text-[var(--ink-soft)]">
                    {learned.length === u.words.length ? "✅ " : ""}
                    {learned.length} / {u.words.length}
                  </span>
                </summary>
                {learned.length === 0 ? (
                  <p className="pb-4 text-sm text-[var(--ink-soft)]">아직 배운 낱말이 없어요.</p>
                ) : (
                  <ul className="flex flex-col gap-2 pb-4">
                    {learned.map((w) => (
                      <li key={w.id}>
                        <button type="button" onClick={() => sayKorean([w.word, plain34(w.guess)])} className="w-full break-keep rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left hover:border-[var(--prime)]">
                          <span className="text-lg font-bold text-[var(--ink)]">🔊 {w.word}</span>
                          <span className="block text-sm text-[var(--ink-soft)]">{w.meaning}</span>
                          {w.mate && <span className="block text-sm text-[var(--ink-soft)]">{u.mateName}: {w.mate}</span>}
                        </button>
                      </li>
                    ))}
                    {hanja && (
                      <li>
                        <Link href={`/hanja/learn${studyQuery(hanja)}`} className={`block text-center ${SUB_BUTTON}`}>🖌️ 초등한자에서 {[...hanja].join(", ")} 써 보기</Link>
                      </li>
                    )}
                  </ul>
                )}
              </details>
            );
          })}
        </div>
        <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">배운 낱말은 1일, 3일, 7일, 14일 뒤에 다시 나와요. 끝까지 맞히면 익힌 낱말이 돼요.</p>
      </section>
    </div>
  );
}
