import { LearnSync } from "@/components/learn/LearnSync";

export const metadata = { title: "초등수학 · 기본기 학교" };

export default function MathLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="break-keep">
      <LearnSync />
      {children}
    </div>
  );
}
