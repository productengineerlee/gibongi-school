import { LearnSync } from "@/components/learn/LearnSync";

export const metadata = { title: "초등과학 · 기본기 학교" };

export default function ScienceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LearnSync />
      {children}
    </>
  );
}
