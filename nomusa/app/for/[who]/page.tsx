import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AREAS, isWho, WHO, type Who } from "@/lib/areas";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(WHO).map((who) => ({ who }));

export async function generateMetadata({ params }: PageProps<"/for/[who]">): Promise<Metadata> {
  const { who } = await params;
  return isWho(who) ? { title: WHO[who].title } : {};
}

export default async function WhoPage({ params }: PageProps<"/for/[who]">) {
  const { who } = await params;
  if (!isWho(who)) notFound();
  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="안내 대상" className="flex gap-2">
        {(Object.keys(WHO) as Who[]).map((w) => (
          <Link key={w} href={`/for/${w}`} aria-current={w === who ? "page" : undefined} className="btn border border-lake text-lake aria-[current=page]:bg-lake aria-[current=page]:text-white">
            {WHO[w].label}
          </Link>
        ))}
      </nav>
      <div>
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">{WHO[who].title}</h1>
        <p className="mt-2 text-lg text-soft">{WHO[who].lede}</p>
      </div>
      <ul className="border-t-2 border-ink">
        {AREAS.map((a) => (
          <li key={a.slug} className="border-b border-line">
            <Link href={`/for/${who}/${a.slug}`} className="group flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="text-xl font-bold group-hover:underline sm:w-44 sm:shrink-0">{a.name}</span>
              <span className="grow text-soft">{a[who].summary}</span>
              <span className="font-semibold text-due sm:text-right">{a[who].limit.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
