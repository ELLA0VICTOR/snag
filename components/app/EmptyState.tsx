"use client";
import { dateLabel, examples, visibleQuestion } from "../../lib/presentation";
import type { SavedSearch } from "../../lib/workspace-types";
import { SearchBox } from "../ui/SearchBox";
import { Icon } from "../ui/Icons";

export function EmptyState({ onSearch, recent, reopen }: { onSearch: (value: string) => void; recent: SavedSearch[]; reopen: (item: SavedSearch) => void }) {
  return <section aria-labelledby="empty-title" className="mx-auto flex min-h-[calc(100svh-220px)] w-full max-w-[720px] flex-col justify-center py-10 max-sm:min-h-0 max-sm:px-1 max-sm:pt-[30px] max-sm:pb-2.5">
    <h1 id="empty-title" className="text-empty leading-[1.05] tracking-[-.04em]">What are you shopping for?</h1>
    <p className="mt-4 max-w-[560px] text-[17px] text-body">Name a product or paste an Amazon link. Snag reads the critical reviews of the top three matches and ranks them by how they fail.</p>
    <div className="mt-[34px]"><SearchBox autoFocus typewriter onSearch={onSearch}/></div>
    <div className="mt-9">
      <h2 className="border-b border-hairline pb-3 font-mono text-[11px] tracking-[.14em] text-body uppercase">Examples</h2>
      {examples.map(text => <button key={text} onClick={() => onSearch(text)} className="group flex min-h-[54px] w-full items-center gap-3.5 border-b border-hairline py-2 text-left text-secondary transition duration-150 hover:pl-1.5 hover:text-ink max-sm:text-[15px]">
        <Icon name="arrow" className="size-4 shrink-0 text-body group-hover:text-lime"/>{visibleQuestion(text)}
      </button>)}
    </div>
    <p className="mt-[22px] text-[13.5px] text-body">Each search reads about 150 bad reviews and costs about $0.15 of review data. You see the cost and approve it before reviews are read.</p>
    {!!recent.length && <div className="mt-8">
      <h2 className="border-b border-hairline pb-3 font-mono text-[11px] tracking-[.14em] text-body uppercase">Recent searches</h2>
      {recent.map(item => <button key={item.sid} onClick={() => reopen(item)} className="flex min-h-[54px] w-full items-center gap-3 border-b border-hairline py-2 text-left text-sm text-secondary hover:text-ink">
        <Icon name="arrow" className="size-4 shrink-0 text-lime"/><span>{visibleQuestion(item.question)}<small className="mt-0.5 block text-xs text-body">{dateLabel(item.date)} · {item.winner.replace(/\s*·\s*[A-Z0-9]{10}$/i, "")}{item.dealbreakers?.length ? " · Deal-breakers: " + item.dealbreakers.join(", ") : ""}</small></span>
      </button>)}
    </div>}
  </section>;
}
