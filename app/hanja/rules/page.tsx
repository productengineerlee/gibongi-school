import { HanjaRules } from "@/components/hanja/HanjaRules";
import { parseStart } from "../day";

export const metadata = { title: "필순 7원칙 · 어린이 한자" };

type Search = { i?: string | string[] };

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const { i } = await searchParams;
  return <HanjaRules startParam={parseStart(i)} />;
}
