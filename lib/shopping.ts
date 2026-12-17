export const categories = {
  "air fryer": /air\s*fry(?:er|ers)/i,
  "wireless earbuds": /ear\s?buds|in-ear headphones/i,
  "robot vacuums": /robot(?:ic)?\s+vacuum/i,
  "electric toothbrush": /electric toothbrush|sonic toothbrush|rechargeable toothbrush|oral-b (?:pro|io)|sonicare/i,
  "portable blender": /portable blender|personal blender|blender.*(?:portable|cordless)|blendjet|ninja blast/i,
  "office chair": /office chair|desk chair|task chair|computer chair/i,
  "kids tablet": /(?:kids?|children|toddler).*tablet|tablet.*(?:kids?|children|toddler)|fire [a-z0-9 ]*kids/i,
  "running shoes": /running (?:shoes?|sneakers?)|(?:shoes?|sneakers?) (?:for )?running/i,
} as const;

export function categoryFor(question: string) {
  return Object.entries(categories).find(([, pattern]) => pattern.test(question))?.[0];
}

export const asinFrom = (value: string) => value.match(/\/(?:dp|gp\/product)\/([a-z0-9]{10})\b/i)?.[1]?.toUpperCase();

export function budgetFor(question: string) {
  const amount = question.match(/\b(?:under|below|up to|max(?:imum)?|budget(?: of)?)\s*\$\s*(\d+(?:\.\d{1,2})?)/i)?.[1];
  return amount ? Number(amount) : /\bbudget\b/i.test(question) ? 100 : undefined;
}
