"use client";
import { frequency, hitRate, productName } from "../../lib/presentation";
import { Card } from "./Card";
import { useOpenState } from "./state";

const shades = { Rare: "text-secondary", Sometimes: "text-amber", Common: "text-coral" };

export function ProblemMatrix() {
  const { board, openEvidence } = useOpenState();
  if (!board) return null;
  const { themes, products, stats } = board;
  return <Card name="ProblemMatrix" title="How they fail" id="problem-matrix">
    <p className="mb-4 text-sm text-body">Select a rate to read the reviews behind it.</p>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead><tr className="border-b border-line font-mono text-[10px] text-body uppercase">
          <th className="py-3 pr-1">Problem</th>{products.map(product => <th key={product.asin} className="px-1 py-3 font-normal" title={product.title}>{productName(product)}</th>)}
        </tr></thead>
        <tbody>{themes.map(theme => {
          const rates = stats.filter(row => row.themeId === theme.id);
          const min = Math.min(...rates.map(row => row.ratePer100));
          return <tr key={theme.id} className="border-b border-hairline last:border-0">
            <th scope="row" className="max-w-32 py-2 pr-1 font-medium" title={theme.description}>{theme.label}</th>
            {products.map(product => {
              const stat = rates.find(row => row.asin === product.asin);
              if (!stat) return <td key={product.asin}/>;
              const grade = frequency(stat.ratePer100);
              return <td key={product.asin} className="px-0.5 py-1.5">
                <button className="grid w-full rounded-cell px-1.5 py-2 text-left leading-tight transition duration-150 hover:bg-panel active:scale-[.98] sm:px-2.5"
                  aria-label={theme.label + ", " + productName(product) + ", " + hitRate(stat.ratePer100) + ". Open evidence"}
                  onClick={() => openEvidence(theme.id, product.asin)}>
                  <span className="block whitespace-nowrap">{hitRate(stat.ratePer100)}</span>
                  <span className={"mt-1 flex items-center gap-1 text-[10px] " + shades[grade]}>
                    <i className={"size-[5px] shrink-0 rounded-full " + (stat.ratePer100 === min ? "bg-lime" : "bg-current")}/>{grade}</span>
                </button>
              </td>;
            })}
          </tr>;
        })}</tbody>
      </table>
    </div>
  </Card>;
}
