import { notFound } from "next/navigation";
import { SokdamCards } from "@/components/sokdam/SokdamCards";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { SOKDAM_TOPICS, findSet, findTopic } from "@/content/sokdam";

export function generateStaticParams() {
  return SOKDAM_TOPICS.flatMap((t) => t.sets.map((s) => ({ topic: t.id, set: s.id })));
}

export default async function SokdamSetPage({ params }: { params: Promise<{ topic: string; set: string }> }) {
  const { topic: topicId, set: setId } = await params;
  const topic = findTopic(topicId);
  const set = topic && findSet(topic, setId);
  if (!topic || !set) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="속담" back={{ href: `/sokdam/${topic.id}`, label: topic.title }} title={set.title} />
      <SokdamCards topicId={topic.id} setId={set.id} />
    </TutorPage>
  );
}
