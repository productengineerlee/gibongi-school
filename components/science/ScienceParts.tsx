"use client";

import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { ScienceLesson } from "@/content/science/types";
import type { Thought } from "@/lib/science/think";

/** 처음 생각과 나중 생각을 나란히 */
export function TwoThoughts({ before, after }: { before: Thought; after: Thought }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {([["🌱 처음 생각", before], ["🌳 나중 생각", after]] as const).map(([name, t]) => (
        <div key={name} className="flex flex-col gap-1 rounded-2xl bg-[var(--surface-soft)] p-4">
          <span className="text-sm font-bold text-[var(--ink-soft)]">{name} · {t.how === 1 ? "말했어요" : "골랐어요"}</span>
          <p className="break-keep break-words text-[17px] leading-relaxed text-[var(--ink)]">{t.text}</p>
        </div>
      ))}
    </div>
  );
}

/** 부모에게 한 번 묻는 마이크 안내 */
export function MicAsk({ onChoose }: { onChoose: (on: boolean) => void }) {
  return (
    <div className={`flex flex-col gap-4 break-keep ${CARD}`}>
      <h2 className="font-display text-xl font-bold text-[var(--ink)]">부모님께 여쭤봐요 🎤</h2>
      <p className="leading-relaxed text-[var(--ink-soft)]">
        아이가 자기 생각을 말하면 글자로 바꿔 적어요. 녹음은 하지 않고 글자만 남겨요. 다만 말을 알아듣는 기능은 브라우저에 따라 목소리가 브라우저 회사(구글, 애플 등)의 서버에서 글자로 바뀔 수 있어요.
      </p>
      <p className="text-sm text-[var(--ink-soft)]">마이크 없이 생각을 골라도 똑같이 배울 수 있고, 초등과학 첫 화면에서 언제든 바꿀 수 있어요.</p>
      <button type="button" onClick={() => onChoose(true)} className={MAIN_BUTTON}>부모님이 동의해요 · 마이크 켜기</button>
      <button type="button" onClick={() => onChoose(false)} className={SUB_BUTTON}>마이크 없이 하기</button>
    </div>
  );
}

export function HomeTry({ home }: { home: ScienceLesson["home"] }) {
  return (
    <section className={`flex flex-col gap-3 ${CARD}`}>
      <h2 className="font-display text-xl font-bold text-[var(--ink)]">🏠 집에서 해 보기: {home.title}</h2>
      <p className="break-keep text-[var(--ink-soft)]">준비물: {home.need}</p>
      <ol className="flex list-decimal flex-col gap-1.5 break-keep pl-5 leading-relaxed text-[var(--ink)]">
        {home.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="text-sm text-[var(--ink-soft)]">안 해도 괜찮아요. 하고 싶은 날에 해요.</p>
    </section>
  );
}
