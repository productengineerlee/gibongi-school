import { EnglishTracker } from "@/components/english/EnglishTracker";
import { LearnSync } from "@/components/learn/LearnSync";

export const metadata = { title: "초등영어 · 기본기 학교" };

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LearnSync />
      <EnglishTracker />
      {children}
    </>
  );
}
