import type { Product } from "../../lib/rates";
import { productName } from "../../lib/presentation";
import { Icon } from "./Icons";

const localImage = new Set(["B0FZF445YL", "B0CSZ7WBYW", "B0C33CHG99"]);
export function ProductPhoto({ product, large = false }: { product: Product; large?: boolean }) {
  const src = product.imageUrl && (localImage.has(product.asin) ? "/products/" + product.asin + ".jpg" : product.imageUrl);
  return <span className={"grid shrink-0 place-items-center overflow-hidden rounded-cell border border-line bg-black font-mono text-body " + (large ? "size-16" : "size-10")}>
    {src ? <img src={src} className="h-full w-full object-contain" alt="" width={large ? 64 : 40} height={large ? 64 : 40}/> : product.title[0]}
  </span>;
}

export function ProductLink({ product, full = false, className = "" }: { product: Product; full?: boolean; className?: string }) {
  return <a href={"https://www.amazon.com/dp/" + product.asin} title={product.title} target="_blank" rel="noopener noreferrer"
    className={"inline-flex min-w-0 items-baseline gap-1 " + (className || "text-current hover:text-lime")}>
    {full ? "Open on Amazon" : productName(product)}<Icon name="external" className="size-3 shrink-0 text-body"/>
  </a>;
}
