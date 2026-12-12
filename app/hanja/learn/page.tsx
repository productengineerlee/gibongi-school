import { HanjaLearn } from "@/components/hanja/HanjaLearn";
import { parseChars, parseStart } from "../day";

type Search = { c?: string | string[]; i?: string | string[] };

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const { c, i } = await searchParams;
  return <HanjaLearn charsParam={parseChars(c)} startParam={parseStart(i)} />;
}
