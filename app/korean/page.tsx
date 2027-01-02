import { KoreanFront } from "@/components/korean/KoreanFront";
import { TutorPage } from "@/components/tutor/TutorChrome";

/** 초등국어: 1·2학년은 낱말을 듣고 맞추고 받아쓰고, 3·4학년은 뜻을 짐작하고 문장에 넣는다. 로그인하면 진도가 계정에 연동된다. */
export default function KoreanPage() {
  return (
    <TutorPage>
      <KoreanFront />
    </TutorPage>
  );
}
