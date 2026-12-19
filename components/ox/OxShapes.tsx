import type { OxChoice } from "@/lib/ox/game";

/** O, X, 세모를 같은 칸 크기·같은 굵기로 그린다 (세모만 작아 보이지 않게) */
export const OX_COLOR: Record<OxChoice, { stroke: string; tint: string; label: string }> = {
  O: { stroke: "#2F7FD8", tint: "rgba(47,127,216,0.14)", label: "맞다" },
  X: { stroke: "#E0483F", tint: "rgba(224,72,63,0.14)", label: "틀리다" },
  T: { stroke: "#E8930C", tint: "rgba(232,147,12,0.16)", label: "맞을 수도 틀릴 수도" },
};

export function OxShape({ kind, size = 64 }: { kind: OxChoice; size?: number }) {
  const c = OX_COLOR[kind].stroke;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {kind === "O" && <circle cx="32" cy="32" r="23" fill="none" stroke={c} strokeWidth="8.5" />}
      {kind === "X" && <path d="M12 12L52 52M52 12L12 52" stroke={c} strokeWidth="8.5" strokeLinecap="round" />}
      {kind === "T" && <path d="M32 7L58 54H6Z" fill="none" stroke={c} strokeWidth="8.5" strokeLinejoin="round" />}
    </svg>
  );
}
