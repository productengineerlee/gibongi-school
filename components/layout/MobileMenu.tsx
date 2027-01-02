"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isHere, type NavSubject } from "./SubjectLinks";

const ICONS: Record<string, string> = {
  "math-basic": "📐",
  tutor: "🧑‍🏫",
  ox: "⭕",
  sokdam: "💬",
  korean: "📖",
  math: "🔢",
  science: "🔬",
  english: "🔤",
  hanja: "✍️",
  attend: "📅",
};

/** 좁은 화면의 메뉴: 단추에 지금 과목을 보여 주고, 누르면 모든 과목을 한눈에 펼친다. */
export function MobileMenu({ subjects }: { subjects: NavSubject[] }) {
  const pathname = usePathname();
  // 연 화면의 주소를 기억해서, 다른 화면으로 가면 저절로 닫힌다
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const button = useRef<HTMLButtonElement>(null);
  const now = subjects.find((s) => isHere(pathname, s.slug));
  const close = () => setOpenAt(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="order-3 min-[960px]:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={`${open ? "메뉴 닫기" : "메뉴 열기"}${now ? `, 지금 ${now.name}` : ""}`}
        onClick={() => setOpenAt(open ? null : pathname)}
        className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--prime-tint)] px-4 text-[15px] font-bold text-[var(--prime)]"
      >
        {now?.name ?? "메뉴"}
        <svg viewBox="0 0 12 12" aria-hidden="true" className={`size-3 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full h-dvh">
          <button type="button" tabIndex={-1} aria-label="메뉴 닫기" onClick={close} className="absolute inset-0 bg-black/40" />
          <ul className="relative grid max-h-[calc(100dvh-4rem)] grid-cols-3 gap-2 overflow-y-auto border-b border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:grid-cols-5">
            {subjects.map((s) => {
              const here = s.slug === now?.slug;
              return (
                <li key={s.slug}>
                  <Link
                    href={`/${s.slug}`}
                    aria-current={here ? "page" : undefined}
                    onClick={close}
                    className={`flex h-[76px] flex-col items-center justify-center gap-1 rounded-2xl border-2 text-[15px] font-bold active:scale-[0.97] ${
                      here ? "border-[var(--prime)] bg-[var(--prime-tint)] text-[var(--prime)]" : "border-transparent bg-[var(--surface-soft)] text-[var(--ink)]"
                    }`}
                  >
                    <span aria-hidden="true" className="text-2xl leading-none">
                      {ICONS[s.slug] ?? "📚"}
                    </span>
                    {s.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
