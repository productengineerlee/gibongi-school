"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** 과목 메뉴. 지금 보고 있는 과목을 표시하고, 휴대폰에서는 가로로 밀어서 본다. */
export function SubjectLinks({ subjects }: { subjects: { slug: string; name: string }[] }) {
  const pathname = usePathname();
  const rowRef = useRef<HTMLDivElement>(null);

  // 휴대폰에서 지금 과목이 화면 밖에 있으면 보이도록 가로로 옮긴다.
  useEffect(() => {
    const row = rowRef.current;
    const active = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  return (
    <div ref={rowRef} className="order-3 -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:order-2 sm:mx-0 sm:w-auto sm:gap-4 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {subjects.map((s) => {
        const href = `/${s.slug}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={s.slug}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm sm:rounded-none sm:px-0 sm:py-0 ${
              active ? "font-bold text-[var(--prime)]" : "text-[var(--ink-soft)] hover:text-[var(--prime)]"
            }`}
          >
            {s.name}
          </Link>
        );
      })}
    </div>
  );
}
