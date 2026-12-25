import { notFound } from "next/navigation";
import { UnitTest } from "@/components/math/LessonPlay";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { MATH_UNITS, findUnit } from "@/content/math/curriculum";

export function generateStaticParams() {
  return MATH_UNITS.map((u) => ({ unit: u.id }));
}

export default async function MathTestPage({ params }: { params: Promise<{ unit: string }> }) {
  const u = findUnit((await params).unit);
  if (!u) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등수학" back={{ href: `/math/${u.id}`, label: u.title }} title="🏅 단원 마무리" />
      <UnitTest unitId={u.id} />
    </TutorPage>
  );
}
