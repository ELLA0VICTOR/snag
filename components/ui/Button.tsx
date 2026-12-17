import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "./Icons";

const toneClasses = { white: "bg-button text-bg hover:ring-5 hover:ring-ink/8", dark: "border border-hairline bg-dark-button text-ink hover:bg-dark-hover", ghost: "text-secondary hover:text-ink" };
const sizeClasses = { small: "h-[38px] px-4 text-[13px]", normal: "h-12 px-5 text-sm", large: "h-[58px] px-6 text-base" };
function classes(tone: keyof typeof toneClasses, size: keyof typeof sizeClasses) {
  return "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium transition duration-150 active:scale-[.98] disabled:opacity-50 " + toneClasses[tone] + " " + sizeClasses[size];
}
export function Button({ children, className = "", tone = "white", size = "normal", arrow = false, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof toneClasses; size?: keyof typeof sizeClasses; arrow?: boolean;
}) {
  return <button type="button" {...props} className={classes(tone,size) + " " + className}>{children}{arrow && <Icon name="chevron" className="size-4 transition-transform group-hover:translate-x-[3px]" />}</button>;
}

export function ButtonLink({ href, children, tone = "white", size = "normal", arrow = false }: {
  href: string; children: ReactNode; tone?: keyof typeof toneClasses; size?: keyof typeof sizeClasses; arrow?: boolean;
}) {
  return <Link href={href} className={classes(tone,size)}>{children}{arrow && <Icon name="chevron" className="size-4 transition-transform group-hover:translate-x-[3px]" />}</Link>;
}
