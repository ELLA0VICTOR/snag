"use client";
import { useInView } from "motion/react";
import { useRef } from "react";
import { NumberTicker } from "../ui/NumberTicker";
import { productName } from "../../lib/presentation";
import type { Product } from "../../lib/rates";
import { Reveal } from "./Reveal";

export function Stat({ product, problem, denominator }: { product: Product; problem: string; denominator: number }) {
  const target = useRef<HTMLDivElement>(null);
  const visible = useInView(target, { once: true, amount: .4 });
  return <section id="stat" className="relative grid min-h-[clamp(560px,62vw,860px)] place-items-center overflow-hidden px-page text-center">
    <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
      {["size-[min(300px,56vw)]","size-[min(560px,88vw)]","size-[min(860px,130vw)]","size-[min(1180px,170vw)]"].map(size =>
        <i key={size} className={"absolute rounded-full border border-hairline " + size}/>)}
    </div>
    <Reveal delay={.08}><div ref={target} className="relative max-w-[650px]">
      <h2><span className="block text-stat leading-[.92] tracking-[-.055em] text-lime">1 in {visible ? <NumberTicker value={denominator} from={100}/> : 100}</span>
        <span title={product.title} className="mt-[.12em] block text-[clamp(28px,4.2vw,64px)] leading-[1.05] tracking-[-.04em]">{productName(product)} owners</span></h2>
      <p className="mx-auto mt-7 max-w-[520px] text-[17px] leading-[1.55] text-body">{problem === "Stops working" ? "say their unit stops working" : "report " + problem.toLowerCase()}. The listing still shows <s className="text-secondary">{product.stars?.toFixed(1)} stars</s>. That is the number Snag puts in front of you.</p>
    </div></Reveal>
  </section>;
}
