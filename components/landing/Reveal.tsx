"use client";
import { motion } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { duration, ease } from "../../lib/motion";
export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduced = useClientMotion();
  return <motion.div data-scroll-reveal className={className} initial={reduced ? false : { opacity: 0, y: 24, filter: "blur(6px)" }}
    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true, amount: .16 }}
    transition={{ duration: reduced ? 0 : duration.reveal, ease: ease.out, delay: reduced ? 0 : duration.revealPause + delay }}>{children}</motion.div>;
}
