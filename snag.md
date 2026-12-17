# Snag: build document for Burn The Chat (OpenUI)

Hand this whole file to Codex. It is meant to be enough to build, test, record and submit the entry with no other context.
Written 2026-12-17 (WAT). Facts marked "checked" were read on the organizer or vendor page on Dec 16-17, 2026. Facts marked "unconfirmed" must be checked before relying on them.

---

## 0. Sign-ups from Nigeria: what we use and what we avoid

Victor's rule: any sign-up that needs a card or is closed to Nigeria is a blocker. Nothing below needs a card.

| Service | Needed? | Card or country block? | Evidence |
|---|---|---|---|
| Monid (live review and product data) | Yes | No card at sign-up. Sign-in page offers GitHub, Google or email/password, with no country field. New accounts get $1 free credit; the hackathon page offers $10 for new accounts (claim form not yet seen). Top-ups go through Stripe or USDC (x402), and we will NOT top up. | Checked: app.monid.ai sign-in page (opened Dec 17, no account made); docs.monid.ai/api/wallet.html says top-ups use Stripe; third-party reviews say $1 signup credit, $5 minimum top-up. |
| Google Gemini API (the AI model) | Yes | Nigeria is on Google's list of supported countries. Free tier keys from Google AI Studio need no billing. | Checked: aistudio.google.com/docs/available-regions.md lists Nigeria. |
| OpenUI libraries (npm packages) | Yes | Open source, no account needed. | Checked: github.com/thesysdev/openui README. |
| OpenUI Cloud (hosted gateway, free plan 3K calls/month) | No | Not needed: we call Gemini directly. Card requirement unknown, so we avoid it. | Checked: thesys.dev/pricing (card not stated). |
| Nebius Token Factory | No, never | Earlier notes found Nebius billing does not allow Nigeria. Do not sign up, do not use. | Project notes, Dec 2026. |
| Vercel (optional live link) | Optional | Hobby plan is free, GitHub sign-in. Skip if it asks for a card; the live link is optional for Application entries. | Unconfirmed for Nigeria; optional. |
| Burn The Chat entry form | Yes | Free; country eligibility in the rules panel could not be read by our tools. | Unconfirmed: ask in the organizer Discord if worried. |

Bottom line: Monid and Gemini both work from Nigeria with no card. If Monid's sign-up ever asks for a card, stop, and fall back to Repack (Section 15) or a pasted-review demo, because Best Use of Monid needs real Monid calls.

Money rule: Victor does not spend money. Budget is the free Monid credit only ($1, plus $10 if the hackathon claim works). Set a Monid budget cap (Section 7.4).

---

## 1. The idea in plain words

Star ratings hide how a product fails. A 4.5-star air fryer can still have a coating that peels for 1 in 20 owners.

Snag answers a buying question with an interface instead of an essay. You paste an Amazon link or ask "which air fryer under $100?". It shows that product and 2 alternatives, and a shared list of the ways they fail (for example "coating peels", "stops heating", "plastic smell"). Each failure shows how often it is reported per 100 reviews, with real quotes. You mark each failure as Dealbreaker, Annoying, or Don't care. The ranking and the verdict (Buy, Switch, Wait) update instantly, in your browser, with no new AI call. Every number opens the reviews behind it and a receipt of the Monid call that fetched them (tool, cost, time).

One-line pitch for the form: "Star ratings hide how products fail. Snag shows the failures from real reviews and lets you decide which ones you'd care about."

Why it should win:
- **Usefulness:** people buy things every week and money is at stake. Fits the Application brief "useful people return to".
- **Interface fit:** weighing failures is a set of choices, which a chat essay can't hold; toggles that re-rank are the right shape.
- **Best Use of Monid ($1,500 cash):** the decision depends entirely on live Monid data, and the app shows each priced Monid call before and after it runs.

Closest existing products: Amazon "Customers say" AI summaries and Rufus; ChatGPT shopping research; review summarizers like ReviewAI. None let the buyer weight failure modes and re-rank alternatives on them with counts and sources. Say this in the README.

---

## 2. Competition facts (checked unless marked)

