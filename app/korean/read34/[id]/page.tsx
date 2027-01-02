import { notFound } from "next/navigation";
import { ReadingRoom34 } from "@/components/korean/ReadingRoom34";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { READINGS_34 } from "@/content/korean/readings34";

export const dynamicParams = false;
export const generateStaticParams = () => READINGS_34.map((r) => ({ id: String(r.id) }));

export default async function KoreanRead34Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reading = READINGS_34.find((r) => String(r.id) === id);
  if (!reading) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="글 읽기" />
      <ReadingRoom34 reading={reading} />
    </TutorPage>
  );
}
