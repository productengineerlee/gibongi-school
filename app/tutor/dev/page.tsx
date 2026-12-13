import Link from "next/link";
import { notFound } from "next/navigation";
import { DevDiagnosis, ItemGallery } from "@/components/tutor/DevDiagnosis";

/** 개발용 진단 미리보기. 배포 사이트(production)에서는 열리지 않는다 */
export default function TutorDevPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevBody searchParams={searchParams} />;
}

async function DevBody({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 py-8">
      <div className="flex gap-4 px-4 text-sm">
        <Link href="/tutor/dev" className="underline">진단 돌려 보기</Link>
        <Link href="/tutor/dev?view=gallery" className="underline">문항 34종</Link>
      </div>
      {view === "gallery" ? <ItemGallery /> : <DevDiagnosis />}
    </div>
  );
}
