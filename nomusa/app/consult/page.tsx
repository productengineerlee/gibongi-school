import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConsultDemo } from "@/components/ConsultDemo";
import { DRAFT } from "@/lib/office";

export const metadata: Metadata = { title: "비밀 상담", description: "글쓴이와 노무사만 볼 수 있는 상담 글 시안입니다." };

export default function ConsultPage() {
  // 저장하는 곳이 없는 시안이라 공개한 뒤에는 열리지 않게 한다.
  if (!DRAFT) notFound();
  return <ConsultDemo />;
}
