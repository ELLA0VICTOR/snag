"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SnagMark } from "../ui/SnagMark";
import { ButtonLink } from "../ui/Button";

export function Nav() {
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    const handle = () => setFloating(window.scrollY > 24);
    handle();
    addEventListener("scroll", handle, { passive: true });
    return () => removeEventListener("scroll", handle);
  }, []);
  return <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-page pt-3.5 max-sm:px-3 max-sm:pt-2.5">
    <nav aria-label="Snag" className={"pointer-events-auto mx-auto grid max-w-[1224px] grid-cols-[1fr_auto] items-center px-4 transition-all duration-300 ease-snag max-sm:pr-1.5 max-sm:pl-2.5 nav:grid-cols-[1fr_auto_1fr] " + (floating
      ? "h-[60px] rounded-full border border-hairline bg-surface/75 backdrop-blur-[18px] max-sm:h-[54px]" : "h-[68px] border border-transparent max-sm:h-[58px]")}>
      <Link className="flex w-fit items-center gap-2.5 text-lg font-semibold tracking-tight" href="/"><SnagMark/>Snag</Link>
      <div className="hidden items-center gap-8 text-sm text-secondary nav:flex">
        <a href="#how" className="hover:text-ink">How it works</a><a href="#proof" className="hover:text-ink">Evidence</a><a href="#why" className="hover:text-ink">Why stars lie</a>
      </div>
      <div className="flex items-center gap-5 justify-self-end"><Link className="hidden text-sm text-secondary hover:text-ink sm:inline" href="/app?demo=1">Watch demo</Link><ButtonLink href="/app" size="small" arrow>Open Snag</ButtonLink></div>
    </nav>
  </header>;
}
