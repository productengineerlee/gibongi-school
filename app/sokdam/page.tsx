import { SokdamHome } from "@/components/sokdam/SokdamHome";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 속담: 레벨과 주제를 골라 카드로 배우고 퀴즈를 푼다. 진도는 이 기기에만 저장한다. */
export default function SokdamPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="속담" title="속담 배우기" lede="주제를 골라 속담 카드를 한 장씩 넘겨 보고, 다 배우면 퀴즈로 확인해요." />
      <SokdamHome />
    </TutorPage>
  );
}
