import { EnglishSession } from "@/components/english/EnglishSession";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function EnglishTodayPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="어린이 영어" back={{ href: "/english", label: "영어 홈" }} title="오늘의 학습" />
      <EnglishSession />
    </TutorPage>
  );
}
