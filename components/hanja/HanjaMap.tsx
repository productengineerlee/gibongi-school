"use client";

import Link from "next/link";
import { Fragment } from "react";
import { GRADE7B_UNITS, GRADE7_UNITS, GRADES, RULES, type Unit, type UnitKind } from "@/lib/hanja/grade8";
import { inGrade, nextChars, usePath, type LearningPath } from "@/lib/hanja/path";
import { studyQuery } from "@/lib/hanja/sets";
import { useGrade, useMounted, useProgress, type Progress } from "@/lib/hanja/store";
import { GradePicker, GradeProgress, LevelTag, UnitBadge } from "./Badges";
import { Loading } from "./Tutor";

/** 급수가 바뀌는 묶음 앞에는 그 급수의 진도를 보여 준다. (8급 진도는 맨 위에 있다) */
const GRADE_START = new Map<string, UnitKind>([GRADE7B_UNITS[0], GRADE7_UNITS[0]].map((u) => [u.id, u.kind]));

/** 학습 지도: 필순 7원칙(선택) · 8급 묶음 · 7급Ⅱ 묶음 · 7급 묶음(사이사이 아빠 추천) 순서로 보여 준다. 급수를 고르면 그 급수만 보여 준다. */
export function HanjaMap() {
  const mounted = useMounted();
  const { path, ready } = usePath();
  const progress = useProgress();
  if (!mounted || !ready) return <Loading />;
  return <MapView path={path} progress={progress} />;
}

function MapView({ path, progress }: { path: LearningPath; progress: Progress }) {
  const [grade] = useGrade();
  const scoped = inGrade(path, grade);
  const next = nextChars(scoped, progress, 1)[0];
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-xl font-bold text-[var(--ink)]">학습 지도</h1>
        <p className="text-sm text-[var(--ink-soft)]">위에서부터 차례로 배워요. 비슷한 것끼리 한 묶음이라 함께 익히면 쉬워요.</p>
      </div>

      <GradePicker />

      <GradeProgress kind={grade === "all" ? "grade8" : grade} progress={progress} link={false} />

      <div className="flex flex-wrap gap-3 text-xs text-[var(--ink-soft)]">
        <Legend cls="border-[#2F8F64] bg-[#2F8F64] text-white" text="퀴즈로 확인" />
        <Legend cls="border-[#2F8F64] bg-[#E3F4EA] text-[#1F6B48]" text="따라 쓰기 완료" />
        <Legend cls="border-[#E2B53A] bg-[#FFF5D6] text-[#1C2A3A]" text="다음에 배울 한자" />
        <Legend cls="border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]" text="아직" />
      </div>

      <ol className="flex flex-col gap-3">
        <li className="flex flex-col gap-3 rounded-2xl border-2 border-[#2BA3AE] bg-[#7FD8E0]/10 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg">✍️</span>
            <b className="text-[var(--ink)]">필순 7원칙</b>
            <span className="rounded-full bg-[#2BA3AE]/15 px-2 py-0.5 text-[11px] font-bold text-[#1E7A83]">선택</span>
            <span className="font-mono-num ml-auto text-xs text-[var(--ink-soft)]">
              {progress.rules.length}/{RULES.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {RULES.map((r, i) => (
              <Link
                key={r.char}
                href={`/hanja/rules?i=${i}`}
                title={r.title}
                className={`font-display relative flex h-11 w-11 items-center justify-center rounded-xl border-2 text-2xl ${progress.rules.includes(i) ? "border-[#2F8F64] bg-[#E3F4EA] text-[#1F6B48]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]"}`}
              >
                {r.char}
                <LevelTag char={r.char} className="absolute -bottom-2 left-1/2 -translate-x-1/2" />
              </Link>
            ))}
          </div>
        </li>
        {scoped.units.map((u) => {
          const start = grade === "all" && GRADE_START.get(u.id);
          return (
            <Fragment key={u.id}>
              {start && (
                <li className="mt-5">
                  <GradeProgress kind={start} progress={progress} link={false} />
                </li>
              )}
              <UnitRow unit={u} path={path} progress={progress} next={next} />
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}

function UnitRow({ unit, path, progress, next }: { unit: Unit; path: LearningPath; progress: Progress; next?: string }) {
  const chars = [...unit.chars];
  const learned = chars.filter((c) => progress.learned.includes(c)).length;
  const current = !!next && chars.includes(next);
  const q = studyQuery(unit.chars);
  /** 묶음과 같은 급수는 글자마다 또 적지 않는다 */
  const own = GRADES.find((g) => g.kind === unit.kind)?.chars;
  return (
    <li
      className={`flex flex-col gap-3 rounded-2xl border-2 p-4 ${current ? "border-[#E2B53A] bg-[#E2B53A]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-lg">{unit.emoji}</span>
        <b className="text-[var(--ink)]">{unit.title}</b>
        <UnitBadge kind={unit.kind} />
        {current && <span className="rounded-full bg-[#E2B53A] px-2 py-0.5 text-[11px] font-bold text-[#3D2E05]">지금 여기</span>}
        <span className="font-mono-num ml-auto text-xs text-[var(--ink-soft)]">
          {learned}/{chars.length}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {chars.map((c) => {
          const h = path.lookup(c);
          const known = progress.known.includes(c);
          const done = progress.learned.includes(c);
          return (
            <span
              key={c}
              title={h ? `${h.hun} ${h.eum}` : c}
              className={`font-display relative flex h-11 w-11 items-center justify-center rounded-xl border-2 text-2xl ${
                known
                  ? "border-[#2F8F64] bg-[#2F8F64] text-white"
                  : done
                    ? "border-[#2F8F64] bg-[#E3F4EA] text-[#1F6B48]"
                    : c === next
                      ? "border-[#E2B53A] bg-[#FFF5D6] text-[#1C2A3A]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]"
              }`}
            >
              {c}
              {!own?.has(c) && <LevelTag char={c} className="absolute -bottom-2 left-1/2 -translate-x-1/2" />}
            </span>
          );
        })}
      </div>
      <div className="flex gap-2 text-sm font-bold">
        <Link href={`/hanja/learn${q}`} className="rounded-xl border-2 border-[#2F8F64] px-3 py-1.5 text-[#2F8F64]">
          {learned === chars.length ? "복습하기" : "이 묶음 배우기"}
        </Link>
        <Link href={`/hanja/quiz${q}`} className="rounded-xl border-2 border-[#E2B53A] px-3 py-1.5 text-[#8A6A10]">
          퀴즈
        </Link>
      </div>
    </li>
  );
}

function Legend({ cls, text }: { cls: string; text: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`inline-block h-3.5 w-3.5 rounded border-2 ${cls}`} />
      {text}
    </span>
  );
}
