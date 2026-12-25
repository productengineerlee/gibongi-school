import { notFound } from "next/navigation";
import { UnitView } from "@/components/math/MathHome";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { MATH_UNITS, findUnit, unitLabel } from "@/content/math/curriculum";

export function generateStaticParams() {
  return MATH_UNITS.map((u) => ({ unit: u.id }));
}

export default async function MathUnitPage({ params }: { params: Promise<{ unit: string }> }) {
  const u = findUnit((await params).unit);
  if (!u) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등수학" back={{ href: `/math?grade=${u.grade}`, label: `${u.grade}학년 단원` }} title={`${u.emoji} ${u.title}`} lede={unitLabel(u)} />
      <UnitView unitId={u.id} />
    </TutorPage>
  );
}
