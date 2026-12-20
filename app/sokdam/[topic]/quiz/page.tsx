import { notFound } from "next/navigation";
import { SokdamQuiz } from "@/components/sokdam/SokdamQuiz";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { SOKDAM_TOPICS, findTopic } from "@/content/sokdam";

export function generateStaticParams() {
  return SOKDAM_TOPICS.map((t) => ({ topic: t.id }));
}

export default async function SokdamTopicQuizPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic: topicId } = await params;
  const topic = findTopic(topicId);
  if (!topic) notFound();
  return (
    <TutorPage>
      <TutorHeader eyebrow="속담" back={{ href: `/sokdam/${topic.id}`, label: topic.title }} title={`${topic.title} 퀴즈`} />
      <SokdamQuiz topicId={topic.id} />
    </TutorPage>
  );
}
