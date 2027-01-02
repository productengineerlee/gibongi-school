import Link from "next/link";
import { GRADES, type GradeChoice, type UnitKind } from "@/lib/hanja/grade8";
import { extraLevel } from "@/lib/hanja/levels";
import { useGrade, type Progress } from "@/lib/hanja/store";

/** 비고: 8급 / 7급Ⅱ / 7급 / 아빠 추천 */
export function UnitBadge({ kind }: { kind: UnitKind }) {
  const grade = GRADES.find((g) => g.kind === kind);
  return grade ? (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${kind === "grade8" ? "bg-[#E3F4EA] text-[#1F6B48]" : "bg-[#E4E0FA] text-[#4B3A9B]"}`}>{grade.name}</span>
  ) : (
    <span className="rounded-full bg-[#FFE9D6] px-2 py-0.5 text-[11px] font-bold text-[#A0521A]">⭐ 아빠 추천</span>
  );
}

/** 8급이 아닌 글자에 붙이는 급수 표기 (예: 6급Ⅱ). 8급이면 아무것도 보이지 않는다. */
export function LevelTag({ char, className = "" }: { char: string; className?: string }) {
  const level = extraLevel(char);
  return level ? <span className={`whitespace-nowrap rounded-full bg-[#E4E0FA] px-1.5 py-0.5 font-sans text-[10px] font-bold leading-none text-[#4B3A9B] ${className}`}>{level}</span> : null;
}

const CHOICES = [{ kind: "all", name: "차례로" }, ...GRADES] as { kind: GradeChoice; name: string }[];

/** 공부할 급수 고르기. 첫 화면과 학습 지도가 같은 것을 쓴다. */
export function GradePicker() {
  const [grade, setGrade] = useGrade();
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="공부할 급수">
      <span className="text-sm font-bold text-[var(--ink-soft)]">급수</span>
      {CHOICES.map((c) => (
        <button
          key={c.kind}
          type="button"
          onClick={() => setGrade(c.kind)}
          aria-pressed={grade === c.kind}
          className={`rounded-full border-2 px-3.5 py-1.5 text-sm font-bold ${grade === c.kind ? "border-[#E2B53A] bg-[#FFF5D6] text-[#5B4A1A]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]"}`}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}

/** 지금 배우는 급수: 아직 다 따라 쓰지 않은 첫 급수. 모두 마쳤으면 마지막 급수. */
export const currentGrade = (progress: Progress): UnitKind => (GRADES.find((g) => [...g.chars].some((c) => !progress.learned.includes(c))) ?? GRADES[GRADES.length - 1]).kind;

/** 급수별 50자 진도. 모두 퀴즈에서 한 번에 맞히면 "급수 가능". */
export function GradeProgress({ kind, progress, link = true }: { kind: UnitKind; progress: Progress; link?: boolean }) {
  const grade = GRADES.find((g) => g.kind === kind);
  if (!grade) return null;
  const { name, chars } = grade;
  const total = chars.size;
  const learned = progress.learned.filter((c) => chars.has(c)).length;
  const known = progress.known.filter((c) => chars.has(c)).length;
  const ok = known >= total;
  return (
    <section className={`flex flex-col gap-2 rounded-2xl border-2 p-4 ${ok ? "border-[#E2B53A] bg-[#FFF5D6]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={`font-bold ${ok ? "text-[#5B4A1A]" : "text-[var(--ink)]"}`}>{ok ? `🏅 ${name} 급수 가능!` : `${name} ${total}자 모험`}</h2>
        {link && (
          <Link href="/hanja/map" className="text-sm font-bold text-[#2F8F64]">
            학습 지도 ›
          </Link>
        )}
      </div>
      <Bar label="따라 쓰기" value={learned} total={total} color="#2F8F64" />
      <Bar label="퀴즈로 확인" value={known} total={total} color="#E2B53A" />
      {!ok && <p className="text-xs text-[var(--ink-faint)]">{total}자를 모두 퀴즈에서 한 번에 맞히면 &lsquo;{name} 급수 가능&rsquo; 배지를 받아요.</p>}
    </section>
  );
}

function Bar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  return (
    <div className="flex items-center gap-2 text-xs text-[var(--ink-soft)]">
      <span className="w-16 shrink-0">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
        <div className="h-full rounded-full transition-all" style={{ width: `${(value / total) * 100}%`, background: color }} />
      </div>
      <span className="font-mono-num w-12 shrink-0 text-right">
        {value}/{total}
      </span>
    </div>
  );
}
