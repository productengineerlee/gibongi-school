import Image from "next/image";
import Link from "next/link";
import { DRAFT, OFFICE, TEL_HREF } from "@/lib/office";
import photo from "@/public/yu-jeongmin.jpg";

const NAV = [
  ["/for/worker", "분야별 안내"],
  ["/stories", "노동법 이야기"],
  ["/prepare", "상담 준비"],
  // 아직 저장하는 곳이 없는 시안이라 공개할 때는 보이지 않는다.
  ...(DRAFT ? [["/consult", "비밀 상담"]] : []),
  ["/about", "소개"],
];

export function Header() {
  return (
    <header className="no-print border-b border-line bg-paper">
      {DRAFT && <p className="bg-ink px-5 py-1.5 text-center text-sm text-white">공개 전 시안입니다. 안내 내용은 노무사의 확인을 기다리고 있습니다.</p>}
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3">
        <Link href="/" className="flex items-center gap-2.5 py-1 text-lg font-bold">
          {/* 바로 옆에 이름이 있어 사진은 읽어 주지 않는다 */}
          <Image src={photo} alt="" sizes="44px" preload className="size-11 rounded-full" />
          {OFFICE.name}
        </Link>
        <nav aria-label="주 메뉴" className="-mx-1 flex flex-wrap text-[15px] sm:text-base">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap px-1 py-2.5 text-soft hover:text-lake hover:underline sm:px-2.5">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="no-print border-t border-line bg-paper pb-24 sm:pb-0">
      <div className="mx-auto flex max-w-page flex-col gap-1 px-5 py-8 text-[15px] text-soft">
        <p className="font-semibold text-ink">{OFFICE.name}</p>
        <p>
          {OFFICE.address} ({OFFICE.building})
        </p>
        <p>
          전화 <a href={TEL_HREF} className="underline">{OFFICE.tel}</a> · 팩스 {OFFICE.fax}
        </p>
        <p className="mt-3">이 사이트의 안내는 일반적인 정보입니다. 사정에 따라 결론과 기한이 달라질 수 있으니 상담으로 확인하세요.</p>
      </div>
    </footer>
  );
}

/** 휴대전화 화면 아래에 늘 보이는 전화 버튼 */
export function CallBar() {
  return (
    <div className="no-print fixed inset-x-0 bottom-0 border-t border-line bg-paper p-3 sm:hidden">
      <a href={TEL_HREF} className="btn w-full bg-lake text-white">
        전화 상담 {OFFICE.tel}
      </a>
    </div>
  );
}
