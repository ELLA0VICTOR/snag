"use client";
import { AnimatePresence, motion } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { useEffect, useRef } from "react";
import { springs } from "../../lib/motion";
import { Icon } from "../ui/Icons";

export function Drawer({ onClose, evidence = false, children }: { onClose: () => void; evidence?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const focused = useRef<HTMLElement | null>(null);
  const lastEvidence = useRef(false);
  const reduced = useClientMotion();
  const open = Boolean(children);
  const insetPanel = open ? evidence : lastEvidence.current;
  function finishClose() {
    ref.current?.close();
    focused.current?.focus();
  }
  useEffect(() => {
    if (open) lastEvidence.current = evidence;
    const dialog = ref.current;
    if (open && dialog && !dialog.open) {
      focused.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      dialog.querySelector("button")?.focus();
    }
  }, [evidence, open]);
  const mobile = typeof window !== "undefined" && matchMedia("(max-width:639px)").matches;
  const slide = mobile ? { y: "100%" } : { x: "100%" };
  return <dialog ref={ref} aria-labelledby="drawer-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onClose(); } }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    className={"fixed m-0 max-h-none overflow-visible border-0 bg-transparent p-0 text-ink backdrop:bg-black/60 backdrop:backdrop-blur-[4px] " + (insetPanel
      ? "inset-y-3 right-3 left-auto h-auto w-[500px] max-w-[calc(100vw-24px)] max-sm:inset-x-2 max-sm:top-auto max-sm:bottom-2 max-sm:h-[min(82dvh,720px)] max-sm:w-auto max-sm:max-w-none"
      : "inset-y-0 right-0 left-auto h-dvh w-[500px] max-w-full max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:h-[88dvh] max-sm:w-full")}>
    <AnimatePresence onExitComplete={finishClose}>{open && <motion.div initial={reduced ? false : slide} animate={{ x: 0, y: 0 }} exit={reduced ? { opacity: 0 } : slide}
      transition={reduced ? { duration: 0 } : springs.drawer}
      className={"relative h-full border border-line bg-card " + (evidence ? "overflow-hidden rounded-drawer shadow-[0_40px_120px_var(--color-black)]"
        : "overflow-auto rounded-l-drawer p-5 sm:p-6 max-sm:rounded-t-drawer max-sm:rounded-bl-none")}>
      <button type="button" aria-label="Close drawer" onClick={onClose}
        className={"absolute z-10 grid place-items-center border border-line text-body hover:bg-panel hover:text-ink "
          + (evidence ? "top-6 right-6 size-[38px] rounded-full" : "top-4 right-4 size-8 rounded-cell bg-raised")}>
        <Icon name="close"/>
      </button>
      {children}
    </motion.div>}</AnimatePresence>
  </dialog>;
}
