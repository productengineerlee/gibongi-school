import { notFound } from "next/navigation";
import { SokdamTopicView } from "@/components/sokdam/SokdamTopicView";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { SOKDAM_TOPICS, findTopic } from "@/content/sokdam";

export function generateStaticParams() {
  return SOKDAM_TOPICS.map((t) => ({ topic: t.id }));
}

export default async function SokdamTopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic: topicId } = await params;
  const topic = findTopic(topicId);
  if (!topic) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="속담" back={{ href: "/sokdam", label: "속담 홈" }} title={`${topic.emoji} ${topic.title}`} lede={topic.lede} />
      <SokdamTopicView topicId={topic.id} />
    </TutorPage>
  );
}
