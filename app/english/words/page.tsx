import { EnglishWordBook } from "@/components/english/EnglishWordBook";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

export default function EnglishWordsPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="어린이 영어" back={{ href: "/english", label: "영어 홈" }} title="단어장" lede="그림을 누르면 영어로 읽어 줘요." />
      <EnglishWordBook />
    </TutorPage>
  );
}
