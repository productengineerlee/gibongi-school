import { WriteRoom } from "@/components/korean/WriteRoom";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function KoreanWritePage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="한 줄 쓰기" />
      <WriteRoom />
    </TutorPage>
  );
}
