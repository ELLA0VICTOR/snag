# Snag design v4

**FAIL against the strict visual and two-model gate.** The app flow and new interactions work. The forced live Flash attempt exhausted its retries on HTTP 429, so a live Flash result could not be captured. The paired layouts also vary where the recorded products, quotes, counts, and longer names change the content.

## Reference and implementation

Edge opened the supplied root-level `index.html` as a file and exercised the landing, examples, Cancel, About Snag, Watch demo, and the thin, blocked, and error routes. The 63 paired captures use 1920×1080, 1440×900, and 390×844 at 100% zoom. Review of the pairs showed remaining differences in the mobile board angle, drawer density, and result and follow-up spacing. [Side-by-side screenshots](pairs/)

The supplied reference stays at the workspace root. Snag uses Tailwind v4, Inter and Geist Mono, the specified mark, the near-black and lime tokens, and Motion springs for the board, ranking, search hand-off, preferences, and drawer. The conic search border and the CTA travelling light are the two colour gradients. The source scan found zero pill badges, example chips, or heartbeat graphics. The source check searched for gradient expressions, reference-only selectors, and an HTML import. The reference file is outside the Tailwind source scan and the Next.js imports.

The board uses a scroll-linked diagonal ripple. Its outline stacks briefly spread as the tiles lift in sequence, then settle at the viewing angle. Hover lift and preference states stay independent. The landing uses a 120 ms pause before its 900 ms reveals, with extra staggering inside sections. The search hint types, pauses, erases, and rotates through examples. User input stays separate from the hint. Reduced motion shows the sections and hint immediately and disables board tilt, parallax, and ripple. [Interaction measurements](details-proof.json) · [Board ripple](board-scroll-ripple-1440.png) · [Walkthrough](v4-walkthrough.mp4)

### OpenUI mapping

FetchProgress became ReadingProgress. VerdictCard became Verdict. RankedProducts and ProductCard became RankBoard and its rows. FailureList and FailureRow became ProblemMatrix and the Priorities rail. ReceiptsPanel became Receipt. CostPlan and EvidenceDrawer kept their names.

The landing, `/app` workspace, empty state, FollowUps, CostMeter, ThemeFocus, QuoteWall, ProductDossier, saved searches, and OpenUI Lang inspector are new. The old single-page shell, arrow wordmark, candidate card grid, and separate styles and registry components were replaced. The mapping lists the component changes. [Component mapping](../../../design/mapping-v4.md)

### Listing details and recorded evidence

Rank rows, the verdict, dossier, and drawer show partial-fill stars, rating counts, and stored thumbnails or a placeholder. Product links come from ASINs. Rank rows show comparison bars and a hover or focus reason. The verdict has the recorded read date and a measured local rank time. Number tickers, skeletons, pressed states, keyboard tab stops, the slash shortcut, the drawer Escape action, and the rank live region were exercised. [Row, stars, hover reason, and shared order](rank-hover-shared-1440.png) · [Desktop drawer](snag/drawer-1440.png) · [Mobile sheet](snag/drawer-390.png)

All six products in the demo and Checkpoint D sessions supplied a listing image. The generic rose-gold earbud listing supplied no reliable brand or model, so its short display uses its ASIN. Chefman is the only demo product whose top theme is Common. Its recorded rate is 1 in 27 for Stops working and its listing rating is 4.6. The highest-rated demo product is Cosori at 4.8, so that part of the reference stat could not be reproduced from the real data. [Stat](snag/stat-1440.png) · [Saved Checkpoint D earbuds](snag/checkpoint-d-live-1440.png)

The error preview shows a failed product row. Real Monid failure and spending behavior retain Checkpoint D’s worker safeguards. The existing aggregate, rank, situation, Monid, spend, and session logic files are outside the diff. The adapter for reviewer fixtures allows explicit address-based previews.

### Browser flow

The landing hero opens `/app?q=…`; reloading runs the same question again. The board appeared on the first completed v4 result. In the production evidence flow, the board’s layout-to-render measurement was about 128 ms. Cancel returned to the empty state; About Snag returned to the landing. Watch demo and the pasted Chefman example used recorded reviews. [Browser flow log](flow-lite.json) · [Watch demo and Cancel](demo-cancel-single.json) · [Watch demo](snag/watch-demo-1440.png)

The five situations and the saved Checkpoint D comparison rendered at 1440 px. The 390 px checks fit within the viewport. Toggling Awkward controls changed the demo winner from Cosori to Ninja with zero `/api/chat` requests, on both the landing board and in the offline app check. A copied link restored the same ranking. Recent searches reopened a saved comparison without any app API request. [Visual checks and network log](visual-network-log.json)

| Question | OpenUI screen | Capture |
| --- | --- | --- |
| Which is quietest? | ThemeFocus | [Screen](ThemeFocus-1440.png) |
| Show me the worst reviews | QuoteWall | [Screen](QuoteWall-1440.png) |
| Will the Ninja last? | ProductDossier | [Screen](ProductDossier-1440.png) |

All three answers used only saved excerpts and rates. The inspector displayed the real Gemini-produced OpenUI Lang for the results and each follow-up. [Results inspector](model-wrote-results-1440.png) · [ThemeFocus inspector](model-wrote-ThemeFocus-1440.png) · [QuoteWall inspector](model-wrote-QuoteWall-1440.png) · [ProductDossier inspector](model-wrote-ProductDossier-1440.png)

## Spend and checks

Monid **$0.0000**, Gemini **$0.00** on the free tier. The Monid ledger matches the Checkpoint D copy byte for byte. Forced Flash returned **five 429s**. Flash-Lite composed the actual results and the three follow-ups and recovered from a 503 in the recorded flow. The same accepted OpenUI program was also replayed under both model names to check the interface style. [Forced Flash response](forced-flash.ndjson) · [Flash error state](flash-error-1440.png) · [Flash replay](flash-parity-1440.png) · [Flash-Lite replay](lite-parity-1440.png)

**39 unit tests passed** (31 existing and 8 new), TypeScript passed, and the production build passed. The main changes are the two Next.js pages, the component directories, the OpenUI registry, the layout formatter, the client motion constants, and the production style tokens. Older backend modules keep their existing file lengths.
