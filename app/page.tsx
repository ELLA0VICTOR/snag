import { demoBoard } from "../lib/demo";
import { hitRate, topProblem, totalReviews } from "../lib/presentation";
import { loadDemoSession } from "../lib/store";
import { Cta } from "../components/landing/Cta";
import { Evidence } from "../components/landing/Evidence";
import { Footer } from "../components/landing/Footer";
import { Hero } from "../components/landing/Hero";
import { Nav } from "../components/landing/Nav";
import { ProblemBoard } from "../components/landing/ProblemBoard";
import { ScrollLitText } from "../components/landing/ScrollLitText";
import { Stat } from "../components/landing/Stat";

export default async function LandingPage() {
  const board = demoBoard(await loadDemoSession());
  const products = board.products.toSorted((a,b) => (b.stars ?? 0) - (a.stars ?? 0));
  const qualifying = products.find(product => (topProblem(board.stats,product.asin)?.ratePer100 ?? 0) >= 3);
  const product = qualifying ?? products.find(item => (topProblem(board.stats,item.asin)?.ratePer100 ?? 0) > 0)!;
  const problem = topProblem(board.stats,product.asin)!;
  const name = board.themes.find(theme => theme.id === problem.themeId)!.label;
  return <>
    <Nav/>
    <main>
      <Hero/>
      <ProblemBoard data={{ products: board.products, stats: board.stats, themes: board.themes, reviewsRead: board.reviewsRead }}/>
      <ScrollLitText rating={product.stars?.toFixed(1) ?? "high rating"} problem={name}/>
      <Stat product={product} problem={name} denominator={Math.max(1, Math.round(100 / problem.ratePer100))}/>
      <Evidence product={product} review={board.reviews[problem.quoteIds[0]]} rate={hitRate(problem.ratePer100)}
        calls={board.receipts.length} billed={board.historicalCostUsd} reviews={totalReviews(board.reviewsRead)}
        pricePerReview={board.receipts.find(receipt => receipt.priceType === "PER_RESULT")?.priceAmount ?? null}/>
      <Cta/>
    </main>
    <Footer/>
  </>;
}
