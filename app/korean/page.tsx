import { KoreanHome } from "@/components/korean/KoreanHome";
import { LearnBar } from "@/components/learn/LearnBar";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 초등국어: 낱말을 듣고 맞추고 받아쓴다. 로그인하면 진도가 계정에 연동된다. */
export default function KoreanPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" title="듣고, 맞추고, 받아써요" lede="하루 10분이면 돼요. 배운 낱말은 잊을 만할 때 다시 나와요." />
      <LearnBar />
      <KoreanHome />
    </TutorPage>
  );
}
