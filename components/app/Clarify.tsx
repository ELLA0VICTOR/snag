"use client";
import { Card } from "./Card";
import { Icon } from "../ui/Icons";
import { useOpenState } from "./state";

export function Clarify() {
  const { choices,chooseCategory } = useOpenState();
  if (!choices?.length || !chooseCategory) return null;
  return <Card name="Clarify" title="Narrow it down">
    <h3 className="text-[22px] font-medium tracking-[-.025em]">What kind of product are you looking for?</h3>
    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">{choices.map(({category,instant}) => <button type="button" key={category}
      onClick={() => chooseCategory(category,instant)} className="flex min-h-16 items-center justify-between gap-3 rounded-card border border-hairline bg-ink/[.025] px-4 text-left hover:bg-panel">
      <span><span className="block capitalize">{category}</span>{instant && <small className="text-body">Instant results</small>}</span><Icon name="arrow" className="size-4"/>
    </button>)}</div>
  </Card>;
}
