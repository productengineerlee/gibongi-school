import { notFound } from "next/navigation";
import { ReadingRoom } from "@/components/korean/ReadingRoom";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { READINGS } from "@/content/korean/readings";

export const dynamicParams = false;
export const generateStaticParams = () => READINGS.map((r) => ({ id: String(r.id) }));

export default async function KoreanReadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reading = READINGS.find((r) => String(r.id) === id);
  if (!reading) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="이야기책" />
      <ReadingRoom reading={reading} />
    </TutorPage>
  );
}
