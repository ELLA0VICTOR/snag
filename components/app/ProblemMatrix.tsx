"use client";
import { frequency, hitRate, productName } from "../../lib/presentation";
import { Card } from "./Card";
import { useOpenState } from "./state";

const shades = { Rare: "text-body", Sometimes: "text-amber", Common: "text-coral" };
const columns = [
  "grid-cols-1 sm:grid-cols-[minmax(150px,1.2fr)_minmax(0,1fr)]",
  "grid-cols-2 sm:grid-cols-[minmax(150px,1.2fr)_repeat(2,minmax(0,1fr))]",
  "grid-cols-3 sm:grid-cols-[minmax(150px,1.2fr)_repeat(3,minmax(0,1fr))]",
];

export function ProblemMatrix() {
  const { board, openEvidence, prefs } = useOpenState();
  if (!board) return null;
  const { themes, products, stats } = board;
  const grid = "grid gap-1.5 " + columns[products.length - 1];
  return <Card name="ProblemMatrix" title="How often each problem shows up" id="problem-matrix">
    <table className="block w-full" role="table">
      <thead className="block"><tr className={grid}>
        <th scope="col" className="sr-only sm:not-sr-only"><span className="sr-only">Problem</span></th>
        {products.map(product => <th key={product.asin} scope="col" className="min-w-0 truncate px-1 pb-1.5 text-left text-[13px] font-normal text-body" title={product.title}>{productName(product)}</th>)}
      </tr></thead>
      <tbody className="grid gap-1.5">{themes.map(theme => {
        const rates = stats.filter(row => row.themeId === theme.id);
        const min = Math.min(...rates.map(row => row.ratePer100));
        return <tr key={theme.id} className={grid + (prefs[theme.id] === "dontcare" ? " opacity-50" : "")}>
          <th scope="row" className="col-span-full flex items-center px-1 pt-2.5 text-left text-[14.5px] font-normal text-secondary sm:col-span-1 sm:pt-0" title={theme.description}>{theme.label}</th>
          {products.map(product => {
            const stat = rates.find(row => row.asin === product.asin);
            if (!stat) return <td key={product.asin}/>;
            const grade = frequency(stat.ratePer100);
            const blocked = prefs[theme.id] === "dealbreaker" && stat.ratePer100 >= 3;
            return <td key={product.asin} className="min-w-0">
              <button className={"flex h-[52px] w-full flex-col justify-center gap-0.5 rounded-cell border px-[9px] text-left leading-tight transition duration-150 hover:bg-panel active:scale-[.98] sm:px-3 "
                + (blocked ? "border-coral/45 bg-coral/12" : "border-hairline bg-ink/[.025]")}
                aria-label={theme.label + ", " + productName(product) + ", " + hitRate(stat.ratePer100) + ". Open evidence"}
                onClick={() => openEvidence(theme.id, product.asin)}>
                <span className="block whitespace-nowrap text-sm sm:text-base">{hitRate(stat.ratePer100)}</span>
                <span className={"flex items-center gap-1 text-[10px] sm:text-xs " + shades[grade]}>
                  <i className={"size-[6px] shrink-0 rounded-full " + (stat.ratePer100 === min ? "bg-lime" : "bg-current")}/>{grade}</span>
              </button>
            </td>;
          })}
        </tr>;
      })}</tbody>
    </table>
    <div className="mt-4 flex flex-wrap items-center gap-x-[18px] gap-y-2 text-[12.5px] text-body">
      {(["Rare","Sometimes","Common"] as const).map(label => <span key={label} className="flex items-center gap-[7px]"><i className={"size-[7px] rounded-full bg-current " + shades[label]}/>{label}</span>)}
      <span className="flex items-center gap-[7px]"><i className="size-[7px] rounded-full bg-lime"/>Fewest reports</span>
      <span className="sm:ml-auto">Tap any cell to read the reviews</span>
    </div>
  </Card>;
}
