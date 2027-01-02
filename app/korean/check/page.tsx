import { StartCheck } from "@/components/korean/StartCheck";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function KoreanCheckPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="시작 단계 찾기" />
      <StartCheck />
    </TutorPage>
  );
}
