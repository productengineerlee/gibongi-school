import { EnglishHome } from "@/components/english/EnglishHome";
import { RewardPanel } from "@/components/english/RewardPanel";
import { LearnBar } from "@/components/learn/LearnBar";
import Link from "next/link";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

/** 어린이 영어: 그림 단어를 하루 10분 배우고 복습한다. 로그인하면 진도가 계정에 연동된다. */
export default function EnglishPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="어린이 영어" title="보고, 듣고, 따라 말해요" lede="하루 10분이면 돼요. 배운 단어는 잊을 만할 때 다시 나와요." />
      <LearnBar />
      <EnglishHome rewards={<RewardPanel />} />
      <Link href="/english/parent" className="w-fit text-sm text-[var(--composite)] hover:underline">
        부모님 화면 (출석·공부 시간·자주 틀리는 단어·점수)
      </Link>
    </TutorPage>
  );
}
