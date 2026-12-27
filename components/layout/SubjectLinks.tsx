"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** 과목과 출석부 메뉴. 지금 보고 있는 과목을 표시하고, 좁은 화면에서는 가로로 밀어서 본다. */
export function SubjectLinks({ subjects }: { subjects: { slug: string; name: string }[] }) {
  const pathname = usePathname();
  const rowRef = useRef<HTMLDivElement>(null);

  // 지금 과목이 화면 밖에 있으면 보이도록 가로로 옮긴다. 로그인 표시가 늦게 나타나 폭이 줄 때도 다시 맞춘다.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const watch = new ResizeObserver(() => {
      const active = row.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active || row.scrollWidth <= row.clientWidth) return;
      const [r, a] = [row.getBoundingClientRect(), active.getBoundingClientRect()];
      row.scrollLeft += a.left - r.left - (r.width - a.width) / 2;
    });
    watch.observe(row);
    return () => watch.disconnect();
  }, [pathname]);

  return (
    <div ref={rowRef} className="order-3 -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:order-2 sm:mx-0 sm:w-auto sm:gap-4 sm:min-w-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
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
