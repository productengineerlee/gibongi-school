import { HanjaLearn } from "@/components/hanja/HanjaLearn";
import { parseDate, parseDay } from "../day";

type Search = { day?: string | string[]; date?: string | string[]; i?: string | string[] };

/** ?i= 로 몇 번째 한자부터 배울지 고른다 (0부터). */
function parseStart(value: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return value !== undefined && Number.isInteger(n) && n >= 0 && n < 10 ? n : null;
}

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const { day, date, i } = await searchParams;
  return <HanjaLearn dayParam={parseDay(day)} dateParam={parseDate(date)} startParam={parseStart(i)} />;
}
