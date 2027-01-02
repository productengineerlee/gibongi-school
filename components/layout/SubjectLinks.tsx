"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavSubject = { slug: string; name: string };

export const isHere = (pathname: string, slug: string) => pathname === `/${slug}` || pathname.startsWith(`/${slug}/`);

/** 넓은 화면의 과목과 출석부 메뉴. 지금 보고 있는 과목을 표시한다. 좁은 화면은 MobileMenu가 맡는다. */
export function SubjectLinks({ subjects }: { subjects: NavSubject[] }) {
  const pathname = usePathname();
  return (
    <div className="order-2 hidden gap-4 min-[960px]:flex">
      {subjects.map((s) => {
        const active = isHere(pathname, s.slug);
        return (
          <Link
            key={s.slug}
            href={`/${s.slug}`}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap text-sm ${active ? "font-bold text-[var(--prime)]" : "text-[var(--ink-soft)] hover:text-[var(--prime)]"}`}
          >
            {s.name}
          </Link>
        );
      })}
    </div>
  );
}
