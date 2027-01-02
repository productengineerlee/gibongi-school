import { notFound } from "next/navigation";
import { PlayRoom } from "@/components/korean/PlayRoom";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { PLAY_KINDS } from "@/content/korean/play";

export const dynamicParams = false;
export const generateStaticParams = () => PLAY_KINDS.map((k) => ({ kind: k.kind }));

export default async function KoreanPlayPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const found = PLAY_KINDS.find((k) => k.kind === kind);
  if (!found) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/korean", label: "국어 홈" }} title="말놀이" />
      <PlayRoom kind={found.kind} />
    </TutorPage>
  );
}
