import { LearnSync } from "@/components/learn/LearnSync";

export const metadata = { title: "초등국어 · 기본기 학교" };

export default function KoreanLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LearnSync />
      {children}
    </>
  );
}
