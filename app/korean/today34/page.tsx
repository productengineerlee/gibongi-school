import { Session34 } from "@/components/korean/Session34";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function KoreanToday34Page() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="오늘의 공부" />
      <Session34 />
    </TutorPage>
  );
}
