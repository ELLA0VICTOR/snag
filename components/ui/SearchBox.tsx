"use client";
import { motion } from "motion/react";
import { useClientMotion } from "./useClientMotion";
import { useEffect, useId, useState } from "react";
import { duration, ease, searchHintTiming } from "../../lib/motion";
import { exampleQuestion, searchHints } from "../../lib/presentation";
import { Icon } from "./Icons";
import styles from "./SearchBox.module.css";

export function SearchBox({ onSearch, compact = false, typewriter = false, autoFocus = false, hints = searchHints }: {
  onSearch: (value: string) => void; compact?: boolean; typewriter?: boolean; autoFocus?: boolean; hints?: string[];
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const reduced = useClientMotion();
  const animated = typewriter && !reduced;
  const placeholder = hints[0] ?? exampleQuestion;
  const prompt = useSearchHint(hints, animated && !value);
  useEffect(() => {
    if (autoFocus && matchMedia("(pointer:fine)").matches) document.getElementById(id)?.focus({ preventScroll: true });
  }, [autoFocus, id]);
  return <motion.form role="search" layoutId={reduced ? undefined : "snag-search"} transition={{ duration: duration.search, ease: ease.out }}
    className={styles.box + " relative w-full rounded-full bg-line p-px"} autoComplete="off"
    onSubmit={event => { event.preventDefault(); onSearch(value.trim() || placeholder); setValue(""); }}>
    <div className={"relative flex items-center gap-3 rounded-full pl-[17px] pr-[5px] ring-inset focus-within:ring-1 focus-within:ring-hairline " + (compact ? "h-[42px] bg-surface" : "h-[58px] bg-black sm:h-[66px] sm:pl-[23px] sm:pr-[7px]")}>
      <Icon name="search" className="size-5 shrink-0 text-body"/>
      <label htmlFor={id} className="sr-only">What are you shopping for?</label>
      <div className="relative min-w-0 flex-1 text-left">
        <input id={id} name="q" data-search-input className={"w-full bg-transparent outline-none placeholder:text-body focus-visible:outline-none " + (compact ? "text-[15px]" : "text-base sm:text-[18px]")}
          maxLength={2000} enterKeyHint="search" placeholder={animated ? " " : placeholder} spellCheck={false} value={value} onChange={event => setValue(event.target.value)}/>
        {animated && !value && <span data-search-hint className={"pointer-events-none absolute inset-0 truncate tracking-[-.01em] text-faint " + (compact ? "text-[15px]" : "text-base sm:text-[18px]")} aria-hidden="true">
          {prompt}<i className={styles.caret + " ml-0.5 inline-block h-[1em] w-px translate-y-0.5 bg-lime"}/>
        </span>}
      </div>
      <button className={"group inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-button font-medium text-bg transition duration-150 hover:ring-5 hover:ring-ink/8 active:scale-[.98] " + (compact ? "size-9 sm:w-auto sm:px-4" : "size-12 sm:h-[52px] sm:w-auto sm:px-5")} aria-label="Snag it">
        <span className="hidden sm:inline">Snag it</span><Icon name="chevron" className="size-4 transition-transform group-hover:translate-x-[3px]"/>
      </button>
    </div>
  </motion.form>;
}

function useSearchHint(hints: string[], enabled: boolean) {
  const [prompt, setPrompt] = useState("");
  useEffect(() => {
    if (!enabled || !hints.length) return;
    let phrase = 0;
    let length = 0;
    let erasing = false;
    let timer: number;
    function tick() {
      const hint = hints[phrase];
      length += erasing ? -1 : 1;
      setPrompt(hint.slice(0,length));
      let pause = erasing ? searchHintTiming.erase : searchHintTiming.type + Math.random() * searchHintTiming.variation;
      if (!erasing && length === hint.length) {
        erasing = true;
        pause = searchHintTiming.full;
      } else if (erasing && length === 0) {
        erasing = false;
        phrase = (phrase + 1) % hints.length;
        pause = searchHintTiming.empty;
      }
      timer = window.setTimeout(tick,pause);
    }
    tick();
    return () => window.clearTimeout(timer);
  }, [enabled,hints]);
  return prompt;
}
