import { HanjaQuiz } from "@/components/hanja/HanjaQuiz";
import { parseChars } from "../day";

type Search = { c?: string | string[] };

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const { c } = await searchParams;
  return <HanjaQuiz charsParam={parseChars(c)} />;
}
