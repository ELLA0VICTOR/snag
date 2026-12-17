export function MonoTag({ name }: { name: string }) {
  return <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] tracking-[.08em] text-body before:size-[5px] before:rounded-[1.5px] before:bg-faint">OpenUI · {name}</span>;
}
