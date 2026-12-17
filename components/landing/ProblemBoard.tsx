"use client";
import { useScroll, useSpring, useTransform, motion, type MotionStyle } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { useMemo, useRef, useState } from "react";
import { boardEntry, springs } from "../../lib/motion";
import { rank, type Pref } from "../../lib/rank";
import { nextPreference, totalReviews } from "../../lib/presentation";
import type { BoardData } from "../../lib/ui-composition";
import { BoardPlate } from "./BoardPlate";
import { BoardTile } from "./BoardTile";
import { LiveRanking } from "./LiveRanking";
import { Reveal } from "./Reveal";
import styles from "./ProblemBoard.module.css";

type IntroData = Pick<BoardData, "themes" | "stats" | "products" | "reviewsRead">;
const icons: Record<string, string> = {
  "stops-working": "power", "unsafe-heat-or-smoke": "heat", "lingering-chemical-odor": "smell",
  "poor-cooking": "tray", "temperature-problems": "heat", "loud-operation": "noise",
  "physical-wear-or-breakage": "layers", "basket-and-tray-design": "tray", "awkward-controls": "switch",
};

export function ProblemBoard({ data }: { data: IntroData }) {
  const [prefs, setPrefs] = useState<Record<string, Pref>>({});
  const reduced = useClientMotion();
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start end", "center center"] });
  const entry = useSpring(scrollYProgress, springs.layout);
  const tilt = useTransform(entry, boardEntry.tilt.stops, boardEntry.tilt.values);
  const turn = useTransform(entry, boardEntry.turn.stops, boardEntry.turn.values);
  const layers = useTransform(entry, boardEntry.layers.stops, boardEntry.layers.values);
  const result = useMemo(() => {
    const start = performance.now();
    const ranking = rank(data.products, data.stats, prefs);
    return { ranking, elapsed: performance.now() - start };
  }, [data, prefs]);
  const themes = data.themes.toSorted((a,b) => {
    const weight = (id: string) => data.stats.filter(row => row.themeId === id).reduce((n,row) => n + row.ratePer100, 0);
    return weight(b.id) - weight(a.id);
  }).slice(0,8);
  return <section id="how" className="overflow-hidden py-section">
    <div className="mx-auto max-w-wrap px-page">
      <Reveal className="mb-[clamp(40px,6vw,80px)] grid justify-items-center gap-5 text-center">
        <p className="flex items-center gap-3 font-mono text-xs tracking-[.14em] text-body uppercase before:h-px before:w-[18px] before:bg-faint">How it works</p>
        <h2 className="text-section leading-[1.1] tracking-[-.02em] text-balance">Every product breaks somehow.<br/><span className="text-body">Pick the way you can live with.</span></h2>
        <p className="max-w-[560px] text-lede leading-[1.8] text-pretty text-body">These are the eight problems Snag found in {totalReviews(data.reviewsRead)} bad reviews of three air fryers. Tap the ones you can't stand and watch the ranking change. No AI call, it re-ranks right in your browser.</p>
      </Reveal>
      <div className="flex flex-col items-center">
        <Reveal className="w-full" delay={.08}><div className={styles.stage} ref={stage} onPointerMove={event => {
          if (reduced || event.pointerType !== "mouse" || !window.matchMedia("(min-width:761px)").matches || !world.current) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const rotation = (event.clientX - bounds.left - bounds.width / 2) / bounds.width * 9;
          world.current.style.rotate = rotation + "deg";
        }} onPointerLeave={() => { if (world.current) world.current.style.rotate = ""; }}>
          <motion.div ref={world} className={styles.world} style={reduced ? undefined : { "--tilt": tilt, "--turn": turn, "--plate-gap": layers } as MotionStyle} role="group" aria-label="Problems found in critical reviews">
            <BoardPlate/>
            <div className={styles.grid}>
              {[...themes.slice(0,4), null, ...themes.slice(4)].map((theme, position) => <BoardTile key={theme?.id ?? "center"}
                theme={theme ?? undefined} pref={theme ? prefs[theme.id] : undefined} icon={theme && icons[theme.id] || undefined}
                progress={entry} position={position}
                onToggle={theme ? () => setPrefs(current => ({ ...current, [theme.id]: nextPreference(current[theme.id] ?? "annoying") })) : undefined}/>)}
            </div>
          </motion.div>
        </div></Reveal>
        <Reveal><p className="mt-1.5 text-center text-sm text-body">Tap a problem to cycle it: annoying, deal-breaker, don't care.</p></Reveal>
        <Reveal className="w-full max-w-[880px]" delay={.08}><LiveRanking {...result} products={data.products} themes={data.themes} stats={data.stats}/></Reveal>
      </div>
    </div>
  </section>;
}
