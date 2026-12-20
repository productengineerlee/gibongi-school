import { SokdamQuiz } from "@/components/sokdam/SokdamQuiz";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 종합퀴즈: 배운 주제를 모두 섞어 낸다. */
export default function SokdamMixQuizPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="속담" back={{ href: "/sokdam", label: "속담 홈" }} title="🎲 종합퀴즈" lede="배운 주제의 속담을 모두 섞어서 내요." />
      <SokdamQuiz />
    </TutorPage>
  );
}
