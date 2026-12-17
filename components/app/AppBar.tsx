"use client";
import Link from "next/link";
import { SearchBox } from "../ui/SearchBox";
import { SnagMark } from "../ui/SnagMark";
import { Kbd } from "../ui/Kbd";
import { followUpHints } from "../../lib/presentation";

export function AppBar({ active, newSearch, onSearch, share, followUps }: {
  active: boolean; newSearch: () => void; onSearch: (value: string) => void; share?: () => void; followUps: boolean;
}) {
  return <header className="fixed inset-x-0 top-0 z-40 border-b border-hairline bg-bg/85 backdrop-blur-[16px]">
    <div className="mx-auto grid h-16 max-w-workspace grid-cols-[auto_1fr_auto] items-center gap-3 px-page rail:grid-cols-[1fr_minmax(0,620px)_1fr] rail:gap-5">
      <button type="button" onClick={newSearch} aria-label="Start a new search" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight">
        <SnagMark className="size-8 rounded-[10px]"/><span className={active ? "hidden sm:inline" : ""}>Snag</span>
      </button>
      <div className="min-w-0">{active && <SearchBox compact typewriter onSearch={onSearch} hints={followUps ? followUpHints : undefined}/>}</div>
      <nav aria-label="App" className="flex items-center justify-end gap-4 text-[13px] whitespace-nowrap text-body">
        {active && <button className="hidden hover:text-ink rail:inline" onClick={newSearch}>New search</button>}
        {share && <button className="hover:text-ink" onClick={share}>Copy link</button>}
        <Link href="/" className={active ? "hidden hover:text-ink sm:inline" : "hover:text-ink"}>About Snag</Link>
        {active && <span className="hidden rail:inline"><Kbd>/</Kbd></span>}
      </nav>
    </div>
  </header>;
}
