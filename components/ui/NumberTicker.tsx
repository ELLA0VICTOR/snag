"use client";
import { animate } from "motion/react";
import { useClientMotion } from "./useClientMotion";
import { useEffect, useState } from "react";
import { duration, ease } from "../../lib/motion";

export function NumberTicker({ value, from = 0, format = Math.round }: { value: number; from?: number; format?: (value: number) => React.ReactNode }) {
  const reduced = useClientMotion();
  const [shown, setShown] = useState(from);
  useEffect(() => {
    if (reduced) return;
    const animation = animate(from, value, { duration: duration.count, ease: ease.out, onUpdate: setShown });
    return () => animation.stop();
  }, [from, value, reduced]);
  return <span className="tabular-nums">{format(reduced ? value : shown)}</span>;
}
