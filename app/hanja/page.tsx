import { HanjaHome } from "@/components/hanja/HanjaHome";
import { parseDay } from "./day";

export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const { day } = await searchParams;
  return <HanjaHome dayParam={parseDay(day)} />;
}