- Event: Burn The Chat, OpenUI Buildathon by Thesys. Site: https://www.burnthechat.com/
- Dates on the homepage: entries open Dec 8, 9:00 AM PT; entries close Dec 20; voting closes Dec 21; winners Dec 22. Exact closing time is NOT shown (unconfirmed). The planning brief says Dec 20, 23:59 PT, which is Mon Dec 21, 08:59 WAT. Because the time is unconfirmed, **submit by Sat Dec 19, 21:00 WAT** and treat Dec 20 as buffer only.
- Edits allowed until submissions close.
- Track: **Application**. Judged 1-5 on usefulness, interface fit, UX polish. Judges may move a build to another track. Prize: 14-inch MacBook Pro M5 Max (hardware; shipping to Nigeria unconfirmed).
- **Best Use of Monid:** $1,500 cash, any track, stacks with a track prize. Select it on the entry and show the Monid use in the demo video.
- Hottest Build: most valid upvotes on the leaderboard (PS5 bundle, hardware). Keep the leaderboard option on.
- OpenUI Cloud credit: $100 for the first 150 makers with an accepted build (credit, not cash).
- Entry needs: name, one-line description, track, repo or package link, demo video about one minute. Live link optional for Application.
- **Required public post:** after saving the build, publish a live post on X or LinkedIn tagging @openuidev / OpenUI with the project link. Clicking Share is not enough; the post must be live. This is Victor's step.
- Solo or team, free, no build limit. Rules panel (eligibility by country, shipping, cash alternatives) could not be read: unconfirmed.

---

## 3. Stack and accounts

