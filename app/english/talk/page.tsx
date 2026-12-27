import { EnglishTalk } from "@/components/english/EnglishTalk";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function EnglishTalkPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="어린이 영어" back={{ href: "/english", label: "영어 홈" }} title="AI 영어 친구" />
      <EnglishTalk />
    </TutorPage>
  );
}
