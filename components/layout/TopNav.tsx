import Link from "next/link";
import { visibleSubjects } from "@/lib/content/subjects";
import { MobileMenu } from "./MobileMenu";
import { SubjectLinks } from "./SubjectLinks";
import { AuthLinks } from "./AuthLinks";

const SUBJECTS = [...visibleSubjects.map((s) => ({ slug: s.slug, name: s.name })), { slug: "attend", name: "출석부" }];

/**
 * 상단 메뉴 한 줄.
 * - 넓은 화면: [기본기 학교] [과목들… 출석부] [로그인 · 회원가입 | 내 점수 · 로그아웃]
 * - 휴대폰·태블릿: [기본기 학교 … 로그인 · 회원가입 | 내 점수] [지금 과목 ▾]. 누르면 과목이 모두 펼쳐진다
 */
export function TopNav() {
  return (
    <nav className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-page items-center gap-x-3 px-4 py-2 sm:gap-x-5 sm:px-6 min-[960px]:py-3">
        <Link href="/" className="font-display shrink-0 whitespace-nowrap text-[15px] font-bold text-[var(--ink)]">
          기본기 학교
        </Link>
        <AuthLinks />
        <SubjectLinks subjects={SUBJECTS} />
        <MobileMenu subjects={SUBJECTS} />
      </div>
    </nav>
  );
}
