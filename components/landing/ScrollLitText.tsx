"use client";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { useRef, useState } from "react";
import styles from "./ScrollLitText.module.css";

export function ScrollLitText({ rating, problem }: { rating: string; problem: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useClientMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%","end 78%"] });
  const [amount,setAmount] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", setAmount);
  const tail = problem === "Stops working" ? "a product that stops working" : "reports of " + problem.toLowerCase();
  const first = ("Star ratings average away the truth. A " + rating + " can hide " + tail + ".").split(" ");
  const second = "Snag reads only the angry reviews, counts how often each problem shows up, and tells you which product fails in a way you can live with.".split(" ");
  const lit = Math.round((first.length + second.length) * amount);
  return <section ref={ref} id="why" aria-label="Why stars lie" className="relative min-h-[230svh] max-sm:min-h-[200svh]">
    <div className="sticky top-0 flex min-h-svh items-center px-page">
      <div className="relative mx-auto max-w-[1010px] py-28 pl-6 sm:pl-14">
        <div className="absolute top-28 bottom-28 left-0 w-px bg-hairline" aria-hidden="true">
          <motion.div className="h-full origin-top bg-ink" style={{ scaleY: reduced ? 1 : scrollYProgress }}/>
        </div>
        {[first,second].map((words,i) => <p key={i} className="mb-8 text-scroll leading-[1.2] tracking-[-.02em] last:mb-0 max-sm:text-[clamp(27px,7.6vw,36px)]">
          {words.map((word,j) => <span key={j} className={styles.word} data-lit={reduced || (i ? first.length + j : j) < lit}
            data-tone={i ? j >= second.length - 5 ? "lime" : undefined : j >= first.length - tail.split(" ").length ? "coral" : undefined}>{word} </span>)}
        </p>)}
      </div>
    </div>
  </section>;
}
