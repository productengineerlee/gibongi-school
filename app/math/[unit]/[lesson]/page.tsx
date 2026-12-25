import { notFound } from "next/navigation";
import { LessonPlay } from "@/components/math/LessonPlay";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { MATH_UNITS, findUnit } from "@/content/math/curriculum";

export function generateStaticParams() {
  return MATH_UNITS.flatMap((u) => u.lessons.map((l) => ({ unit: u.id, lesson: l.id })));
}

export default async function MathLessonPage({ params }: { params: Promise<{ unit: string; lesson: string }> }) {
  const { unit, lesson } = await params;
  const u = findUnit(unit);
  const l = u?.lessons.find((x) => x.id === lesson);
  if (!u || !l) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등수학" back={{ href: `/math/${u.id}`, label: u.title }} title={l.title} lede={l.goal} />
      <LessonPlay key={l.id} unitId={u.id} lessonId={l.id} />
    </TutorPage>
  );
}
