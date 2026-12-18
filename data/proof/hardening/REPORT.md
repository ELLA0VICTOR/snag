# Real-world hardening

The browser reached a usable screen on all nine checks. Five of the six live categories reached a review-backed board. Running shoes reached the saved-category screen after the shortlist was paid for. Five lean comparisons are checked in alongside the previous air fryer and earbuds sessions. The spent amount was **$0.360000** against a **$0.400000** cap, leaving **$0.298081** in the Monid wallet and keeping the **$0.15** reserve intact.

## Scope results

| Scope | Result | Evidence |
| --- | --- | --- |
| 1. Model availability | PASS | Flash-Lite first, Flash next, then listed free-tier text models from the verified allowlist. One provider request at a time per Node server. Persistent review and layout caches, tested keyword fallback and fixed OpenUI Lang. The first robot run exercised both fallbacks. |
| 2. Monid guard and saved results | PASS | The wallet API returned the balance before each fresh paid run. Lean mode capped each initial review read at 20 reviews per listing. The proof set a cumulative ledger limit of $0.741919, which includes the $0.341919 baseline. Dated saved evidence or saved-category links appear when fresh evidence is unavailable. |
| 3. Committed saved categories | FAIL | Five of the six requested categories have portable sessions. Running-shoe evidence was skipped when the required $0.054 would have pushed the total from $0.360 to $0.414. |
| 4. Real-world check | FAIL on full label coverage | Nine usable screens. The seven screens with labels score at least 8/10 on the final saved data. The vague and running-shoe screens have no labels to audit. The initial robot and kids-tablet samples were below 8/10 before re-labeling. |
| 5. Forced failures | PASS | Automated tests exercise all-model 429s, a Monid BLOCKED run, a wallet below reserve, and no close saved session. They parse the rendered OpenUI program or check the actual UI notice and navigation. |

## Browser and label audit

Time to first screen is measured from navigation to the first visible CostPlan or saved-results notice in Edge at 1440 × 900. Product fit is based on the returned Amazon listing and displayed price at the time of the run. Scores measure usefulness of the final screen, with 5 being the most useful. The label score compares the actual tags against a reading of each sampled title and review. [Label-by-label notes](LABEL-CHECK.md)

| Search | What Snag showed | First screen | Products fit | Labels right | Score | New Monid | What went wrong |
| --- | --- | ---: | --- | ---: | ---: | ---: | --- |
| Robot vacuum under $300 | Lean plan and three-product board with 20 reviews each. | 12.76 s | Yes | 3/10 live → 8/10 saved | 4/5 | $0.069 | The first run fell back to keywords when model taxonomy validation failed. Short review aliases and exact-quote matching recovered the taxonomy using the same reviews. |
| Electric toothbrush | Lean plan and three-product board with 20 reviews each. | 11.04 s | Yes | 8/10 | 4/5 | $0.069 | Missed two concrete complaints, including one review in Spanish. |
| Portable blender | Lean plan and three-product board with 20 reviews each. | 12.02 s | Yes | 8/10 | 3/5 | $0.069 | Two listings were colors of the same Ninja Blast. New searches now collapse those variants before picking three products. |
| Office chair under $200 | Saved-category screen initially. After recovering the paid search result, lean plan and three-product board with 20 reviews each. | 11.44 s initially, 8.57 s on recovery | Yes on recovery | 9/10 | 4/5 | $0.069 | The search results were in a downloadable Monid output file. The fix reopened the same paid run. |
| Kids tablet | Lean plan and three-product board with 20 reviews each. | 11.55 s | Yes | 7/10 live → 8/10 saved | 4/5 | $0.069 | A concrete complaint about intrusive ads was missed. A second label pass used more explicit instructions about firsthand evidence and component failures. |
| Running shoes | Saved-category screen with links. Recovered the three search listings outside the board. | 11.49 s initially, 5.39 s on cap check | No products displayed | — | 2/5 | $0.015 | File-based output was recovered, but fetching 60 reviews would have crossed the cap. The final browser check made no additional paid calls. |
| Pasted Cosori Amazon link | Dated saved single-product board for the exact ASIN. | 0.90 s | Yes, one requested product | 8/10 | 5/5 | $0.000 | Two old labels were over-specific. |
| Something for my kitchen | Plain explanation and links to available categories. | 0.44 s | No products displayed | — | 4/5 | $0.000 | The question did not specify a product category. |
| Which air fryer should I buy? | Dated saved three-product air-fryer board. | 0.49 s | Yes | 9/10 | 5/5 | $0.000 | Saved prices and reviews reflect the capture date. |

