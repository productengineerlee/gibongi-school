import { HanjaQuiz } from "@/components/hanja/HanjaQuiz";
import { parseDay } from "../day";

export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const { day } = await searchParams;
  return <HanjaQuiz dayParam={parseDay(day)} />;
}
