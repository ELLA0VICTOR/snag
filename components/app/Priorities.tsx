"use client";
import { motion } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { springs } from "../../lib/motion";
import { preferenceLabels, scores } from "../../lib/presentation";
import { Card } from "./Card";
import { useOpenState } from "./state";

export function Priorities() {
  const { board, prefs, setPref, fromQuestion } = useOpenState();
  const reduced = useClientMotion();
  if (!board) return null;
  return <Card name="Priorities" title="What you can live with" className="sm:p-5">
    <div className="grid gap-2.5">{board.themes.map(theme => {
      const active = prefs[theme.id] ?? "annoying";
      return <div key={theme.id}>
        <p className="mb-1.5 text-[13.5px]" title={theme.description}>{theme.label}</p>
        <div role="group" aria-label={theme.label + " preference"} className="grid grid-cols-3 rounded-cell border border-hairline bg-raised p-[3px]">
          {scores.map(value => <button type="button" key={value} aria-pressed={value === active} tabIndex={value === active ? 0 : -1}
            className={"relative isolate grid min-h-[30px] place-items-center rounded-[8px] px-0.5 text-[11px] leading-tight transition duration-150 active:scale-[.98] " + (value === active ? (value === "dealbreaker" ? "text-bg" : "text-ink") : "text-body hover:text-ink")}
            onClick={() => setPref(theme.id,value)} onKeyDown={event => {
              if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(event.key)) return;
              event.preventDefault();
              const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
              const index = event.key === "Home" ? 0 : event.key === "End" ? scores.length-1 : (scores.indexOf(value)+direction+scores.length)%scores.length;
              setPref(theme.id,scores[index]);
              event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button")[index]?.focus();
            }}>
            {value === active && <motion.span layoutId={reduced ? undefined : "pref-" + theme.id} transition={springs.toggle}
              className={"absolute inset-0 -z-10 rounded-[8px] " + (value === "dealbreaker" ? "bg-coral" : "border border-line bg-panel")}/>}
            {preferenceLabels[value]}
          </button>)}
        </div>
        {active === "dealbreaker" && fromQuestion.includes(theme.id) && <p className="mt-1 font-mono text-[9px] text-body uppercase">From your question</p>}
      </div>;
    })}</div>
  </Card>;
}
