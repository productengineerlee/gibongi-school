import Link from "next/link";
import type { Story } from "@/lib/stories";

export function StoryList({ stories, as: Title }: { stories: Story[]; as: "h2" | "h3" }) {
  return (
    <ul className="border-t-2 border-ink">
      {stories.map((s) => (
        <li key={s.slug} className="border-b border-line">
          <Link href={`/stories/${s.slug}`} className="group flex flex-col gap-1 py-5">
            <span className="font-semibold text-due">{s.from}</span>
            <Title className="text-xl font-bold leading-snug group-hover:underline">{s.title}</Title>
            <span className="text-soft">{s.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
