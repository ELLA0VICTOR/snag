import type { Product, Theme } from "./rates";

export type AnswerChoice = { kind: "ThemeFocus" | "ProductDossier"; id: string } | { kind: "QuoteWall" } | { kind: "results" };

export function followUpIntent(question: string, themes: Theme[], products: Product[]): AnswerChoice {
  const text = question.toLowerCase();
  if (/\b(worst|harshest|actual|negative)\b.*\b(reviews?|quotes?|complaints?)\b|\b(?:show|read|see)\b.*\b(quotes?|reviews?)\b/.test(text)) return { kind: "QuoteWall" };
  const product = products.find(item => {
    const [brand, model] = item.title.toLowerCase().split(/\s+/);
    return text.includes(item.asin.toLowerCase()) || Boolean(model && text.includes(brand + " " + model)) ||
      (brand.length >= 3 && products.filter(other => other.title.toLowerCase().startsWith(brand + " ")).length === 1 && new RegExp("\\b" + brand.replace(/[^a-z0-9-]/g, "") + "\\b").test(text));
  });
  if (product && /\b(will|last|about|details?|dossier|tell)\b/.test(text)) return { kind: "ProductDossier", id: product.asin };
  const aliases: [RegExp,RegExp][] = [
    [/quiet|noise|loud|sound/i,/quiet|noise|loud|sound/i], [/clean|wash/i,/clean|basket|tray|coating/i],
    [/charg|battery/i,/charg|battery/i], [/heat|temperatur/i,/heat|temperatur/i],
    [/controls?|button|display/i,/controls?|button|display/i], [/break|durab|wear|fail/i,/stops working|break|durab|wear/i],
  ];
  const exact = themes.find(theme => text.includes(theme.label.toLowerCase()));
  const alias = aliases.find(([pattern]) => pattern.test(text));
  const theme = exact ?? (alias && themes.find(theme => alias[1].test(theme.label)));
  return theme ? { kind: "ThemeFocus", id: theme.id } : { kind: "results" };
}
