# Checkpoint D

**PASS**

## Live session

The fresh Edge browser session asked “Best budget wireless earbuds”. Live mode used a $100 ceiling for the unpriced budget question. The shortlist showed the $0.135 review estimate at Axesso’s inspected $0.0009 per-review price. The review requests began after Fetch and the browser polled the real status and counts. All three products cleared 40 critical reviews on the recent pass.

| Product | ASIN | Critical reviews | Labeled |
| --- | --- | ---: | ---: |
| TOZO A1 Wireless Earbuds Bluetooth 5.3 Light Weight in Ear Headphones | `B09FT58QQP` | 50 | 50 |
| TOZO T6 Wireless Earbuds Bluetooth 5.3 Stereo Sound in Ear Headphones | `B0F53L8J78` | 50 | 50 |
| Wireless Earbuds, Bluetooth 5.4 Headphones Bass Stereo/Clear Call,Rose Gold | `B0FHWLZLCV` | 50 | 50 |

Default order **Rose-gold wireless earbuds → TOZO T6 → TOZO A1**. Setting **Charging Failures** to Dealbreaker changed the order to **TOZO A1 → Rose-gold wireless earbuds → TOZO T6**. Both browser checks used the same saved live data. The winner-changing replay also tested Annoying and Don’t care. It issued zero API requests while offline, including zero `/api/chat` requests.

The first browser collected and labeled the reviews and received a composed board layout. Its wait for the visible board timed out during development. The same saved session rendered in a second browser run with live Gemini composition and no additional Monid calls. A subsequent layout replay exercised the winner-changing toggle without additional model calls.

Saved session `data/sessions/live-67738fac-f818-4fea-ab6d-bfcf5ca91e85.json`.

[Fresh shortlist](live-candidates.png) · [Resumed desktop board](resume/live-board.png) · [Evidence drawer](resume/live-drawer.png) · [Monid receipts](live-receipts.png) · [390 px board after re-rank](live-rerank-390.png)

[Fresh search and progress log](network-log.json) · [Resumed browser log](resume/network-log.json) · [Winner-changing offline toggle log](rerank-replay.json)

## Situation views at 1440 px

| Situation | How it was produced | Screenshot |
| --- | --- | --- |
| `clear` | Saved Axesso air-fryer session with default preferences | [Clear](clear.png) |
| `close` | Fresh wireless-earbud data, reopened with the head-to-head comparison expanded | [Close](live-close.png) |
| `thin` | Fixture using 20 saved Chefman reviews and the saved evidence for the other products | [Thin](thin.png) |
| `all_blocked` | Fixture using the saved reviews with a test histogram and Stops working set to Dealbreaker | [All blocked](all_blocked.png) |
| `single` | Pasted Cosori Amazon link in a fixture using the recorded reviews for that product | [Single](single.png) |

## Spend and models

Monid billed **$0.150000** for this session and **$0.341919** so far. The wallet went from **$0.808081** to **$0.658081**. All four receipts match the billed run IDs and amounts. The $0.50 cumulative code cap leaves $0.158081 available for later work. [Billing reconciliation](billing-check.json) · [Spend ledger copy](spend.json)

| Receipt | Run ID | Results | Billed |
| --- | --- | ---: | ---: |
| SerpApi | `01MA2TVKQCYN4JGBK4VGF2Q93F` | 1 | $0.015 |
| Amazon Reviews Scraper (Axesso) | `01MA2TYH6V22CQS5SEV9WA9A05` | 50 | $0.045 |
| Amazon Reviews Scraper (Axesso) | `01MA2TZFVJGSHBDDJEMAGB6M5E` | 50 | $0.045 |
| Amazon Reviews Scraper (Axesso) | `01MA2V0FKBKBA4HXFE508G7DP5` | 50 | $0.045 |

Gemini cost **$0.00** on the free tier. The total was **100 HTTP 429s** and **1 HTTP 503s**. Flash was tried first with backoff. Flash-Lite completed the work.

| Work | Successful model | 429s | 503s |
| --- | --- | ---: | ---: |
| Taxonomy and labels | `gemini-3.5-flash-lite` labeled 150 | 80 | 1 |
| Fresh shortlist | `gemini-3.5-flash-lite` | 5 | 0 |
| Fresh board layout | `gemini-3.5-flash-lite` | 5 | 0 |
| Resumed shortlist | `gemini-3.5-flash-lite` | 5 | 0 |
| Resumed board layout | `gemini-3.5-flash-lite` | 5 | 0 |

[Browser and model results](live-result.json)

## Implementation and checks

Live mode adds inspected search and product-link flows, persisted evidence jobs and receipts, wallet verification, and polled run progress. Axesso starts with five recent critical pages per product. Products short of 40 receive a helpful pass with duplicate review IDs merged. A blocked or insufficient-balance result persists a stop. Product details preserve the reported ratings count and leave a foreign-currency price unavailable in the USD UI.

The OpenUI Renderer also renders progress and evidence. The drawer’s close control remains above the rendered content. Rates distinguish the two TOZO models by name. The existing aggregate, situation and Section 8.4 ranking calculations were preserved.

31 tests passed, including 10 new tests. TypeScript and the production build passed. Edge verified the five situations and the live board at 390 px. This repository had no prior Git history, so the local checkpoint commit includes the existing app. The saved live session and working caches remain local.
