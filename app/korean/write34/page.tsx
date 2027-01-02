import { WriteRoom34 } from "@/components/korean/WriteRoom34";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function KoreanWrite34Page() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="문단 쓰기" />
      <WriteRoom34 />
    </TutorPage>
  );
}
