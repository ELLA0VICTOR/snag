import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  arrow: <><path d="M3 12h17"/><path d="m14 6 6 6-6 6"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  external: <><path d="M7 17 17 7M8 7h9v9"/></>,
  check: <path d="m5 12 5 5 9-10"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  play: <path d="m8 5 12 7-12 7z"/>,
  shield: <><path d="m12 3 8 3v5c0 6-8 10-8 10s-8-4-8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
  heat: <><path d="M10 21a6 6 0 0 1-4-9c1-1 2-3 2-5 2 1 3 3 3 4 2-2 3-6 2-8 4 3 6 7 6 11a7 7 0 0 1-4 7"/><path d="M10 17c0-2 2-3 3-5 2 2 3 4 1 6"/></>,
  switch: <><path d="M4 8h16M4 16h16"/><circle cx="9" cy="8" r="3" fill="var(--color-surface)"/><circle cx="15" cy="16" r="3" fill="var(--color-surface)"/></>,
  power: <><path d="M12 3v9M7 6a8 8 0 1 0 10 0"/></>,
  tray: <><path d="m3 7 3 13h12l3-13zm5 0 2-4h4l2 4M9 13h6"/></>,
  noise: <><path d="M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></>,
  layers: <path d="m2 8 10-5 10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>,
  smell: <path d="M4 18c2-4 5-2 5-5s-3-4-3-7m6 13c2-3 4-3 4-6s-3-4-3-8m5 14c2-2 3-3 2-6"/>,
  box: <path d="M4 7 12 3l8 4v10l-8 4-8-4zm0 0 8 4 8-4m-8 4v10m-4-16 8 4"/>,
};
export function Icon({ name, className = "size-4" }: { name: string; className?: string }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name] ?? paths.box}</svg>;
}
