import type { Metadata } from "next";
import { PrepareForm } from "@/components/PrepareForm";
import { findArea, isWho } from "@/lib/areas";

export const metadata: Metadata = { title: "상담 준비", description: "상담 때 쓸 정리표를 만듭니다. 적은 내용은 저장되지 않습니다." };

export default async function PreparePage({ searchParams }: PageProps<"/prepare">) {
  const q = await searchParams;
  const who = isWho(q.who) ? q.who : "worker";
  const area = findArea(q.area)?.slug ?? "";
  // 다른 분야에서 다시 들어오면 새로 시작한다.
  return <PrepareForm key={`${who}/${area}`} who={who} area={area} />;
}
