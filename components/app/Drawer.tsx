"use client";
import { AnimatePresence, motion } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { useEffect, useRef } from "react";
import { springs } from "../../lib/motion";
import { Icon } from "../ui/Icons";

export function Drawer({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const focused = useRef<HTMLElement | null>(null);
  const reduced = useClientMotion();
  const open = Boolean(children);
  function finishClose() {
    ref.current?.close();
    focused.current?.focus();
  }
  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) {
      focused.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      dialog.querySelector("button")?.focus();
    }
  }, [open]);
  const mobile = typeof window !== "undefined" && matchMedia("(max-width:639px)").matches;
  const slide = mobile ? { y: "100%" } : { x: "100%" };
  return <dialog ref={ref} aria-labelledby="drawer-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onClose(); } }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[500px] max-w-full overflow-visible border-0 bg-transparent p-0 text-ink backdrop:bg-black/65 max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:h-[88dvh] max-sm:w-full">
    <AnimatePresence onExitComplete={finishClose}>{open && <motion.div initial={reduced ? false : slide} animate={{ x: 0, y: 0 }} exit={reduced ? { opacity: 0 } : slide}
      transition={reduced ? { duration: 0 } : springs.drawer} className="relative h-full overflow-auto rounded-l-drawer border border-line bg-card p-5 sm:p-6 max-sm:rounded-t-drawer max-sm:rounded-bl-none">
      <button type="button" aria-label="Close drawer" onClick={onClose} className="absolute top-4 right-4 z-10 grid size-8 place-items-center rounded-cell border border-line bg-raised text-body hover:text-ink"><Icon name="close"/></button>
      {children}
    </motion.div>}</AnimatePresence>
  </dialog>;
}
