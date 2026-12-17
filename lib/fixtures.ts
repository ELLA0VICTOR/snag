import { loadDemoSession } from "./store";

const fixtures = ["clear", "close", "thin", "all_blocked", "single"];
export async function situationFixture(sid: string, addressPreview = false) {
  const situation = sid.replace(/^fixture-/, "");
  if ((!addressPreview && process.env.SNAG_FIXTURES !== "1") || sid === situation || !fixtures.includes(situation)) return;
  const source = await loadDemoSession();
  const products = source.products.filter(product => situation === "single" ? product.asin === "B0C33CHG99"
    : situation === "close" ? product.asin !== "B0C33CHG99" : true).map(product => {
    if (situation === "single") return { ...product, role: "chosen" as const };
    if (situation === "all_blocked") return { ...product, ratingHistogram: { 1: 0.2, 2: 0, 3: 0, 4: 0, 5: 0.8 } };
    return product;
  });
  const kept = new Set(products.flatMap(product => Object.values(source.reviews).filter(review => review.asin === product.asin)
    .slice(0, situation === "thin" && product.asin === "B0FZF445YL" ? 20 : undefined).map(review => review.id)));
  return {
    ...source, sid, query: situation === "single" ? products[0].url : source.query,
    products, reviews: Object.fromEntries(Object.entries(source.reviews).filter(([id]) => kept.has(id))),
    labels: source.labels.filter(label => kept.has(label.reviewId)),
  };
}
