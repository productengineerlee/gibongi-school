import { HanjaLearn } from "@/components/hanja/HanjaLearn";
import { parseDate, parseDay } from "../day";

type Search = { day?: string | string[]; date?: string | string[] };

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const { day, date } = await searchParams;
  return <HanjaLearn dayParam={parseDay(day)} dateParam={parseDate(date)} />;
}
