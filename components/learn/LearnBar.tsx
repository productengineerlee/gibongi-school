"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasGuestProgress } from "@/lib/learn/guest";
import type { LearnChild } from "@/lib/learn/items";
import { chooseChild, useActiveChild, useSyncStatus } from "@/lib/learn/sync";

const LINK = "font-semibold text-[var(--composite)] underline underline-offset-2";

/** 메뉴 첫 화면: 누구의 기록인지, 다른 기기와 이어지는지 알려 준다. */
export function LearnBar() {
  const { phase, children } = useSyncStatus();
  const child = useActiveChild();
  const pathname = usePathname();
  const [changing, setChanging] = useState(false);

  if (phase === "choose" || (changing && child)) {
    return (
      <ChildPicker
        items={children}
        current={child}
        onDone={() => setChanging(false)}
      />
    );
  }

  const login = (
    <Link href={`/login?mode=login&redirect=${encodeURIComponent(pathname)}`} className={LINK}>
      로그인
    </Link>
  );
  let text: React.ReactNode = null;
  if (phase === "linked" && child) {
    text = (
      <>
        <span>
          ☁️ <b className="text-[var(--ink)]">{child.nickname}</b>의 기록 · 다른 기기에서도 이어져요
        </span>
        {children.length > 1 && (
          <button type="button" onClick={() => setChanging(true)} className={LINK}>
            아이 바꾸기
          </button>
        )}
      </>
    );
  } else if (phase === "signed_out") {
    text = <span>{child ? <>{login}하면 <b>{child.nickname}</b>의 기록을 다시 이어서 저장해요. 지금은 이 기기에만 저장돼요.</> : <>기록은 이 기기에만 저장돼요. {login}하면 다른 기기에서도 이어서 할 수 있어요.</>}</span>;
  } else if (phase === "no_child") {
    text = (
      <span>
        기록은 이 기기에만 저장돼요.{" "}
        <Link href="/tutor" className={LINK}>
          아이 프로필
        </Link>
        을 만들면 다른 기기에서도 이어서 할 수 있어요.
      </span>
    );
  } else if (phase === "error") {
    text = <span>지금은 계정에 연결하지 못했어요. 기록은 이 기기에 두었다가 연결되면 올려요.</span>;
  } else if (phase === "not_ready") {
    text = <span>기록은 이 기기에만 저장돼요.</span>;
  }
  return <div className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1 break-keep text-xs leading-relaxed text-[var(--ink-soft)]">{text}</div>;
}

function ChildPicker({ items, current, onDone }: { items: LearnChild[]; current: LearnChild | null; onDone: () => void }) {
  // 아이를 바꿀 때는 묻지 않는다. 처음 고를 때만 이 기기에 있던 기록을 합칠지 정한다.
  const [guest] = useState(() => !current && hasGuestProgress());
  const [merge, setMerge] = useState(true);
  return (
    <section aria-label="아이 고르기" className="flex flex-col gap-3 break-keep rounded-2xl border-2 border-[var(--prime)] bg-[var(--surface)] p-4">
      <h2 className="font-bold text-[var(--ink)]">누구의 기록으로 저장할까요?</h2>
      <p className="text-sm leading-relaxed text-[var(--ink-soft)]">초등수학·한자·속담·영어 기록이 고른 아이에게 저장되고, 다른 기기에서도 이어져요.</p>
      {guest && (
        <label className="flex items-start gap-2 text-sm text-[var(--ink)]">
          <input type="checkbox" checked={merge} onChange={(e) => setMerge(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--prime)]" />
          이 기기에 있던 기록도 고른 아이의 기록에 합치기
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        {items.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === current?.id}
            onClick={() => {
              if (c.id !== current?.id) chooseChild(c, guest && merge);
              onDone();
            }}
            className={`rounded-xl px-5 py-2.5 font-bold ${c.id === current?.id ? "border-2 border-[var(--prime)] text-[var(--prime)]" : "bg-[var(--prime)] text-[var(--surface)]"}`}
          >
            {c.nickname}
          </button>
        ))}
      </div>
    </section>
  );
}
