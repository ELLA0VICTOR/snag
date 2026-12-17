"use client";
import { motion, useTransform, type MotionStyle, type MotionValue } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import type { CSSProperties } from "react";
import type { Pref } from "../../lib/rank";
import type { Theme } from "../../lib/rates";
import { preferenceLabels } from "../../lib/presentation";
import { boardEntry } from "../../lib/motion";
import { Icon } from "../ui/Icons";
import { SnagMark } from "../ui/SnagMark";
import styles from "./ProblemBoard.module.css";

export function BoardTile({ theme, pref = "annoying", onToggle, icon = "box", progress, position }: {
  theme?: Theme; pref?: Pref; onToggle?: () => void; icon?: string; progress: MotionValue<number>; position: number;
}) {
  const reduced = useClientMotion();
  const wave = boardEntry.ripple;
  const diagonal = Math.floor(position / 3) + position % 3;
  const start = wave.start + diagonal * wave.stagger;
  const lift = useTransform(progress, [start, start + wave.crest, start + wave.settle], ["0px", theme ? wave.lift : wave.centerLift, "0px"]);
  const style = reduced ? undefined : { "--entry-lift": lift } as MotionStyle;
  const face = <>
    {Array.from({ length: 7 }, (_, i) => <i aria-hidden="true" key={i} className={styles.layer} style={{ "--part": (i + 1) / 7 } as CSSProperties}/>)}
    <span className={styles.face}>
      <span className={styles.caption + " flex flex-col items-center gap-1 text-center"}>
        {theme ? <>
          <motion.span key={pref} initial={false} animate={reduced ? undefined : { scale: [1,1.3,1] }} transition={{ duration: .6 }}>
            <Icon name={icon} className={"size-5 sm:size-8 " + (pref === "dealbreaker" ? "text-coral" : pref === "dontcare" ? "text-body" : "text-lime")}/>
          </motion.span>
          <span className={"max-w-[15ch] text-[10.5px] leading-tight text-secondary sm:text-[13px] " + (pref === "dontcare" ? "line-through" : "")}>{theme.label}</span>
          {pref === "dealbreaker" && <span className="font-mono text-[7px] text-coral uppercase sm:text-[9px]">Deal-breaker</span>}
        </> : <SnagMark className="size-10 sm:size-16"/>}
      </span>
    </span>
  </>;
  return theme ? <motion.button type="button" data-pref={pref} data-theme={theme.id} className={styles.tile} style={style}
    aria-label={theme.label + ", " + preferenceLabels[pref] + ". Cycle priority"} aria-pressed={pref === "dealbreaker"} onClick={onToggle}>{face}</motion.button>
    : <motion.div className={styles.tile} style={style} data-core aria-hidden="true">{face}</motion.div>;
}
