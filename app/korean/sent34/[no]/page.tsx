import { notFound } from "next/navigation";
import { SentenceRoom34 } from "@/components/korean/SentenceRoom34";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { SENTENCES_34 } from "@/content/korean/sentences34";

export const dynamicParams = false;
export const generateStaticParams = () => SENTENCES_34.map((l) => ({ no: String(l.no) }));

export default async function KoreanSent34Page({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  const lesson = SENTENCES_34.find((l) => String(l.no) === no);
  if (!lesson) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="문장 공부" />
      <SentenceRoom34 lesson={lesson} />
    </TutorPage>
  );
}
