import type { ReactNode } from "react";

export function Choices({ legend, name, options, value, onPick }: { legend: string; name: string; options: [string, string][]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {options.map(([v, label]) => (
          <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-3 leading-snug sm:px-4 has-checked:border-lake has-checked:bg-mist has-checked:font-semibold">
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onPick(v)} className="size-4 accent-lake" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block font-semibold">
        {label}
        {hint && <span className="block text-[15px] font-normal text-soft">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
