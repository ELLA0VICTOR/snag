import { computeRates } from "./rates";
import type { DemoSession } from "./store.js";

export function aggregateEvidence(session: DemoSession) {
  const reviews = Object.values(session.reviews);
  const reviewsRead = Object.fromEntries(session.products.map(product => [
    product.asin, reviews.filter(review => review.asin === product.asin).length,
  ]));
  return {
    reviewsRead,
    stats: computeRates(session.products, session.themes, reviews, session.labels),
  };
}
