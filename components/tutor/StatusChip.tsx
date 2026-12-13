import type { Level, Status } from "@/lib/tutor/diagnosis";

/** 학습목표의 계산·생각 상태 칩 (진단보고서·진도 지도 공용). 꽉 찬 칸 = 확인됨, 점선 = 추정, ? = 미확인 */

export const LEVEL_LABEL: Record<Level, string> = {
  can: "할 수 있어요",
  practicing: "연습 중",
  not_yet: "아직",
};
export const LEVEL_COLOR: Record<Level, string> = {
  can: "#2F9E6E",
  practicing: "#E0A100",
  not_yet: "#D9534F",
};

export function StatusChip({ status, kind }: { status: Status; kind: "계산" | "생각" }) {
  if (status.evidence === "unknown") return <span className="rounded-full border border-dashed border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--ink-faint)]">{kind} ?</span>;
  const color = LEVEL_COLOR[status.level];
  const inferred = status.evidence === "inferred";
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={inferred ? { border: `1.5px dashed ${color}`, color } : { background: color, color: "#fff" }}
      title={inferred ? "추정됨: 더 어려운 문제를 맞혀서 할 수 있다고 봄" : "확인됨: 문제로 직접 확인"}
    >
      {kind} {LEVEL_LABEL[status.level]}
      {inferred ? " (추정)" : ""}
    </span>
  );
}
