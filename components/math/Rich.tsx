import { Fragment, type ReactNode } from "react";

/** 분수 하나 */
export function Frac({ w, n, d }: { w?: string; n: string; d: string }) {
  return (
    <span className="mx-0.5 inline-flex items-center align-middle leading-none" role="math" aria-label={`${w ? `${w}와 ` : ""}${d}분의 ${n}`}>
      {w && <span className="mr-0.5">{w}</span>}
      <span className="inline-flex flex-col items-center text-[0.82em]">
        <span className="whitespace-nowrap px-1 pb-[3px]">{n}</span>
        <span className="w-full whitespace-nowrap border-t-2 border-current px-1 pt-[3px] text-center">{d}</span>
      </span>
    </span>
  );
}

/** 글 속의 {2/3}, {1 2/3}, {2 × 3/5}, **굵게**, 줄바꿈을 그린다 */
export function Rich({ children }: { children: string }) {
  const nodes: ReactNode[] = children.split(/(\{[^{}]+\}|\*\*[^*]+\*\*|\n)/g).map((s, i) => {
    if (s === "\n") return <br key={i} />;
    if (s.startsWith("**") && s.endsWith("**") && s.length > 4)
      return (
        <strong key={i} className="font-bold text-[var(--prime)]">
          <Rich>{s.slice(2, -2)}</Rich>
        </strong>
      );
    const m = s.match(/^\{(?:([^\s{}/]+) (?![×÷+-]))?([^/{}]+)\/([^/{}]+)\}$/);
    if (m) return <Frac key={i} w={m[1]} n={m[2]} d={m[3]} />;
    return <Fragment key={i}>{s}</Fragment>;
  });
  return <>{nodes}</>;
}
