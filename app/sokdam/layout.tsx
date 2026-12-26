import { LearnSync } from "@/components/learn/LearnSync";

export const metadata = { title: "속담 · 기본기 학교" };

export default function SokdamLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LearnSync />
      {children}
    </>
  );
}
