import Link from "next/link";
import { SnagMark } from "../ui/SnagMark";
import { Reveal } from "./Reveal";

export function Footer() {
  return <footer className="mx-auto max-w-wrap px-page pt-16 pb-7">
    <Reveal className="grid grid-cols-2 gap-8 border-b border-hairline pb-10 sm:grid-cols-[1.6fr_1fr_1fr_1fr]">
      <div className="col-span-2 sm:col-span-1"><Link className="flex items-center gap-2.5 text-lg font-semibold" href="/"><SnagMark/>Snag</Link><p className="mt-4 max-w-56 text-sm text-body">Buy what breaks least.</p></div>
      <div><h3 className="mb-3 text-sm">Product</h3><ul className="grid gap-2 text-sm text-body"><li><a href="#how">How it works</a></li><li><a href="#proof">Evidence</a></li><li><Link href="/app">Open the app</Link></li></ul></div>
      <div><h3 className="mb-3 text-sm">Built with</h3><ul className="grid gap-2 text-sm text-body"><li>OpenUI by Thesys</li><li>Monid review data</li><li>Gemini Flash</li></ul></div>
      <div><h3 className="mb-3 text-sm">Made for</h3><p className="text-sm text-body">Burn The Chat</p></div>
    </Reveal>
    <p className="mt-5 flex justify-between gap-3 text-xs text-body"><span>Recorded Amazon review evidence.</span><span>Snag</span></p>
  </footer>;
}