### Listings returned

| Search | Listings and recorded prices |
| --- | --- |
| Robot vacuums | ROPVACNIC 5200Pa B0GDXV2KJ4 $137.96, Tikom G8000 Max B0DV53XDDJ $129.99, Lefant M210 B08R9LK9K3 $109.99. |
| Electric toothbrush | Aquasonic Black Series B072YVWBXH $35.95, Oral-B iO3 B0B5HRWH1S $69.99, Oral-B iO2 B0DLLGG2Z8 $49.99. |
| Portable blender | Ninja Blast black B0C2FF4JD1 $49.99, Ninja Blast cranberry B0C2FRWBD6 $39.99, Ninja Blast Max B0DB6KW9SQ $69.99. |
| Office chair | Velvet Office Desk Chair B09XR1JD6F $59.99, BestOffice B0FQDM23S4 $39.88, GTPLAYER B0GT4J72LW $79.97. |
| Kids tablet | 7-inch Android kids tablet B0CTQGMC9M $45.99, COLORROOM 10-inch B0D1BTG3RK $89.99, 7-inch Wi-Fi kids tablet B0C4T8QFSF $47.99. |
| Running shoes | Paid search returned Revolution 8 B0DPHV2SVJ $45.00, Charged Assert 9 B087TPWKFJ $39.99, and Adrenaline GTS 25 B0DM37H7G6 $109.95. None has a review board in this proof. |

## Billing and provider behavior

The Monid API confirmed **$0.658081 before** and **$0.298081 after**. All **21 billed runs** matched the ledger. Six SerpApi lookups cost $0.015 each. Fifteen Axesso reads billed $0.018 each for 20 results at $0.0009 per result. Office chair reused its $0.015 search on recovery. The remaining $0.040 under this pass's cap could cover only part of the planned running-shoe read, so the three-product read was skipped. [Monid run reconciliation](billing.json) · [Wallet endpoint documentation](https://docs.monid.ai/api/wallet.html)

The browser runs and saved-data re-labels recorded **64 generation calls** and **16 model listings**, plus the initial key inventory request. They recorded **2 HTTP 429s** and **5 HTTP 503s**. Flash-Lite provided the layouts and successful model labels. Both 429s came from the Flash fallback on the initial robot taxonomy. The alternate model chain was also attempted on that taxonomy. The UI used its fixed OpenUI layout and the 60 reviews received keyword labels. The follow-up pass corrected the published robot labels with Flash-Lite. The 503s were transient retries or unsuccessful alternate attempts. The three edge-case screens and the final cap check made zero model calls. [Live browser log](live-browser.json) · [Office-chair recovery](live-office-chair-retry-browser.json) · [Edge checks](edges-browser.json) · [Cap check](cap-browser.json) · [Robot re-label](robot-label-recheck.json) · [Tablet re-label](tablet-label-recheck.json) · [Gemini pricing](https://aistudio.google.com/docs/pricing)

When the budget cannot cover a fresh read, Snag shows a dated, compatible saved board and the reason, or links to the saved categories if there is no close match.

Running shoes still needed a review-backed saved session at the end of the original hardening pass. Lean sessions remain marked thin because they have 20 critical reviews per product and the original threshold is 40. The forced failures cover the v4 path. No keys or billing changes were needed.

All 55 tests passed. `npm run typecheck` and `npm run build` passed.

## Running-shoe follow-up

The separate $0.07 follow-up reused the recovered SerpApi shortlist after collapsing listing variants. The lean plan appeared in 7.54 seconds. The live board appeared after 79.63 seconds, including collection and labeling. Axesso returned 20 critical reviews each for Nike Revolution 8, Under Armour Charged Assert 9, and Brooks Adrenaline GTS 25. Flash-Lite built the taxonomy, labeled all 60 reviews, and composed both live views with zero 429s or 503s. The hand check scored **9/10**. [Saved session](../../sessions/demo-running-shoes-lean.json) · [Live browser log](running-shoes-live-browser.json) · [Hand check](LABEL-CHECK.md#running-shoes--910)

Three review runs billed **$0.054000** in total and each charge matched the ledger. The wallet went from **$0.298081** to **$0.244081**. Repeating `running shoes` in saved-only mode opened the dated board without new charges. The evidence drawer displayed an actual saved quote and its Axesso receipt. [Billing reconciliation](running-shoes-billing.json) · [Saved browser log](running-shoes-saved-browser.json) · [Board screenshot](running-shoes-board.png) · [Evidence screenshot](running-shoes-evidence.png)
