import { SoundBook } from "@/components/english/SoundBook";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function EnglishSoundsPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="어린이 영어" back={{ href: "/english", label: "영어 홈" }} title="소리책" lede="글자마다 어떤 소리가 나는지 듣고, 소리를 이어 단어를 읽어요." />
      <SoundBook />
    </TutorPage>
  );
}
