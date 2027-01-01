import type { Metadata } from "next";
import { StoryList } from "@/components/StoryList";
import { STORIES } from "@/lib/stories";

export const metadata: Metadata = { title: "노동법 이야기", description: "변화하는 노동법과 행정 해석을 쉽게 풀어 씁니다." };

export default function Stories() {
  return (
    <div className="flex max-w-[44rem] flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">노동법 이야기</h1>
        <p className="mt-2 text-lg text-soft">변화하는 노동법과 행정 해석을 쉽게 풀어 차근차근 정리합니다.</p>
      </div>
      <StoryList stories={STORIES} as="h2" />
    </div>
  );
}
