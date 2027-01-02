import { KoreanSession } from "@/components/korean/KoreanSession";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function KoreanTodayPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="오늘의 공부" />
      <KoreanSession />
    </TutorPage>
  );
}
