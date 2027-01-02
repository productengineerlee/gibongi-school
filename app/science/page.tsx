import { LearnBar } from "@/components/learn/LearnBar";
import { ScienceHome } from "@/components/science/ScienceHome";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 초등과학 (3·4학년): 예상하고, 해 보고, 본 것으로 생각을 말한다. 기획안은 plan/science-app-plan.md */
export default function SciencePage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등과학 · 3·4학년" title="예상하고, 해 보고, 생각을 말해요" lede="한 차시에 10분이면 돼요. 생각이 바뀌어도 괜찮아요." />
      <LearnBar />
      <ScienceHome />
    </TutorPage>
  );
}