- OS: Windows. Node 22 LTS, npm. Git. VS Code or any editor.
- Framework: whatever `npx @openuidev/cli@latest create --name snag` scaffolds (expected Next.js + React). Also install the OpenUI agent skill so Codex has exact APIs: `npx skills add thesysdev/skills`.
- OpenUI packages: `@openuidev/react-lang` (Renderer, defineComponent, hooks, prompt generation), `@openuidev/react-ui` (prebuilt library and chat layout).
- Model: Gemini via its OpenAI-compatible endpoint, `https://generativelanguage.googleapis.com/v1beta/openai/`, with the OpenAI SDK (or the scaffold's provider setting). List models with the key and use the current Flash model. Free tier has per-minute and per-day limits: batch labeling calls and cache results.
- Data: Monid HTTP API, `https://api.monid.ai/v1`, Bearer key.
- Tests: Vitest.
- Secrets in `.env.local` (git-ignored):
  - `MONID_API_KEY=...`
  - `GEMINI_API_KEY=...`
  - `GEMINI_MODEL=<current flash model id>`
  - `DEMO_MODE=1` (serve recorded review data and use the Gemini free tier for layout composition)
- Repo name: `snag`, public on GitHub under ELLA0VICTOR, MIT license.

Do not use the API key in the browser. All Monid and Gemini calls go through server routes.

---

## 4. User flow (what the judge sees)

1. **Ask.** Chat box: "Which air fryer under $100 for a family of 4?" or a pasted Amazon product link.
2. **Candidates (streamed UI).** The model composes a "Candidates" view with product cards and a **Fetch evidence** plan card. Axesso returns up to about 50 critical reviews per product at $0.0009 per review. Demo mode displays the live estimate and the zero-cost cached action.
   - Link pasted: that product plus 2 alternatives from a Monid Amazon search on its category and price band.
   - Question: top 3 matching products from a Monid Amazon search, filtered to the stated budget.
3. **Fetch.** Clicking runs the review fetch (Mutation). Progress shows per product: reviews read, cost so far.
4. **Board (streamed UI).** After labeling, the model composes the decision board:
   - Verdict card at top (Buy / Switch / Wait, with the product name).
   - Failure list: each row = failure name, a one-line plain description, rate per 100 reviews for each of the 3 products (bars), and a 3-way toggle Dealbreaker / Annoying / Don't care (default Annoying).
   - Product cards re-ordered by score, each with its top 2 failures.
   - Evidence drawer: tap any rate to see the real quotes (title, text excerpt, stars, date, verified flag, link to the review on Amazon) and the Monid receipt.
   - Data receipts panel: every Monid call with tool, endpoint, price, actual cost, results, start and finish time, run ID.
5. **Decide.** Toggling any row re-ranks products and updates the verdict instantly (no model call). A small line under the verdict says "Re-ranked in your browser, no AI call".
6. **Follow-up.** Buttons that send to the assistant (`@ToAssistant`), for example "Find a 4th option without coating problems" or "Explain why B wins"; the model answers with new UI, never with a wall of text.

Different compositions the model must produce (this is what "interface fit" judges look for):
- **Clear winner:** compact verdict, one-tap "Why" expansion.
- **Close call:** side-by-side comparison of the top 2 on the user's dealbreakers.
- **Thin evidence** (fewer than 40 critical reviews for a product): warning callout and a priced "Read 5 more pages" button.
- **Everything fails a dealbreaker:** Wait verdict, with the dealbreaker that blocks all 3 and a button to search for a 4th product that avoids it.
- **Single product only** (no alternatives found): verdict is Buy or Skip for that product, with its failures.

---

## 5. Architecture

```
Browser (React + OpenUI Renderer)
  ├─ chat input → POST /api/chat (streams OpenUI Lang from Gemini)
  ├─ Renderer toolProvider:
  │    get_candidates(sid)            → GET  /api/session/:sid/candidates
  │    fetch_evidence(sid, pages)     → POST /api/session/:sid/evidence   (runs Monid + labeling)
  │    get_board(sid)                 → GET  /api/session/:sid/board      (themes, rates, quotes, receipts)
  │    rank(sid, prefs...)            → computed IN THE BROWSER from the cached board (lib/rank.ts)
  │    get_quotes(sid, theme, asin)   → from cached board, in the browser
  │    get_receipts(sid)              → from cached board
  └─ onAction: continue_conversation → next /api/chat turn; open_url → window.open

Server
  ├─ /api/chat: builds system prompt from the component library + situation summary; streams Gemini output
  ├─ lib/monid.ts: discover / inspect / run / poll runs; records receipts
  ├─ lib/pipeline.ts: search → products → reviews → taxonomy → labels → aggregate
  ├─ lib/label.ts: Gemini JSON calls (taxonomy proposal, batch labeling)
  ├─ lib/aggregate.ts: counts, rates per 100, sample sizes (pure)
  └─ data/sessions/<sid>.json: everything cached per session (reviews, labels, receipts)
```

Key rule: **the model never writes numbers.** It writes layout and words. All numbers (prices, rates, counts, costs, times) come from Query results backed by the server's computed data. Components take ids (`asin`, `themeId`) and read values from Query results.

---

## 6. Data model (TypeScript)

```ts
type Receipt = {
  runId: string; provider: string; endpoint: string; label: string; // e.g. "Amazon Reviews Extractor"
  priceType: "PER_CALL" | "PER_RESULT"; priceAmount: number; flatFee: number | null;
  estimatedCostUsd: number; actualCostUsd: number | null; // from billing.actualCost (micro-dollars / 1e6), fall back to calculatedCost
  resultCount: number | null; startedAt: string; finishedAt: string | null;
  status: "COMPLETED" | "FAILED" | "RUNNING" | "BLOCKED"; providerHttpStatus: number | null;
  cached: boolean; // true if served from data/sessions, shown as "cached from <time>"
};

type Product = {
  asin: string; title: string; url: string; imageUrl?: string;
  priceUsd: number | null; stars: number | null; ratingsTotal: number | null;
  ratingHistogram: { 1: number; 2: number; 3: number; 4: number; 5: number } | null; // shares 0..1
  role: "chosen" | "alternative";
};

type Review = {
  id: string; asin: string; title: string; text: string; rating: 1|2|3|4|5;
  date: string; verified: boolean; helpfulVotes: number; url?: string; variant?: string;
};

type Theme = { id: string; label: string; description: string }; // id: kebab-case, e.g. "coating-peels"

type Label = { reviewId: string; themeIds: string[] }; // [] = none of the themes

type ThemeStat = {
  themeId: string; asin: string;
  mentions: number;            // labeled critical reviews mentioning the theme
  criticalSampled: number;     // critical reviews read for this product
  criticalShare: number;       // share of all ratings that are 1-3 stars (from histogram)
  ratePer100: number;          // see Section 8
  thin: boolean;               // criticalSampled < 40
  quoteIds: string[];          // up to 5, most helpful first
};

type Board = {
  sid: string; query: string; category: string; budgetUsd?: number;
  products: Product[]; themes: Theme[]; stats: ThemeStat[];
  reviews: Record<string, Review>; receipts: Receipt[];
  situation: "clear" | "close" | "thin" | "all_blocked" | "single";
  createdAt: string;
};

type Pref = "dealbreaker" | "annoying" | "dontcare";
```

---

## 7. Monid integration

### 7.1 API calls (checked on docs.monid.ai)

- Discover: `POST /v1/discover` body `{ "query": "amazon product reviews", "limit": 5 }` → results with provider, endpoint, description, price.
- Inspect: `POST /v1/inspect` body `{ "provider": "...", "endpoint": "..." }` → `inputSchema`, `price { type, amount, flatFee }`, `docUrl`.
- Run: `POST /v1/run` body `{ "provider": "...", "endpoint": "...", "input": { ... } }`.
  - 200 = done (sync), result in `output`, cost in `billing` (micro-dollars).
  - 202 = async: poll `GET /v1/runs/{runId}` every 5 s until `COMPLETED` or `FAILED` (most finish within 120 s).
  - Check both `status` and `providerResponse.httpStatus`. Provider errors are not charged. A budget block returns HTTP 200 with status `BLOCKED`: handle it.
- Headers: `Authorization: Bearer <MONID_API_KEY>`, `Content-Type: application/json`.

### 7.2 Tools to use (from monid.ai/tools/amazon, checked Dec 16-17)

| Purpose | Provider | Endpoint | Price |
|---|---|---|---|
| Find candidates | serpapi | `/amazon/search` | $0.015 per call |
| Product details, rating histogram | litescrape | `/amazon/product` | $0.00015 per call |
| Product details (fallback) | serpapi | `/amazon/product` | $0.015 per call |
| Reviews | apify | `/web_wanderer/amazon-reviews-extractor` | $0.00002 + $0.0007 per review |

Provider slugs above are as shown on the Monid catalog page; confirm each with Discover and Inspect at startup and use the returned values. Never hardcode an input field name without checking `inputSchema` first.

Reviews extractor inputs (from the Apify listing; exact keys come from Inspect): product ASINs or URLs, pages per product (1-10, 10 reviews per page), rating filter (includes `critical`), sort (`helpful` or `recent`), include keywords, verified only, include variants, Amazon region (amazon.com). Output per review includes reviewId, reviewTitle, reviewText, rating, reviewDate, verifiedPurchase, helpfulVoteCount, reviewUrl, variant, plus product fields averageRating, totalRatings, ratingSummary (histogram) and Amazon's own `aspects` data.

Default fetch: rating filter `critical`, sort `recent`, 10 pages (up to 100 critical reviews per product), verified only false, region amazon.com. If fewer than 40 come back, run a second pass with sort `helpful` and merge by reviewId.

Use the product histogram (`ratingSummary`) to compute `criticalShare`. If the reviews output lacks it, get it from `/amazon/product`.

### 7.3 Showing Monid in the product (this wins or loses the $1,500)

- Before the fetch: plan card shows the tool name, endpoint, price from Inspect and estimated total (`flatFee + amount × expected results`, summed over products). Button label includes the estimate.
- During: per-product progress with live cost.
- After: Data receipts panel listing every run (tool, endpoint, price, actual cost, results, start/finish time, run ID). Total spent for this decision at the top.
- Every rate in the board links to its quotes and the receipt of the run that fetched them.
- The demo video must show: the plan card with price, the click, the receipts panel, and a quote opened from a rate.

### 7.4 Spend control

- Victor sets a workspace budget in the Monid app (Budgets page): $2 per day, and a per-run cap of $0.20. (His step; Section 17.)
- Code-level guard: refuse any fetch whose estimate is over $0.50, and keep a running total in `data/spend.json`; stop all live calls when the total reaches $0.80 if only the $1 credit exists, or $9 if the $10 claim worked.
- Cache every Monid response to `data/sessions/<sid>.json` and to `data/monid-cache/<hash>.json` keyed by provider + endpoint + input. Same input = no new spend. Label cached data in the UI as "cached from <date time>".

---

## 8. Failure themes and the per-100 rate

### 8.1 Taxonomy (one per session, shared across the 3 products)

1. Take up to 60 critical reviews spread evenly across the 3 products.
2. Gemini JSON call: "Propose 6 to 10 product failure themes that buyers report. Each: id (kebab-case), label (2-4 words, plain), description (one sentence). Only problems with the product or delivery, not praise. Merge near-duplicates." Validate with Zod.
3. Always add `other` internally (not shown as a row).

### 8.2 Labeling

- Batch 25 reviews per Gemini call, JSON output `[{ "reviewId": "...", "themeIds": ["..."] }]`, temperature 0. A review can have 0 to 3 themes. Retry once on invalid JSON; on second failure, label that batch `[]` and record it.
- Respect the free-tier limits: queue calls, at most 1 in flight, back off on 429.
- Cache labels per review id.

### 8.3 Rate per 100 reviews (computed in code, never by the model)

For product p and theme t:
- `share_t = mentions(p,t) / criticalSampled(p)` (share of critical reviews that mention t)
- `criticalShare(p)` = share of all ratings at 1-3 stars, from the product histogram
- `ratePer100(p,t) = 100 × criticalShare(p) × share_t`, rounded to 1 decimal

Meaning shown in the UI: "About 4.2 in 100 reviews report this." Tooltip: "Estimated from 96 critical reviews and the product's star histogram. Reviews with 4-5 stars rarely report failures, so they are counted as zero." If `criticalSampled < 40`, mark thin and show the sample size in amber.

### 8.4 Ranking (lib/rank.ts, pure, runs in the browser)

- Weights: dealbreaker = 10, annoying = 2, don't care = 0.
- `penalty(p) = Σ_t weight(pref_t) × ratePer100(p,t)`.
- A product is **blocked** if any dealbreaker theme has `ratePer100 ≥ 3.0`.
- Order: unblocked before blocked. Within the unblocked group, prefer the lowest sum of rates across the selected dealbreaker themes, even below the 3.0 blocking threshold. Then use the lowest weighted penalty, higher stars, and more ratings. Blocked products are ordered by weighted penalty, higher stars, and more ratings.
- Verdict:
  - **Buy <chosen>** if the chosen product (or the top product when no product was pasted) is first and unblocked.
  - **Switch to <X>** if another product is first, unblocked, and its penalty is at least 25% lower than the chosen product's.
  - **Wait** if all 3 are blocked, or the top product is thin.
  - Otherwise **Buy <top>** with the note "close call".
- Output: ordered ASINs, combined dealbreaker rate and weighted penalty per product, blocked flags, verdict, and structured verdict reason (the UI writes the sentence from a template).

Unit tests: exact threshold (3.0 blocks, 2.9 doesn't), all don't-care (falls back to stars), all blocked (Wait), tie handling, thin evidence, single product.

---

## 9. OpenUI component library

Define with `defineComponent` and Zod (check exact API in the scaffold and the skill). Components read numbers from Query results by id.

| Component | Props (Zod) | Behaviour |
|---|---|---|
| `VerdictCard` | `rank` (query result) | Shows Buy / Switch / Wait, product name, one reason line from template, "Re-ranked in your browser" note |
| `ProductCard` | `asin`, `board`, `rank` | Image, title, price, stars, ratings count, position badge, blocked badge, top 2 failures with rates |
| `FailureRow` | `themeId`, `board`, `pref` ($var) | Label, description, 3 small bars (one per product, colored by product), 3-way toggle bound to `pref` |
| `PrefToggle` | `value` ($var) | Segmented control: Dealbreaker / Annoying / Don't care; keyboard accessible (arrow keys), uses `useStateField` |
| `EvidenceDrawer` | `themeId`, `asin`, `board` | Up to 5 quotes: stars, date, verified, title, excerpt (max 280 chars), link to Amazon review; receipt line of the run |
| `CostPlan` | `candidates`, `estimate` | Tool name, endpoint, price per review, estimated total; Fetch button runs the Mutation then refreshes the board |
| `FetchProgress` | `sid` | Per-product reviews read and cost, polls every 2 s while running |
| `ReceiptsPanel` | `board` | Table of Monid runs, total spent |
| `ThinNotice` | `asin`, `board` | Amber callout with sample size and a priced "Read more pages" button |
| `CompareTwo` | `asinA`, `asinB`, `board`, `rank` | Side-by-side on the user's dealbreakers (close-call layout) |

Built-ins from `@openuidev/react-ui` are fine for Stack, Callout, Table, Button, Select.

### 9.1 Reactive re-rank (no model call)

The model declares one state variable per theme and passes them all to a Query whose tool runs in the browser:

```
$p_coating_peels = "annoying"
$p_stops_heating = "annoying"
$p_plastic_smell = "annoying"
board = Query("get_board", {sid: "S123"}, {themes: [], products: []})
rank = Query("rank", {sid: "S123", coating_peels: $p_coating_peels, stops_heating: $p_stops_heating, plastic_smell: $p_plastic_smell}, {order: []})
r1 = FailureRow("coating-peels", board, $p_coating_peels)
...
verdict = VerdictCard(rank)
root = Stack([verdict, r1, r2, r3, products, receipts])
```

The `rank` tool in `toolProvider` calls `lib/rank.ts` on the board already loaded in the browser. Changing a toggle updates the `$p_...` variable, which re-runs the `rank` Query locally (OpenUI reactive state docs: changing a variable re-runs queries that use it, with no model call). Confirm in the network tab during testing that no `/api/chat` request fires on toggle. This is the core of the demo.

Session id and theme ids are given to the model in the system prompt's situation block; the model must copy them exactly. Validate: if the stream references an unknown theme id or asin, the renderer shows nothing for that element and the server logs it.

### 9.2 System prompt

Generate the component part from the library (OpenUI prompt generation). Add:
- "You compose decision interfaces for shoppers. Never write numbers, prices, counts, rates or costs. Every number must come from a Query result."
- "Use the situation block. For 'clear' use VerdictCard first and keep it compact; for 'close' include CompareTwo; for 'thin' include ThinNotice for each thin product; for 'all_blocked' show the Wait layout and a @ToAssistant button to search for a 4th product avoiding the blocking failure; for 'single' show Buy/Skip for one product."
- "Default every preference to annoying. Put the 3 failures with the highest average rate first."
- "Keep text short: labels and one-line descriptions only."
- Situation block (server-generated JSON): sid, query, products (asin, short title), themes (id, label), situation, thin asins.

---

## 10. Server routes

- `POST /api/chat`: `{ messages, sid? }`. If no sid: create session, run candidates step (search or product + alternatives), then stream the Candidates UI. If sid with board ready: stream the Board UI. Follow-ups: stream new UI for the follow-up.
- `GET /api/session/:sid/candidates`: products + plan estimate.
- `POST /api/session/:sid/evidence`: `{ pages?: number }`. Runs reviews fetch for all products (parallel per product, but Monid runs polled), then taxonomy, labeling, aggregate. Returns `{ status }`. Idempotent: if cached, return cached.
- `GET /api/session/:sid/progress`: per product reviews read, cost so far, stage.
- `GET /api/session/:sid/board`: Board JSON.
- `DEMO_MODE=1`: product and evidence routes serve the recorded Axesso session, including the saved labels. Chat uses the Gemini free tier to compose layouts with a Flash-Lite fallback and a visible retry when the models are unavailable. The UI shows a "Demo data recorded <date>" banner.

---

## 11. Repo layout

```
snag/
  app/
    page.tsx                 chat + Renderer
    api/chat/route.ts
    api/session/[sid]/candidates/route.ts
    api/session/[sid]/evidence/route.ts
    api/session/[sid]/progress/route.ts
    api/session/[sid]/board/route.ts
  components/                OpenUI components (Section 9)
  lib/
    library.ts               createLibrary / prompt generation
    monid.ts                 discover, inspect, run, poll, receipts, cache, spend guard
    pipeline.ts              candidates, reviews, histogram
    label.ts                 Gemini taxonomy + labeling (Zod-validated JSON)
    aggregate.ts             ThemeStat, ratePer100 (pure)
    rank.ts                  penalty, blocked, verdict (pure)
    situation.ts             clear / close / thin / all_blocked / single
    store.ts                 data/sessions read/write
  data/
    sessions/                cached sessions (demo ones committed, live ones git-ignored)
    monid-cache/             git-ignored
  scripts/
    proof.ts                 the 90-minute test (Section 12)
    record-demo-session.ts   creates data/sessions/demo-airfryer.json from live calls
  tests/
    rank.test.ts  aggregate.test.ts  monid.test.ts (mocked)  situation.test.ts
  .env.example  .gitignore  README.md  LICENSE (MIT)
```

`.gitignore` must include `.env*` (except `.env.example`), `data/monid-cache/`, `data/sessions/live-*`, `data/spend.json`, `node_modules`.

---

## 12. The 90-minute test (do this first, before any UI)

Goal: prove the data is good enough. Script: `scripts/proof.ts`, run with `npx tsx scripts/proof.ts`.

Steps:
1. Discover `"amazon product reviews"` and `"amazon product search"`; Inspect the reviews extractor, product and search endpoints; print input schemas and prices. Cost: free.
2. Search Amazon for "air fryer" (one call, $0.015). Pick 3 products under $100 with at least 1,000 ratings.
3. Reviews: rating filter critical, sort recent, 10 pages, for each of the 3. Expected cost about $0.21 for 300 reviews. Print count per product and actual cost from billing.
4. If any product has fewer than 40: second pass sort helpful, merge by id. Print new counts.
5. Taxonomy + labeling with Gemini on those reviews. Print themes and rates per 100 per product.
6. Run `rank()` with all annoying, then with the highest-rate theme of the top product set to dealbreaker. Print both orders.

Pass if all are true:
- At least 40 critical reviews per product for all 3 products.
- Labels look right on a hand check of 20 reviews (at least 16 correct).
- Setting one theme to dealbreaker changes the top product.
- Total Monid spend under $0.50.

Fail actions:
- Under 40 reviews after both passes: try another category with more reviews (robot vacuums, wireless earbuds) once. Still failing: stop and report to Victor; fallback is Repack (Section 15).
- Labels poor: tighten the prompt and labels per batch to 15; retry once.
- Toggle never changes the top product in the chosen category: pick a category where products differ (earbuds usually do) and record that one.

Save the output JSON as `data/sessions/demo-airfryer.json` (or the category used). That file powers the recorded demo and DEMO_MODE.

---

## 13. Build order with checkpoints

Times are targets in WAT.

1. **Thu Dec 17, evening:** Victor makes Monid account + API key, Gemini key (Section 17). Codex scaffolds with the OpenUI CLI, adds `.env.example`, writes `lib/monid.ts` with tests (mocked), runs the 90-minute test. **Checkpoint A:** proof passes; demo session file saved. Report numbers to Claude.
2. **Fri Dec 18, morning:** `aggregate.ts`, `rank.ts`, `situation.ts` with unit tests. Server routes with DEMO_MODE first (built on the saved session). **Checkpoint B:** all unit tests pass; board JSON correct for the demo session.
3. **Fri Dec 18, afternoon:** component library, system prompt, Renderer wiring, reactive re-rank. **Checkpoint C:** in DEMO_MODE, ask the question, see Candidates, Fetch (cached), see Board, toggle re-ranks with no `/api/chat` request in the network tab.
4. **Fri Dec 18, evening:** live mode end to end (new session, live Monid calls within budget), progress, receipts, evidence drawer, the 5 situations. **Checkpoint D:** one fresh live run on a second category works; spend logged.
5. **Sat Dec 19, morning:** polish (Section 14), README, accessibility, mobile width 390 px, error states (Monid failed, budget blocked, Gemini 429, no alternatives found).
6. **Sat Dec 19, afternoon:** record the video (Section 18); make repo public; check no secrets in history (`git log -p | findstr /I "monid_live GEMINI"` should find nothing); optional live link.
7. **Sat Dec 19, by 21:00 WAT:** Victor saves the entry, publishes the post, checks it's verified (Section 19).
8. **Sun Dec 20:** buffer only. Fix anything broken. No new features.

---

## 14. Polish checklist (UX polish is a third of the score)

- First screen: one input, 3 example chips ("Which air fryer under $100?", "Best budget wireless earbuds", paste-a-link example).
- Streaming feels alive: skeletons while Queries load; components appear as the model streams.
- Toggle changes animate the product order (200 ms) and the verdict swap.
- Product colors consistent across bars, cards and comparison.
- Numbers: 1 decimal for rates, $ with 2 decimals, costs to 4 decimals with "$0.0009 per review" for Axesso.
- Quotes show stars as text ("2 stars") and the date ("Nov 3, 2026").
- Keyboard: Tab through rows, arrow keys switch toggle, Enter opens evidence.
- Mobile: rows stack, bars stay legible at 390 px.
- Empty and error states written in plain words, each with one next step.
- No made-up numbers anywhere: grep the components for literal numbers used as data.

---

## 15. Fallback: Repack

Use only if the 90-minute test fails twice. Repack (from the original brief): two travellers, separate tickets, one overweight cabin bag; the app finds the fewest item moves between bags that pass both carriers' weight limits, re-plans when an item is locked. Monid use: Tavily "Extract Page Content" (from $0.0016 per URL) on each carrier's baggage page, shown with retrieval time. Honest scores: usefulness 2, interface fit 4, polish 3-4; Monid changes the decision only weakly. The full Repack spec stays in Victor's original brief.

---

## 16. What is cut (do not build)

Reddit or other sources, price history, browser extension, accounts or login, saved boards, multiple Amazon regions, multi-language, image analysis of review photos, OpenUI Cloud, any paid service, any top-up.

---

## 17. Victor's steps (only things only he can do)

1. **Monid account:** go to https://app.monid.ai and continue with GitHub or Google. Create an API key at https://app.monid.ai/access/api-keys (shown once; paste into `.env.local` as `MONID_API_KEY`). In Budgets (https://app.monid.ai/rules) set $2 per day. Do not add a card or top up.
2. **Claim the hackathon Monid credit:** use the Monid offer link on https://www.burnthechat.com/ (Partner offers). If the form asks for a card or isn't open to Nigeria, skip it; the $1 signup credit covers the test and the demo.
3. **Gemini key:** https://aistudio.google.com/apikey → Create API key. Paste as `GEMINI_API_KEY`. Do not enable billing.
4. **GitHub:** let Codex create and push the public `snag` repo under ELLA0VICTOR.
5. **Record or approve the video** (his voice or captions).
6. **Save the entry** on burnthechat.com (needs his sign-in) and tick Best Use of Monid.
7. **Publish the post** on X or LinkedIn (draft in Section 20). This is a public post in his name: his decision.

---

## 18. One-minute video script

Screen recording at 1080p, browser at 1280 px wide, voiceover or burned-in captions. Upload to YouTube (unlisted) or Loom.

| Time | Screen | Words |
|---|---|---|
| 0-6 s | Amazon page of a 4.5-star air fryer, $89 | "I was about to buy this air fryer. 4.5 stars. Here's what the people who gave it one star actually said." |
| 6-14 s | Paste link into Snag; Candidates UI streams in with 2 alternatives and the cost plan | "Snag finds two alternatives and plans the research: about 300 critical reviews through Monid, 22 cents." |
| 14-22 s | Click Fetch; progress with live cost; board streams in | "Monid pulls the live reviews. The AI sorts them into the ways these products fail." |
| 22-36 s | Failure rows with bars; set "Coating peels" to Dealbreaker; products re-order; verdict flips to "Switch to B" | "Coating peeling is a dealbreaker for me. The ranking changes instantly, right in the browser, no new AI call." |
| 36-46 s | Tap the rate; evidence drawer shows real quotes with dates and the Monid receipt | "Every number opens the real reviews behind it, and the Monid call that fetched them, with its cost." |
| 46-54 s | Set "Too loud" to Don't care; close call layout appears | "Change what you care about, and the interface changes with you." |
| 54-60 s | Receipts panel, total spent; logo and repo link | "Snag. Built with OpenUI and Monid. Star ratings hide how products fail. Now you can see it." |

Record from DEMO_MODE only if live calls fail on the day; if so, the opening frame says "Recorded with cached Monid data from <date>", and include at least one live fetch somewhere in the video, because the Monid prize needs a real call shown.

---

## 19. Submission checklist

- [ ] Repo public, MIT, README complete, `.env.example` present, no secrets in history.
- [ ] `npm install && npm run dev` works on a clean clone with `DEMO_MODE=1` and a free-tier Gemini key for layout composition.
- [ ] Tests pass: `npm test`.
- [ ] Video uploaded, about 60 s, plays signed out.
- [ ] Entry saved on https://www.burnthechat.com/: name "Snag", one-line pitch (Section 1), track Application, repo link, video link, optional live link, **Best Use of Monid selected**, leaderboard on.
- [ ] Post published on X or LinkedIn tagging @openuidev / OpenUI with the project link; confirm the site shows it as verified; if not, paste the live post URL where the site asks.
- [ ] Open the entry signed out from another browser; screenshot it; save the post URL and commit ID.
- [ ] Submitted by Sat Dec 19, 21:00 WAT (exact close time unconfirmed).

---

## 20. Public post draft (Victor's to publish)

> Star ratings hide how products fail.
>
> I built Snag for @openuidev's Burn The Chat: paste a product link and the AI answers with an interface, not an essay. It reads the critical reviews live through Monid, shows how this product and two alternatives fail, and lets you mark each failure as a dealbreaker or not. The ranking updates instantly, and every number opens the real reviews behind it.
>
> Built with OpenUI and Monid.
> <project link>

---

## 21. README outline

1. One-line pitch and a 10-second GIF of the toggle re-ranking.
2. What it does (the flow in Section 4, 5 bullets).
3. How Monid is used (tools, prices, receipts; Section 7).
4. How OpenUI is used (custom components, reactive re-rank with no model call, situation-based layouts).
5. How the numbers are computed (Section 8.3 and 8.4, plain words) and the limits: critical reviews only, Amazon shows a limited number of reviews, estimates not guarantees.
6. Run it: Node 22; `npm install`; `cp .env.example .env.local`; `DEMO_MODE=1 npm run dev` with no keys; live mode needs `MONID_API_KEY` and `GEMINI_API_KEY`.
7. Tests: `npm test`.
8. Closest products and what's different (Section 1).
9. Built with AI coding assistance (Codex), allowed by the rules.
10. License MIT.

---

## 22. Risks and what we do

| Risk | Sign | Response |
|---|---|---|
| Too few critical reviews from Monid | Under 40 per product in the proof | Second pass sort helpful; switch category; then fallback Repack |
| Monid sign-up or claim needs a card | Card field appears | Stop; use the $1 credit only; if no credit at all, fallback Repack |
| Spend overruns | Running total near cap | Code guard stops live calls; use cached sessions |
| Gemini free-tier limits (429) | Errors during labeling | Queue, back off, smaller batches, cache labels |
| Model writes numbers or invalid OpenUI Lang | Validation logs | Tighten system prompt; components ignore unknown ids |
| Toggle triggers a model call | `/api/chat` in network tab | Fix Query wiring; this must never happen |
| Deadline time unclear | Site shows a different time | Submit Sat Dec 19 by 21:00 WAT regardless |
| Hardware prize can't ship to Nigeria | Unknown until winning | Doesn't change the build; the Monid prize is cash |
| Amazon blocks the extractor mid-event | Runs FAILED or provider 4xx | Use cached demo session for the video, labeled, plus any one successful live call |

---

## 23. What would change the pick

- Proof fails twice on review volume → Repack.
- Monid account unusable from Nigeria → Repack without the Monid prize, or a pasted-reviews version (weak).
- Organizers state Monid calls must be live during judging and Monid is down → same as above.
