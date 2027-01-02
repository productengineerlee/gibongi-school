"use client";

import type { BaseRead } from "@/content/korean/base";
import { jamoName } from "@/content/korean/play";
import { joinSyllable, splitSyllable, type Parts } from "@/lib/korean/jamo";
import { sayKorean } from "@/lib/korean/voice";

const PICK = "rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] font-bold text-[var(--ink)] hover:border-[var(--prime)] disabled:opacity-30";

/** 들은 글자 고르기 */
export function SyllableChoices({ options, wrong = [], onPick }: { options: string[]; wrong?: string[]; onPick: (c: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {options.map((o) => (
        <button key={o} type="button" disabled={wrong.includes(o)} onClick={() => onPick(o)} className={`min-h-20 text-5xl ${PICK}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

/** 낱말을 읽고 그림 고르기. 그림 이름을 읽어 주면 답이 드러나므로 번호로 부른다 */
export function PictureChoices({ options, wrong = [], onPick }: { options: BaseRead[]; wrong?: string[]; onPick: (word: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {options.map((o, i) => (
        <button key={o.word} type="button" aria-label={`그림 ${i + 1}`} disabled={wrong.includes(o.word)} onClick={() => onPick(o.word)} className={`min-h-24 text-6xl ${PICK}`}>
          {o.emoji}
        </button>
      ))}
    </div>
  );
}

const SLOTS = ["첫소리", "모음", "받침"];

/** 글자를 이루는 조각: ㄱ + ㅏ + ㅇ. 조각마다 이름(기역, 아, 이응)이 있고 누르면 읽어 준다 */
export function JamoRow({ syllable }: { syllable: string }) {
  const parts = splitSyllable(syllable).filter(Boolean);
  return (
    <div className="flex items-center justify-center gap-2 text-3xl font-bold text-[var(--ink)]">
      {parts.map((p, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <span className="text-xl text-[var(--ink-soft)]">+</span>}
          <button type="button" aria-label={`${jamoName(p) ?? p} 이름 듣기`} onClick={() => sayKorean([jamoName(p) ?? p])} className="flex min-w-16 flex-col items-center rounded-xl bg-[var(--prime-tint)] px-3 py-2 hover:outline-2 hover:outline-[var(--prime)]">
            {p}
            <span className="text-sm font-semibold text-[var(--ink-soft)]">{jamoName(p)}</span>
          </button>
        </span>
      ))}
    </div>
  );
}

/** 첫소리·모음·받침을 하나씩 골라 글자를 만든다. 고를 것이 하나뿐인 자리는 미리 놓아 둔다 */
export function SyllableMaker({ choices, picked, onPick }: { choices: string[][]; picked: string[]; onPick: (slot: number, jamo: string) => void }) {
  const ready = picked.every(Boolean);
  return (
    <div className="flex flex-col gap-4">
      <p aria-live="polite" className={`mx-auto flex h-28 w-28 items-center justify-center whitespace-nowrap rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-soft)] font-bold text-[var(--ink)] ${ready ? "text-6xl" : "text-3xl"}`}>
        {ready ? joinSyllable([picked[0], picked[1], picked[2] ?? ""] as Parts) : picked.join("")}
      </p>
      {choices.map((row, slot) => (
        <div key={slot} role="group" aria-label={SLOTS[slot]} className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-sm text-[var(--ink-soft)]">{SLOTS[slot]}</span>
          <div className="flex flex-wrap gap-2">
            {row.map((j) => (
              <button
                key={j}
                type="button"
                aria-pressed={picked[slot] === j}
                onClick={() => onPick(slot, j)}
                className={`min-h-14 min-w-14 rounded-2xl border-2 text-2xl font-bold text-[var(--ink)] ${picked[slot] === j ? "border-[var(--prime)] bg-[var(--prime-tint)]" : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)]"}`}
              >
                {j}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
