import { notFound } from "next/navigation";
import { SokdamCards } from "@/components/sokdam/SokdamCards";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { findTopic, itemsByIds } from "@/content/sokdam";

/** 오늘 고른 속담 카드. 어떤 속담을 볼지는 주제 화면에서 정해 ?ids=로 넘긴다. */
export default async function SokdamLearnPage({ params, searchParams }: { params: Promise<{ topic: string }>; searchParams: Promise<{ ids?: string; review?: string }> }) {
  const { topic: topicId } = await params;
  const { ids = "", review } = await searchParams;
  const topic = findTopic(topicId);
  if (!topic) notFound();
  const items = itemsByIds(topic, ids.split(",").filter(Boolean));
  const isReview = review === "1";
  return (
    <TutorPage>
      <TutorHeader eyebrow="속담" back={{ href: `/sokdam/${topic.id}`, label: topic.title }} title={`${topic.emoji} ${topic.title} ${isReview ? "복습" : "배우기"}`} lede={items.length ? `오늘은 속담 ${items.length}개를 ${isReview ? "다시 봐요" : "배워요"}.` : undefined} />
      <SokdamCards topicId={topic.id} ids={items.map((i) => i.id)} review={isReview} />
    </TutorPage>
  );
}
