import type { Metadata } from "next";
import { StoriesHeader } from "@/components/StoriesHeader";
import { StoryList } from "@/components/StoryList";
import { STORIES } from "@/lib/stories";

export const metadata: Metadata = { title: "노동법 이야기", description: "변화하는 노동법과 행정 해석을 쉽게 풀어 씁니다." };

export default function Stories() {
  return (
    <div className="flex max-w-[44rem] flex-col gap-8">
      <StoriesHeader current="/stories" />
      <StoryList stories={STORIES} as="h2" />
    </div>
  );
}
