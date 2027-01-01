import type { Metadata } from "next";
import Link from "next/link";
import { CASES } from "@/lib/cases";

export const metadata: Metadata = { title: "판례·행정해석", description: "법원의 판결과 고용노동부의 해석을 일터의 말로 풀어 씁니다." };

export default function Cases() {
  return (
    <div className="flex max-w-[44rem] flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">판례·행정해석</h1>
        <p className="mt-2 text-lg text-soft">법원의 판결과 고용노동부의 해석이 우리 일터에서 무엇을 뜻하는지 풀어 씁니다.</p>
      </div>
      <ul className="border-t-2 border-ink">
        {CASES.map((c) => (
          <li key={c.slug} className="border-b border-line">
            <Link href={`/cases/${c.slug}`} className="group flex flex-col gap-1 py-5">
              <span className="font-semibold text-lake">
                {c.kind} · {c.topic}
              </span>
              <h2 className="text-xl font-bold leading-snug group-hover:underline">{c.title}</h2>
              <span className="text-soft">{c.summary}</span>
              <span className="text-[15px] text-soft">{c.ref}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
