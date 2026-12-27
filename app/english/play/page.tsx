import { EnglishPlayRoom } from "@/components/english/EnglishPlayRoom";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function EnglishPlayPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="어린이 영어" back={{ href: "/english", label: "영어 홈" }} title="놀이방" lede="배운 단어로 게임을 하고 별을 모아요." />
      <EnglishPlayRoom />
    </TutorPage>
  );
}
