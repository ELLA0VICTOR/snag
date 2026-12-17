import { expect, it } from "vitest";
import { keywordLabel } from "../lib/keyword-label";
import type { Review } from "../lib/rates";

const review = (title: string, text: string): Review => ({ id:"one", asin:"B0C33CHG99", rating:1, date:"", verified:true, helpfulVotes:0, title,text });

it("tags firsthand failures and keeps them distinct", () => {
  expect(keywordLabel(review("Broke after a week", "It wouldn't charge. The handle snapped when I picked it up.")).themeIds)
    .toEqual(["battery-or-charging","breakage"]);
});

it("filters hypothetical risks, shipping damage and negated symptoms", () => {
  expect(keywordLabel(review("No problem yet", "Never overheated. I worried it might break. It arrived broken from shipping damage.")).themeIds).toEqual([]);
});
