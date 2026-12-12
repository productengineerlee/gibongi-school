import { HanjaLearn } from "@/components/hanja/HanjaLearn";
import { parseDay } from "../day";

export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const { day } = await searchParams;
  return <HanjaLearn dayParam={parseDay(day)} />;
}
