import { AttendBook } from "@/components/attend/AttendBook";
import { LearnBar } from "@/components/learn/LearnBar";
import { LearnSync } from "@/components/learn/LearnSync";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export const metadata = { title: "자룡이 출석부 · 기본기 학교" };

export default function AttendPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="출석부" back={{ href: "/", label: "첫 화면" }} title="자룡이 출석부" lede="어느 과목이든 공부를 하나 끝내고 오늘 칸을 누르면, 날마다 다른 자룡이가 찍혀요." />
      <LearnSync />
      <LearnBar />
      <AttendBook />
    </TutorPage>
  );
}
