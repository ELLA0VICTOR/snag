# Final upgrade pass

**Partial completion.** [The signed-out judge preview](https://snag-judge.vercel.app/) runs on Vercel Hobby with saved data. Fresh paid reads remain paused there. Four categories still have fewer than 40 distinct critical reviews per product. The paid collection, spend limit, and public quota were exercised separately in the local production app.

## Wallet and depth

The key in `.env` reached a wallet with **$1.000000** at the start. The separate key in `.env.local` still showed **$0.244081**. The pass explicitly used the $1.00 wallet and preserved both files. The provider confirmed **$0.441150** billed across **31 runs**, each matching its ledger entry. The wallet ended at **$0.558850**, above the $0.15 reserve. The remaining **$0.008850** under the pass cap is below the $0.009 estimate for another Axesso page. [Billing reconciliation](billing.json) · [Monid wallet API](https://docs.monid.ai/api/wallet.html)

| Saved category | Critical reviews per product | New Monid spend | Depth |
| --- | ---: | ---: | --- |
| Air fryers | 49 / 50 / 50 | $0.000 | Complete |
| Wireless earbuds | 50 / 50 / 50 | $0.000 | Complete |
| Robot vacuums | 40 / 40 / 40 | $0.081 | Complete |
| Running shoes | 40 / 40 / 40 | $0.099 | Complete |
| Office chairs | 33 / 37 / 31 | $0.081 | Thin |
| Electric toothbrushes | 34 / 38 / 32 | $0.054 | Thin |
| Portable blenders | 37 / 37 / 36 | $0.054 | Thin |
| Kids tablets | 34 / 36 / 32 | $0.054 | Thin |
| Unrecorded Amazon link | 20 | $0.018150 | Lean proof |

Axesso publishes a page maximum without a start-page control. Snag read the alternate helpful pages and then selected star-specific pages for remaining gaps. It retained only distinct new reviews, up to 40 per product, and kept all old labels. Some paid results overlapped the original sample. Flash-Lite labeled 317 newly retained reviews, including the 20 from the unrecorded link. The live browser and labeling logs record 39 generation calls, 12 model-list requests, zero 429s, and one 503 that cleared on retry. [Actor input documentation](https://apify.com/axesso_data/amazon-reviews-scraper) · [Unrecorded-link browser and model log](pasted-link-live-monid-local.json)

## Public limits and browser checks

The full Docker deployment is configured for two fresh searches per visitor and two globally per UTC day. A three-product search currently estimates to $0.123 including lookup when it can afford full depth, so the daily count bounds spend at the verified rates independently of the wallet checks. The live wallet and reserve are checked before paid calls. A recent match, saved category selection, and a local re-rank use no search slot. One Node instance serializes provider calls. The app shows the active stage while it waits.

| Check | Result | Desktop | 390 px |
| --- | --- | --- | --- |
| Saved air fryers | Review-backed board, arrow-key preference changes, Enter and Escape work. | [1440](local-saved-airfryer-1440.png) | [390](local-saved-airfryer-390.png) |
| Saved running shoes | Full 120-review board, keyboard evidence and focus return. | [1440](local-saved-running-shoes-1440.png) | [390](local-saved-running-shoes-390.png) |
| Fresh category search | The actual pass ledger cap refused another paid shortlist and opened dated saved evidence. | [1440](local-fresh-budget-1440.png) | [390](local-fresh-budget-390.png) |
| Unrecorded Amazon link | In the local browser on production code, the actual Monid read produced a lean, single-product board. | [1440](local-pasted-link-1440.png) | [390](local-pasted-link-390.png) |
| Vague kitchen question | One plain question and three category cards. | [1440](local-clarify-1440.png) | [390](local-clarify-390.png) |
| Daily limit | Seeded the local public-quota file with two requests. The real route displayed the limit reason and loaded the saved shoe board. | [1440](local-limit-1440.png) | [390](local-limit-390.png) |

The 12 local captures had zero page errors or console warnings. The 390 px checks confirmed no horizontal viewport overflow. The board shows the exact critical sample count and a verdict computed from the evidence, including comparative rates and price where applicable. [Browser log](local-browser.json)

## Signed-out judge preview

| Browser check | Public result | Desktop | 390 px |
| --- | --- | --- | --- |
| Saved air fryers | Passed. Keyboard re-rank and evidence use no layout request. | [1440](live-saved-airfryer-1440.png) | [390](live-saved-airfryer-390.png) |
| Saved running shoes | Passed. 120 critical reviews and the receipt are available. | [1440](live-saved-running-shoes-1440.png) | [390](live-saved-running-shoes-390.png) |
| Fresh category search | Displayed the saved comparison with a line explaining that fresh reads are paused. | [1440](live-fresh-paused-1440.png) | [390](live-fresh-paused-390.png) |
| Pasted link | A saved Cosori listing opened as a single-product board. An unrecorded link was verified against Monid locally. | [1440](live-saved-link-1440.png) | [390](live-saved-link-390.png) |
| Vague question | Passed. Three kitchen-related category cards rendered using the fixed layout. | [1440](live-clarify-1440.png) | [390](live-clarify-390.png) |
| Daily limit | The public preview is saved-only. Verified the real route’s limit response in the local production app with the daily ledger at its cap. | [1440 local](local-limit-1440.png) | [390 local](local-limit-390.png) |

Five signed-out preview checks at two widths produced ten screenshots with zero page errors or console warnings. Tapping **Air fryer** in the clarification view at 390 px opened the three-product saved board without retyping or starting a paid fetch. The public Vercel production alias serves source `e136630` with the health check, favicon, and Open Graph image over HTTPS. [Public browser log](live-browser.json) · [Category selection log](live-clarify-selection.json)

| Desktop Lighthouse | Performance | Accessibility | Best practices |
| --- | ---: | ---: | ---: |
| [Public landing page](lighthouse-live.json) | 91 | 100 | 100 |
| [Public running-shoes board](lighthouse-live-board.json) | 94 | 100 | 100 |

The first local audit found unsupported star-rating labels and low contrast during the scroll reveal. The fix kept the scroll effect and raised unlit text to readable contrast. Rating icons now have a valid accessible role. [Initial local audit](lighthouse-local.json)

## Enable the persistent live deployment

The authenticated Northflank CLI could see Cue in Default. Its GitHub installation listed Cue only, and Northflank rejected the archive build because bundle builds are unavailable on this account. The production Docker image returned a healthy response, and a file written by the app user to the mounted volume survived a container restart. [Deployment runbook](../../../design/deploy.md) · [Northflank service documentation](https://northflank.com/docs/v1/application/getting-started/build-and-deploy-your-code)

1. Open [GitHub’s installed apps settings](https://github.com/settings/installations), select **Northflank → Configure**, add `ELLA0VICTOR/snag` to the permitted repositories, then save.
2. Open **Northflank → Default → Create service → Combined service**. Choose `ELLA0VICTOR/snag`, branch `main`, `/Dockerfile`, and a single Sandbox instance. Add public HTTP port `3000` and a readiness check at `/api/health`.
3. Mount included persistent storage at `/var/lib/snag` and set the runtime variables in the runbook. Enter the provider keys in Northflank’s runtime secret settings. If the workspace requires a payment method or paid storage, keep using the public saved preview.

Verification finished with 59 tests passing and a green TypeScript check and production build. Both local environment files are ignored. The configured provider keys were checked against Git history and the proof files without printing their values.
