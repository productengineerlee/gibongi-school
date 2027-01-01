import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AREAS, CHECKED_ON, findArea, isWho, WHO } from "@/lib/areas";
import { OFFICE, TEL_HREF } from "@/lib/office";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(WHO).flatMap((who) => AREAS.map((a) => ({ who, area: a.slug })));

export async function generateMetadata({ params }: PageProps<"/for/[who]/[area]">): Promise<Metadata> {
  const { who, area } = await params;
  const found = findArea(area);
  return found && isWho(who) ? { title: `${found.name} (${WHO[who].label})`, description: found[who].summary } : {};
}

export default async function AreaPage({ params }: PageProps<"/for/[who]/[area]">) {
  const { who, area } = await params;
  const found = findArea(area);
  if (!found || !isWho(who)) notFound();
  const g = found[who];
  return (
    <article className="flex max-w-[44rem] flex-col gap-11">
      <header className="flex flex-col gap-3">
        <Link href={`/for/${who}`} className="self-start py-1 text-lake underline">
          {WHO[who].title}
        </Link>
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">{found.name}</h1>
        <p className="text-lg text-soft">{g.summary}</p>
      </header>

      <section aria-label="먼저 확인할 때" className="border-y-2 border-due py-5">
        <p className="text-4xl font-bold text-due">{g.limit.value}</p>
        <p className="mt-2 text-lg font-semibold">{g.limit.what}</p>
        <p className="text-[15px] text-soft">{g.limit.law}</p>
      </section>

      <section>
        <h2 className="mb-3 text-2xl font-bold">알아 둘 점</h2>
        <ul className="flex flex-col gap-4">
          {g.points.map((p) => (
            <li key={p.text} className="border-l-4 border-mist pl-4">
              {p.text}
              {p.law && <span className="block text-[15px] text-soft">{p.law}</span>}
            </li>
          ))}
        </ul>
        {g.small && (
          <p className="mt-5 rounded-md bg-mist p-4">
            <strong>사업장 인원에 따라 다릅니다.</strong> {g.small}
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-2xl font-bold">먼저 할 일</h2>
        <ol className="flex list-decimal flex-col gap-2 pl-6 marker:font-bold marker:text-lake">
          {g.steps.map((s) => (
            <li key={s} className="pl-1">{s}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-3 text-2xl font-bold">챙길 자료</h2>
        <p className="text-soft">없는 것이 있어도 상담할 수 있습니다.</p>
        <ul className="mt-2 grid list-disc gap-x-8 gap-y-1 pl-6 sm:grid-cols-2">
          {g.papers.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href={`/prepare?who=${who}&area=${found.slug}`} className="btn bg-lake text-white hover:bg-lake-deep">
          이 내용으로 상담 준비하기
        </Link>
        <a href={TEL_HREF} className="btn border border-lake text-lake hover:bg-mist">
          전화 {OFFICE.tel}
        </a>
      </div>
      <p className="text-[15px] text-soft">법령 확인일: {CHECKED_ON}. 법이 바뀌거나 사정이 다르면 결론이 달라질 수 있습니다.</p>
    </article>
  );
}
