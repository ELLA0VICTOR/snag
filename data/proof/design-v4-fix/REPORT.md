# Snag v4 fix pass

**FAIL on strict visual parity.** The fresh captures confirm the mobile board angle and drawer geometry. Visible differences remain in vertical framing, card heights and line wrapping across the three widths.

## Visual comparison

Edge captured 21 states per viewport at 1920 × 1080, 1440 × 900 and 390 × 844. Each of the 63 pairs uses the supplied reference and the production Snag build at the same viewport. The audit records the differences before the fixes and the remaining differences after them. The biggest remaining differences are the app's real listing names and review excerpts, the recent-search block, and the app and reference showing different preceding turns above some answers. Card heights therefore still vary, especially in the mobile evidence sheet and follow-ups. [Pairs](pairs/) · [Audit](DIFFERENCES.md)

- The mobile board settles at 38° on X and 0° on Z. Desktop measurements are within one degree of 54° on X and −45° on Z. The entry ripple and interactive tiles remain available. [390 px board](pairs/board-390.png) · [Browser measurements](visual-network-log.json)
- The evidence panel is 500 px wide with 12 px desktop insets. At 390 px it is a 374 × 692 px sheet inset by 8 px. Both use a separate scroll area and pinned footer. Real review excerpts, full listing details, and the saved Monid receipt are available inside. [Desktop drawer](pairs/drawer-1440.png) · [Mobile drawer](pairs/drawer-390.png)
- Aligned the cost plan's desktop column, mobile matrix cells, verdict facts, ranking rows, progress steps, and follow-up cards. Preserved review data, real costs, accessible product links, and the local re-rank. The saved earbuds board displays `Wireless Earbuds, Rose Gold` with the full listing title on hover. The browser verified that the board contains no ASIN text and that the drawer's listing details expose the selected product's ASIN. [Saved earbuds board](snag/checkpoint-d-live-1440.png) · [Mobile matrix](pairs/matrix-390.png)

## Models and spend

`gemini-3.5-flash-lite` ran first and composed the cost plan, results, ThemeFocus, QuoteWall and ProductDossier. `gemini-3.8-flash` remains available as fallback, with the same backoff. The complete browser flow recorded eight completions, zero normal-path 429s, zero 503s and zero Flash attempts. The two earlier verification runs also recorded zero 429s and zero 503s. Submitting the next question with Enter and waiting for the inspector to close gave the proof script a consistent focus target. [Completed flow](flow-lite.json) · [First attempt](flow-lite-first-attempt.json) · [Second attempt](flow-lite-second-attempt.json)

The final Watch demo captures added one Flash-Lite completion at each width, with zero 429s or 503s. [Capture network log](visual-network-log.json)

The single forced-Flash run exhausted five attempts on five 429s. It produced no layout for a direct comparison. This check was informational. [Forced Flash events](forced-flash.ndjson)

Setting Awkward controls to Deal-breaker moved Ninja ahead of Cosori with the browser offline. The toggle made zero `/api/chat` requests. Monid spend was **$0.0000** using saved sessions. The spend ledger matched the Checkpoint D copy byte for byte. The Gemini checks used the existing free-tier key. [Network and ranking log](flow-lite.json)

## Verification

43 tests passed. `npm run typecheck` and the production build passed. The browser checked all three widths with no page overflow. The original v4 commit `645a359` is part of the branch history.
