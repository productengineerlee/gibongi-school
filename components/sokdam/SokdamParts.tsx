import { chosung } from "@/content/sokdam";

/**
 * 속담 한 줄. [빈칸]은 책처럼 빨간 동그라미 안에 초성으로 보여 주고,
 * reveal 이면 정답 낱말을 색으로 보여 준다.
 */
export function ProverbLine({ text, reveal, size = "lg" }: { text: string; reveal: boolean; size?: "lg" | "md" }) {
  const parts = text.split(/(\[[^\]]+\])/g).filter(Boolean);
  const cls = size === "lg" ? "text-[clamp(22px,5.2vw,30px)]" : "text-[19px]";
  const dot = size === "lg" ? "h-9 w-9 text-[18px]" : "h-7 w-7 text-[15px]";
  return (
    <p className={`font-display font-bold leading-[1.6] text-[var(--ink)] ${cls}`}>
      {parts.map((p, i) => {
        if (!p.startsWith("[")) return <span key={i}>{p}</span>;
        const word = p.slice(1, -1);
        if (reveal) {
          return (
            <span key={i} className="rounded-md bg-[rgba(224,72,63,0.12)] px-1 text-[#D03B32]">
              {word}
            </span>
          );
        }
        return (
          <span key={i} className="mx-0.5 inline-flex items-center gap-1 align-middle">
            {chosung(word).map((c, j) =>
              c === " " ? (
                <span key={j} className="w-1" />
              ) : (
                <span key={j} className={`inline-flex items-center justify-center rounded-full bg-[#E0483F] font-bold text-white ${dot}`}>
                  {c}
                </span>
              ),
            )}
          </span>
        );
      })}
    </p>
  );
}

export function SpeakButton({ onClick, label = "🔊 읽어 주기" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink-soft)] hover:border-[var(--prime)]">
      {label}
    </button>
  );
}
