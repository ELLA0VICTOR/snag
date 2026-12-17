export type Histogram = Record<1 | 2 | 3 | 4 | 5, number>;
export type Product = {
  asin: string; title: string; url: string; imageUrl?: string;
  priceUsd: number | null; stars: number | null; ratingsTotal: number | null;
  ratingHistogram: Histogram | null; role: "chosen" | "alternative";
};
export type Review = {
  id: string; asin: string; title: string; text: string; rating: 1 | 2 | 3 | 4 | 5;
  date: string; verified: boolean; helpfulVotes: number; url?: string; variant?: string; runId?: string;
};
export type Theme = { id: string; label: string; description: string };
export type Label = { reviewId: string; themeIds: string[] };
export type ThemeStat = {
  themeId: string; asin: string; mentions: number; criticalSampled: number; criticalShare: number;
  ratePer100: number; thin: boolean; quoteIds: string[];
};

export function ratePer100(mentions: number, criticalSampled: number, criticalShare: number) {
  if (criticalSampled === 0) return 0;
  return Math.round(1_000 * criticalShare * mentions / criticalSampled) / 10;
}

export function computeRates(products: Product[], themes: Theme[], reviews: Review[], labels: Label[]): ThemeStat[] {
  const labelsById = new Map(labels.map(label => [label.reviewId, label.themeIds]));
  return products.flatMap(product => {
    const histogram = product.ratingHistogram;
    if (!histogram) throw new Error(`Rating histogram missing for ${product.asin}`);
    const criticalShare = histogram[1] + histogram[2] + histogram[3];
    const sample = reviews.filter(review => review.asin === product.asin && review.rating <= 3 && labelsById.has(review.id));
    return themes.filter(theme => theme.id !== "other").map(theme => {
      const matches = sample.filter(review => labelsById.get(review.id)?.includes(theme.id));
      return {
        themeId: theme.id, asin: product.asin, mentions: matches.length,
        criticalSampled: sample.length, criticalShare,
        ratePer100: ratePer100(matches.length, sample.length, criticalShare),
        thin: sample.length < 40,
        quoteIds: matches.sort((a, b) => b.helpfulVotes - a.helpfulVotes).slice(0, 5).map(review => review.id),
      };
    });
  });
}
