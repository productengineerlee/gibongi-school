import { notFound } from "next/navigation";
import { ScienceLessonView } from "@/components/science/ScienceLessonView";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { findScience, SCIENCE_LESSONS } from "@/content/science";

export const dynamicParams = false;
export const generateStaticParams = () => SCIENCE_LESSONS.map((l) => ({ lesson: l.id }));

export default async function ScienceLessonPage({ params }: { params: Promise<{ lesson: string }> }) {
  const { lesson: id } = await params;
  const lesson = findScience(id);
  if (!lesson) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등과학" back={{ href: "/science", label: "과학 홈" }} title={lesson.title} />
      <ScienceLessonView lesson={lesson} />
    </TutorPage>
  );
}
