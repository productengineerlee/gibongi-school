"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/hanja", label: "오늘 학습", match: (p: string) => p === "/hanja" || p.startsWith("/hanja/learn") || p.startsWith("/hanja/quiz") },
  { href: "/hanja/map", label: "학습 지도", match: (p: string) => p.startsWith("/hanja/map") },
  { href: "/hanja/rules", label: "✍️ 필순 익히기", match: (p: string) => p.startsWith("/hanja/rules") },
];

/** 어린이 한자 안의 메뉴. 관리자 화면에서는 숨긴다. */
export function HanjaTabs() {
  const path = usePathname();
  if (path.startsWith("/hanja/admin")) return null;
  return (
    <nav aria-label="어린이 한자 메뉴" className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--border)]/50 p-1">
      {TABS.map((t) => {
        const on = t.match(path);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`rounded-xl py-2.5 text-center text-sm font-bold ${on ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--ink-soft)]"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
