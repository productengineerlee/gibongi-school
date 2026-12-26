import { LearnBar } from "@/components/learn/LearnBar";
import { SokdamHome } from "@/components/sokdam/SokdamHome";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 속담: 레벨과 주제를 골라 카드로 배우고 퀴즈를 푼다. 로그인하면 진도가 계정에 연동된다. */
export default function SokdamPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="속담" title="속담 배우기" lede="주제를 골라 속담 카드를 한 장씩 넘겨 보고, 다 배우면 퀴즈로 확인해요." />
      <LearnBar />
      <SokdamHome />
    </TutorPage>
  );
}
