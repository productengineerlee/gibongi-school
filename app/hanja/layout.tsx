import type { ReactNode } from "react";
import Link from "next/link";
import { LearnSync } from "@/components/learn/LearnSync";
import { HanjaTabs } from "@/components/hanja/HanjaTabs";

export const metadata = { title: "어린이 한자 · 기본기 학교" };

export default function HanjaLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-page flex-col gap-4 px-4 sm:px-6 pb-20 pt-5 sm:gap-6 sm:pt-8">
      <header className="flex items-baseline justify-between">
        <Link href="/hanja" className="font-display text-2xl font-bold text-[var(--ink)]">
          어린이 한자
        </Link>
        <span className="text-xs text-[var(--ink-faint)]">튜터 자룡이와 함께</span>
      </header>
      <LearnSync />
      <HanjaTabs />
      {children}
      <footer className="pt-6 text-center text-[11px] leading-relaxed text-[var(--ink-faint)]">
        획순 데이터: Make Me a Hanzi / hanzi-writer-data (Arphic Public License)
      </footer>
    </div>
  );
}
