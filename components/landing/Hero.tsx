"use client";
import { motion } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { useRouter } from "next/navigation";
import { duration, ease } from "../../lib/motion";
import { appHref } from "../../lib/presentation";
import { SearchBox } from "../ui/SearchBox";

export function Hero() {
  const router = useRouter();
  const reduced = useClientMotion();
  return <section aria-labelledby="hero-title" className="relative flex min-h-[min(100svh,1040px)] flex-col items-center justify-center px-page pt-[150px] pb-[90px] text-center max-sm:min-h-0 max-sm:pt-[120px] max-sm:pb-20">
    <h1 id="hero-title" className="max-w-[13ch] text-hero leading-[.96] tracking-[-.03em] max-sm:text-[clamp(46px,13.6vw,64px)]">
      {["Buy","what","breaks","least."].map((word, i) => <span key={word}>
        {i > 0 ? " " : null}<span className="mb-[-.09em] inline-block overflow-hidden px-[.02em] pb-[.09em] align-top">
          <motion.span className={"inline-block " + (i === 3 ? "text-lime" : "")} initial={reduced ? false : { y: "105%", rotate: 4 }} animate={{ y: 0, rotate: 0 }}
            transition={{ duration: reduced ? 0 : duration.hero, delay: reduced ? 0 : i * duration.word, ease: ease.entrance }}>{word}</motion.span>
        </span></span>)}
    </h1>
    <motion.p className="mt-[34px] max-w-[640px] text-[clamp(17px,1.45vw,21px)] leading-[1.55] tracking-[-.01em] text-balance text-body max-sm:mt-6 max-sm:text-[16.5px]"
      initial={reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : duration.route, delay: reduced ? 0 : .46, ease: ease.out }}>
      Snag reads the angry Amazon reviews for you, counts how each product fails, and ranks them by the problems you can't live with.
    </motion.p>
    <motion.div className="mt-11 w-full max-w-[720px] max-sm:mt-8" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : duration.route, delay: reduced ? 0 : .58, ease: ease.out }}>
      <SearchBox typewriter onSearch={question => router.push(appHref(question))}/>
    </motion.div>
    <a href="#how" aria-label="Scroll to how it works" className="absolute bottom-[26px] hidden h-9 w-[22px] justify-center rounded-full border border-line pt-2 sm:flex"><i className="block h-[7px] w-[3px] rounded bg-body"/></a>
  </section>;
}
