import Link from "next/link";
import { CARD_WORDS, WORDS } from "@/content/math/words";
import { levelOf } from "@/lib/hanja/levels";

const chip = "flex flex-col items-center rounded-xl border px-3 py-1.5";

/** 낱말 풀이 칸: 카드에 나온 용어의 한자·영어 뿌리. 8급 한자는 눌러서 어린이 한자에서 배운다. */
export function WordNote({ lessonId, title }: { lessonId: string; title: string }) {
  const words = CARD_WORDS[lessonId]?.[title];
  if (!words) return null;
  return (
    <aside aria-label="낱말 풀이" className="flex flex-col gap-4 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-4">
      <h3 className="text-sm font-bold text-[var(--ink-soft)]">🔎 낱말 풀이</h3>
      {words.map((name) => {
        const w = WORDS[name];
        return (
          <div key={name} className="flex flex-col gap-2">
            <p className="flex items-center gap-2 font-bold text-[var(--ink)]">
              {name}
              <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--ink-soft)]">{w.kind}</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {w.parts.map(([root, gloss], i) => {
                const inside = (
                  <>
                    <span className={w.kind === "한자" ? "font-display text-2xl leading-tight text-[var(--ink)]" : "text-lg font-bold text-[var(--ink)]"}>{root}</span>
                    <span className="text-xs text-[var(--ink-soft)]">{gloss}</span>
                  </>
                );
                return (
                  <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-[var(--ink-faint)]">+</span>}
                    {levelOf(root) === "8급" ? (
                      <Link href={`/hanja/learn?c=${encodeURIComponent(root)}`} aria-label={`${gloss} 한자 배우러 가기`} className={`${chip} border-[#E2B53A]`}>
                        {inside}
                        <span className="text-[11px] font-bold text-[var(--composite)] underline">배우기</span>
                      </Link>
                    ) : (
                      <span className={`${chip} border-[var(--border)]`}>{inside}</span>
                    )}
                  </span>
                );
              })}
            </div>
            <p className="break-keep text-[15px] leading-relaxed text-[var(--ink-soft)]">{w.mean}</p>
          </div>
        );
      })}
    </aside>
  );
}
