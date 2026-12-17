export function StateWord({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "good" | "bad" | "warn" | "neutral" }) {
  return <span className={"font-mono text-xs tracking-[.1em] uppercase " + { good: "text-lime", bad: "text-coral", warn: "text-amber", neutral: "text-body" }[tone]}>{children}</span>;
}
