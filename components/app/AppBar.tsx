"use client";
import Link from "next/link";
import { SearchBox } from "../ui/SearchBox";
import { SnagMark } from "../ui/SnagMark";
import { Icon } from "../ui/Icons";
import { Kbd } from "../ui/Kbd";
import { followUpHints } from "../../lib/presentation";

export function AppBar({ active, newSearch, onSearch, share, followUps }: {
  active: boolean; newSearch: () => void; onSearch: (value: string) => void; share?: () => void; followUps: boolean;
}) {
  return <header className="fixed inset-x-0 top-0 z-40 border-b border-hairline bg-bg/85 backdrop-blur-[16px]">
    <div className="mx-auto grid h-16 max-w-workspace grid-cols-[auto_1fr_auto] items-center gap-3 px-page rail:grid-cols-[1fr_minmax(0,620px)_1fr] rail:gap-5">
      <Link href="/" aria-label="Snag home" className="flex w-fit items-center gap-2.5 text-[17px] font-semibold tracking-tight">
        <SnagMark className="size-8 rounded-[10px]"/><span className={active ? "hidden sm:inline" : ""}>Snag</span>
      </Link>
      <div className="min-w-0">{active && <SearchBox compact typewriter onSearch={onSearch} hints={followUps ? followUpHints : undefined}/>}</div>
      <nav aria-label="App" className="flex items-center justify-end gap-2 text-[13px] whitespace-nowrap text-body sm:gap-4">
        {active && <button type="button" aria-label="New search" title="New search" onClick={newSearch}
          className="grid size-8 shrink-0 place-items-center rounded-cell border border-hairline hover:text-ink rail:block rail:size-auto rail:border-0">
          <Icon name="plus" className="size-4 rail:hidden"/><span className="hidden rail:inline">New search</span>
        </button>}
        {share && <button className="hover:text-ink" onClick={share}>Copy link</button>}
        <Link href="/" className={active ? "hidden hover:text-ink sm:inline" : "hover:text-ink"}>About Snag</Link>
        {active && <span className="hidden rail:inline"><Kbd>/</Kbd></span>}
      </nav>
    </div>
  </header>;
}
