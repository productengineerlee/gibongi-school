import Link from "next/link";
import { notFound } from "next/navigation";
import { DevDiagnosis, ItemGallery } from "@/components/tutor/DevDiagnosis";
import { ScriptReview } from "@/components/tutor/ScriptReview";
import { lintScript } from "@/lib/tutor/script";
import { SAMPLE_OBJECTIVE, SAMPLE_SCRIPT } from "@/lib/tutor/script-sample";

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
        <Link href="/tutor/dev?view=script" className="underline">대본 검토 (견본)</Link>
      </div>
      {view === "gallery" && <ItemGallery />}
      {view === "script" && (
        <div className="flex flex-col gap-3 px-4">
          <p className="text-sm text-[var(--ink-soft)]">사람이 쓴 견본 대본({SAMPLE_OBJECTIVE})으로 본 검토 화면이에요. 여기서 저장하면 로그인 안내가 나와요.</p>
          <ScriptReview scriptId="dev" script={SAMPLE_SCRIPT} lint={lintScript(SAMPLE_SCRIPT, SAMPLE_OBJECTIVE)} editable />
        </div>
      )}
      {!view && <DevDiagnosis />}
    </div>
  );
}
