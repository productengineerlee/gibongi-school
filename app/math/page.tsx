import { MathHome } from "@/components/math/MathHome";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 초등수학: 1~6학년 단원별 개념 카드와 문제. 로그인 없이 쓰고 진도는 이 기기에만 저장한다. */
export default async function MathPage({ searchParams }: { searchParams: Promise<{ grade?: string }> }) {
  const g = Number((await searchParams).grade);
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등수학" title="초등수학" lede="학년과 단원을 골라 그림으로 원리를 보고, 직접 해 본 다음 문제로 확인해요. 다른 학년도 자유롭게 볼 수 있어요." />
      <MathHome grade={Number.isInteger(g) && g >= 1 && g <= 6 ? g : 3} />
    </TutorPage>
  );
}
