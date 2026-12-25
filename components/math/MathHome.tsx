"use client";

import Link from "next/link";
import { GRADES, MATH_UNITS, findUnit, unitLabel, unitsOf, type UnitMeta } from "@/content/math/curriculum";
import { doneCount, testId, useStars, type Stars } from "@/lib/math/progress";

export const StarRow = ({ n }: { n: number }) => (
  <span aria-label={n ? `별 ${n}개` : "아직 안 했어요"} className="shrink-0 text-sm tracking-tight">
    {"⭐".repeat(n)}
    <span className="opacity-20 grayscale">{"⭐".repeat(3 - n)}</span>
  </span>
);

function UnitCard({ u, stars }: { u: UnitMeta; stars: Stars }) {
  const done = doneCount(stars, u);
  return (
    <Link href={`/math/${u.id}`} className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] hover:border-[var(--prime)]">
      <span className="flex items-start gap-2.5">
        <span className="text-2xl" aria-hidden="true">
          {u.emoji}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-xs font-bold text-[var(--ink-faint)]">{u.no}단원</span>
          <span className="break-keep text-[17px] font-bold leading-snug text-[var(--ink)]">{u.title}</span>
        </span>
      </span>
      <span className="mt-auto flex items-center gap-2">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-soft)]">
          <span className="block h-full rounded-full bg-[var(--prime)]" style={{ width: `${(done / u.lessons.length) * 100}%` }} />
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          {done}/{u.lessons.length}
        </span>
        {!!stars[testId(u.id)] && <span aria-label="단원 마무리를 했어요">🏅</span>}
      </span>
    </Link>
  );
}

/** 초등수학 홈: 학년을 고르고 학기별 단원을 본다 */
export function MathHome({ grade }: { grade: number }) {
  const stars = useStars();
  const all = MATH_UNITS.filter((u) => u.grade === grade);
  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="학년" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {GRADES.map((g) => (
          <Link key={g} href={`/math?grade=${g}`} scroll={false} aria-current={g === grade ? "page" : undefined} className={`rounded-2xl border-2 py-3 text-center font-display text-lg font-bold ${g === grade ? "border-[var(--prime)] bg-[var(--prime)] text-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--prime)]"}`}>
            {g}학년
          </Link>
        ))}
      </nav>
      {[1, 2].map((term) => (
        <section key={term} className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {grade}학년 {term}학기
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {unitsOf(grade, term).map((u) => (
              <UnitCard key={u.id} u={u} stars={stars} />
            ))}
          </div>
        </section>
      ))}
      <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
        {grade}학년 차시 {all.reduce((s, u) => s + u.lessons.length, 0)}개 중 {all.reduce((s, u) => s + doneCount(stars, u), 0)}개를 했어요. 진도는 이 기기에만 저장돼요. 교과서 출판사에 따라 단원 순서가 조금 다를 수 있어요.
      </p>
    </div>
  );
}

/** 단원 화면: 차시 목록과 단원 마무리 */
export function UnitView({ unitId }: { unitId: string }) {
  const stars = useStars();
  const u = findUnit(unitId)!;
  return (
    <div className="flex flex-col gap-6">
      {u.before.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--composite-tint)] p-4 text-sm text-[var(--ink)]">
          <span className="font-bold">어려우면 먼저 볼 단원</span>
          {u.before.map((id) => {
            const b = findUnit(id)!;
            return (
              <Link key={id} href={`/math/${id}`} className="rounded-full bg-[var(--surface)] px-3 py-1.5 font-bold text-[var(--composite)] hover:underline">
                {unitLabel(b)} {b.title}
              </Link>
            );
          })}
        </div>
      )}
      <ol className="flex flex-col gap-3">
        {u.lessons.map((l, i) => (
          <li key={l.id}>
            <Link href={`/math/${u.id}/${l.id}`} className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] hover:border-[var(--prime)]">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${stars[l.id] ? "bg-[var(--prime)] text-[var(--surface)]" : "bg-[var(--surface-soft)] text-[var(--ink-soft)]"}`}>{i + 1}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="break-keep text-[17px] font-bold text-[var(--ink)]">{l.title}</span>
                <span className="break-keep text-sm text-[var(--ink-soft)]">{l.goal}</span>
              </span>
              <StarRow n={stars[l.id] ?? 0} />
            </Link>
          </li>
        ))}
      </ol>
      <Link href={`/math/${u.id}/test`} className="flex items-center gap-4 rounded-2xl border-2 border-[var(--composite)] bg-[var(--composite-tint)] p-4">
        <span className="text-3xl" aria-hidden="true">
          🏅
        </span>
        <span className="flex flex-1 flex-col">
          <span className="text-[17px] font-bold text-[var(--ink)]">단원 마무리</span>
          <span className="text-sm text-[var(--ink-soft)]">배운 것을 모두 섞어 12문제를 풀어요.</span>
        </span>
        <StarRow n={stars[testId(u.id)] ?? 0} />
      </Link>
    </div>
  );
}
