import Link from "next/link";
import { visibleSubjects } from "@/lib/content/subjects";
import { SubjectLinks } from "./SubjectLinks";

/**
 * 상단 메뉴.
 * - 넓은 화면: [기본기 학교] [과목들…] [내 점수] 한 줄
 * - 휴대폰: 첫 줄에 [기본기 학교 … 내 점수], 둘째 줄에 과목을 가로로 밀어서 보는 한 줄
 */
export function TopNav() {
  return (
    <nav className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-[900px] flex-wrap items-center gap-x-5 gap-y-1 px-4 pt-2.5 pb-1.5 sm:flex-nowrap sm:px-6 sm:py-3">
        <Link href="/" className="font-display shrink-0 whitespace-nowrap text-[15px] font-bold text-[var(--ink)]">
          기본기 학교
        </Link>
        <Link
          href="/me"
          className="order-2 ml-auto shrink-0 whitespace-nowrap text-sm text-[var(--ink-faint)] hover:text-[var(--prime)] sm:order-3"
        >
          내 점수
        </Link>
        <SubjectLinks subjects={visibleSubjects.map((s) => ({ slug: s.slug, name: s.name }))} />
      </div>
    </nav>
  );
}
