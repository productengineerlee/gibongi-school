import { notFound } from "next/navigation";
import { BaseRoom } from "@/components/korean/BaseRoom";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { BASE_LESSONS } from "@/content/korean/base";

export const dynamicParams = false;
export const generateStaticParams = () => BASE_LESSONS.map((l) => ({ no: String(l.no) }));

export default async function KoreanBasePage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  const lesson = BASE_LESSONS.find((l) => String(l.no) === no);
  if (!lesson) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="한글 기초" />
      <BaseRoom lesson={lesson} />
    </TutorPage>
  );
}
