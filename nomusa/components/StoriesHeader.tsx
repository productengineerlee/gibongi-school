import Link from "next/link";

const TABS = [
  ["/stories", "노동법 이야기", "변화하는 노동법과 행정 해석을 쉽게 풀어 차근차근 정리합니다."],
  ["/cases", "판례·행정해석", "법원의 판결과 고용노동부의 해석이 우리 일터에서 무엇을 뜻하는지 풀어 씁니다."],
] as const;

/** 노동법 이야기 메뉴 안의 두 목록. 주소가 서로 달라 탭 모양의 링크로 만든다. */
export function StoriesHeader({ current }: { current: (typeof TABS)[number][0] }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold leading-snug sm:text-4xl">노동법 이야기</h1>
      <nav aria-label="노동법 이야기 나누어 보기" className="grid grid-cols-2 border-b border-line">
        {TABS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            scroll={false}
            aria-current={href === current ? "page" : undefined}
            className="-mb-px flex min-h-14 items-center justify-center border-b-4 border-transparent text-lg font-semibold text-soft hover:text-lake aria-[current=page]:border-lake aria-[current=page]:text-lake"
          >
            {label}
          </Link>
        ))}
      </nav>
      <p className="text-lg text-soft">{TABS.find(([href]) => href === current)?.[2]}</p>
    </div>
  );
}
