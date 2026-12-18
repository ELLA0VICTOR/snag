<p align="center">
  <img src="app/icon.svg" width="88" height="88" alt="Snag's lime S mark in a black tile" />
</p>

<h1 align="center">Snag</h1>

<p align="center">
  <a href="https://github.com/ELLA0VICTOR/snag/actions/workflows/ci.yml"><img src="https://github.com/ELLA0VICTOR/snag/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI workflow status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-9EE771?style=flat-square&amp;labelColor=16181A" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/Node.js-24-5FA04E?style=flat-square&amp;logo=nodedotjs&amp;labelColor=16181A" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&amp;logo=nextdotjs&amp;labelColor=16181A" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&amp;logo=react&amp;labelColor=16181A" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&amp;logo=typescript&amp;labelColor=16181A" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&amp;logo=tailwindcss&amp;labelColor=16181A" alt="Tailwind CSS 4" />
</p>

<p align="center"><strong>Buy what breaks least.</strong></p>

<p align="center">
  Snag reads critical Amazon reviews, shows how each product fails, and ranks the options by the problems you can live with.<br />
  Built for the Burn The Chat hackathon with OpenUI by Thesys.
</p>

<p align="center">
  <a href="https://github.com/ELLA0VICTOR/snag">Repository</a> ·
  <a href="#getting-started">Quick start</a> ·
  <a href="#how-snag-works">How it works</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#testing-and-ci">Testing</a>
</p>

<p align="center">
  <img src="design/readme/local-rerank.gif" width="760" alt="Marking awkward controls as a Deal-breaker moves Ninja ahead of Cosori using the recorded air-fryer evidence" />
</p>

<table>
  <tr>
    <td width="50%"><strong>Recorded air-fryer demo</strong><br />Three products, 149 critical reviews, and a priority change you can see immediately.<br /><a href="#getting-started">Run the demo locally →</a></td>
    <td width="50%"><strong>Design and verification</strong><br />See the landing scroll, app hand-off, local re-rank, and evidence drawer.<br /><a href="data/proof/design-v4/v4-walkthrough.mp4">Watch the walkthrough →</a> · <a href="data/proof/design-v4/REPORT.md">Read the report →</a></td>
  </tr>
</table>

## Contents

- [Overview](#overview)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [How Snag works](#how-snag-works)
- [Rates and rankings](#rates-and-rankings)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [API and routes](#api-and-routes)
- [Monid, costs, and data handling](#monid-costs-and-data-handling)
- [Testing and CI](#testing-and-ci)
- [Repository layout](#repository-layout)
- [Contributing and maintenance](#contributing-and-maintenance)
- [License and credits](#license-and-credits)

## Overview

A product can have thousands of positive ratings and still fail in a way that matters to you. Snag compares firsthand complaints across candidate listings. You pick the failures you care about, then open the actual reviews and source receipts behind a rate.

| Capability | What you can do |
| --- | --- |
| Search or paste a link | Compare up to three results for supported categories, or inspect a specific Amazon.com listing by ASIN. |
| Approve review collection | See the provider, the per-review price, and the estimated total before starting the review reads. |
| Change priorities | Choose **Annoying**, **Deal-breaker**, or **Don't care**. The ranking updates in the browser without an AI request. |
| Inspect evidence | Open a failure-rate cell to see review excerpts, listing details, and related Monid receipts. |
| Ask a follow-up | Get an issue comparison, a review wall, or a product dossier using the reviews already read. |
| Return to the comparison | Reopen a saved search or copy the link with the current priorities. Tap the Snag mark to return home. |

## Getting started

The project uses **Node.js 24** and npm. From a new checkout:

```bash
git clone https://github.com/ELLA0VICTOR/snag.git
cd snag
npm ci
npm run dev
```

Open [the landing page](http://localhost:3000). To open a recorded comparison without service keys, use [the saved air-fryer board](http://localhost:3000/app?s=clear). Set **Awkward controls** to **Deal-breaker** to move Ninja ahead of Cosori, then open a rate in the problem matrix. The saved board works without a Monid or Gemini account.

The [public judge preview](https://snag-judge.vercel.app/) serves the saved categories without sign-in. Fresh reads are paused on that deployment. [Live deployment setup](design/deploy.md)

The standalone Docker image also supports live shopping on Northflank Sandbox at 0.1 vCPU and 256 MB without a volume. It listens on port 3000 and keeps its live state on temporary container disk. Live sessions and daily quotas can reset when the container is replaced. The Monid wallet reserve is checked directly against the provider.

For the question-to-plan flow with saved reviews, copy [`.env.example`](.env.example) to `.env.local` if the file does not already exist and set `DEMO_MODE=1`. Open `/app` or submit a question from the landing page. Set `DEMO_MODE=0` with a Monid key for live shopping. Gemini is optional for both modes.

## Configuration

Set local configuration in `.env.local` and restart the Next.js server after changes.

| Setting | Use |
| --- | --- |
| `DEMO_MODE=1` | Uses the checked-in air-fryer session for a new question. |
| `DEMO_MODE=0` | Enables fresh shopping sessions for supported categories. Recorded views remain available. |
| `GEMINI_API_KEY` | Server-side key for OpenUI layout composition and live taxonomy creation and labeling. |
| `MONID_API_KEY` | Server-side key for inspecting provider prices and fetching live results through Monid. The recorded demo does not require it. |
| `SNAG_SAVED_ONLY=1` | Matches new live-mode questions to saved sessions without running Monid. |
| `SNAG_LAYOUT_MODEL` | Optional `flash` or `lite` override for provider verification. Normal order is Flash-Lite, Flash, then other listed text models with a verified free tier. |
| `MONID_START_BALANCE` | USD balance before entries in the local spend ledger. Used only when the wallet route is unsupported. |
| `MONID_ALLOW_RESERVE=1` | Allows the live app to spend the last $0.15 of available credit. Keep off to protect that reserve. |
| `MONID_LEAN_MODE=1` | Reads up to 20 critical reviews per product. Otherwise Snag plans for 40 while the wallet is above $0.50 and the full estimate fits, or 20 while the wallet can still cover a lean read. |
| `MONID_LEDGER_LIMIT_USD` | Optional cumulative cap for billed and reserved amounts recorded in this deployment's local ledger. |

## How Snag works

1. **Find candidates.** Ask about air fryers, wireless earbuds, robot vacuums, electric toothbrushes, portable blenders, office chairs, kids tablets, or running shoes. You can also paste an Amazon.com product URL. A live shortlist or detail lookup may have its own charge.
2. **Review the estimate.** The cost plan describes the Axesso review read. Select **Read the reviews** to approve collection. Progress reports per-product counts.
3. **Group complaints.** Axesso supplies the reviews and rating histograms. Gemini groups and labels complaints. If it is unavailable, Snag uses keyword matching and a built-in OpenUI layout and marks the screen with a brief notice. Labels and composed views are cached.
4. **Make a choice.** Read the verdict, rank board, and problem matrix. Change priorities locally. Open an evidence cell to see original excerpts and provider receipts.
5. **Keep exploring.** A follow-up can render **ThemeFocus**, **QuoteWall**, or **ProductDossier** over the saved session. **See what the model wrote** opens the OpenUI Lang for a model-composed screen.

The results support clear, close, thin, all-blocked, and single-product views. The landing board demonstrates the same ranking rules with recorded data.

## Rates and rankings

Snag samples critical reviews with **one to three stars**. It divides the number of labeled reviews that mention a problem by the labeled critical sample for that product, then scales that share by the product's critical rating share.

```text
estimated reports per 100 reviews
  = (labeled critical reviews mentioning the issue / labeled critical reviews sampled)
    × (share of ratings with 1–3 stars) × 100
```

For example, 5 mentions in 50 labeled critical reviews and a 12% critical rating share produce an estimate of **1.2 reports per 100**. The method treats higher-star reviews as zero mentions. Amazon's sampling limits and review selection, incomplete labels, and the available histogram all affect the estimate. Snag marks a product **thin** when fewer than 40 labeled critical reviews support it.

A product is blocked when a selected Deal-breaker reaches **3.0 reports per 100**. Eligible products rank by their combined Deal-breaker rates first, then by weighted penalty. Deal-breaker, Annoying, and Don't care have weights of 10, 2, and 0. Listing stars and rating count break ties. The ranking and situations are covered by the [rank tests](tests/rank.test.ts), [Deal-breaker tests](tests/dealbreaker.test.ts), and [situation tests](tests/situation.test.ts).

## Architecture

```mermaid
flowchart LR
    Shopper["Shopper"] --> UI["Next.js landing and app"]
    UI --> API["Session routes"]
    API -->|"Live approval and progress"| Monid["Monid · Amazon search and Axesso reviews"]
    API --> Store[("Saved sessions, cache, and receipts")]
    Monid --> Store
    API --> Gemini["Gemini Flash / Flash-Lite"]
    Gemini -->|"OpenUI Lang layout"| Renderer["OpenUI Renderer"]
    Store -->|"Products, review excerpts, and rates"| Renderer
    Renderer -->|"Local priorities"| Rank["TypeScript ranking"]
    Rank --> Renderer
```

The server owns provider credentials, review collection, validation, and billing. The model chooses a validated OpenUI layout from Snag's registered components. The components read their numbers and evidence from the session. Preference changes run the same deterministic rank function in the browser and update the shareable URL.

## Technology stack

| Layer | Tools |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| Generative interface | OpenUI by Thesys, OpenUI Lang, Zod |
| Design and motion | Tailwind CSS v4, Motion for React, Inter, Geist Mono |
| Search and evidence | Monid, SerpApi, Litescrape, Axesso |
| Layouts and review labels | Gemini Flash-Lite with Flash fallback |
| Verification | Vitest, TypeScript, Playwright with Edge for browser proofs, GitHub Actions |

## API and routes

| Route | Purpose |
| --- | --- |
| `GET /` | Landing page and interactive recorded comparison. |
| `GET /app` | Search workspace. `q` starts a question, `p` stores priorities, and `sid` reopens a saved session. |
| `GET /app?demo=1` | Guided recorded demo. |
| `POST /api/chat` | Starts or resumes a session and streams layout events. The v4 app sends `design: 4`. |
| `GET /api/session/:sid/candidates` | Shortlist and review cost plan. |
| `POST /api/session/:sid/evidence` | Starts an approved review read or returns the recorded evidence status. |
| `GET /api/session/:sid/progress` | Read and label progress, counts, and spend. |
| `GET /api/session/:sid/board` | Products, failure rates, excerpts, and receipts for the decision board. |

## Monid, costs, and data handling

- **Search and product detail.** Live candidate searches use SerpApi through Monid. The single-listing flow uses Litescrape. The Checkpoint D search receipt recorded **$0.015**.
- **Review evidence.** Snag inspects **Amazon Reviews Scraper (Axesso)** before planning a live read. Checkpoint D recorded **$0.0009 per review**. At that price, 150 review results estimate to **$0.135** before search charges. A helpful-sort retry or an approved extra pass can add to the cost.
- **Spend guard.** The server checks wallet balance, protects **$0.15** by default, and applies a **$0.50** cap per search. The ledger tracks billed costs and outstanding reservations. If the wallet cannot cover fresh evidence, Snag opens the closest saved category that fits the requested budget, or offers the saved categories. Receipts include the run ID, result count, and billed amount. [Checkpoint D billing reconciliation](data/proof/checkpoint-d/billing-check.json)
- **Storage.** Recorded air-fryer, earbuds, robot-vacuum, electric-toothbrush, portable-blender, office-chair, kids-tablet, and running-shoe sessions are checked in. New live sessions, Monid caches, the spend ledger, and Gemini caches are local and git-ignored. Recent-search metadata is stored in the browser. Reopening a live session by link requires the same server to retain that session.
- **Hosting.** Run the production image on one long-running Node.js instance. Wire persistent state and public daily search limits before serving live reads. [Deployment steps](design/deploy.md)

## Testing and CI

Run the same checks locally as the [GitHub Actions workflow](.github/workflows/ci.yml):

```bash
npm test
npm run build
npm run typecheck
```

`npm test` checks aggregation, ranking, the spend guard, cached and live route behavior, model retry and layout validation, and app navigation. CI runs on pushes to `main` and pull requests targeting `main`. It needs no Monid or Gemini secrets. The build retrieves the configured Google Fonts assets.

For a production-style local run, use `npm run build` and `npm start`. Open [the recorded board](http://localhost:3000/app?s=clear), change a priority with DevTools open, and confirm the network log shows zero `/api/chat` calls for that change. Then open an evidence cell, close the drawer with Escape, and use the Snag mark to return home. The [browser proof script](scripts/design-v4-flow.ts) covers the fuller flow using Edge and a Gemini key for model-composed views.

## Repository layout

```text
app/                      Next.js pages, API routes, and design tokens
components/landing/       Landing sections and layered problem board
components/app/           Search workspace, results, evidence, and follow-ups
components/openui/        OpenUI component registration
components/ui/            Shared mark, search, stars, and controls
lib/                      Providers, validation, aggregation, ranking, and state
data/sessions/            Checked-in demo session and local live sessions
data/proof/               Checkpoint reports, screenshots, and verification logs
design/                   Design mapping and README media
scripts/                  Evidence probes and browser verification
tests/                    Vitest suite
.github/workflows/        GitHub Actions checks
```

| Document | What it records |
| --- | --- |
| [Build document](snag.md) | Product goals, reasoning, scoring specification, and delivery checkpoints. |
| [Design v4 mapping](design/mapping-v4.md) | How the landing, workspace, and OpenUI components map to the v4 design. |
| [Checkpoint D report](data/proof/checkpoint-d/REPORT.md) | Recorded live earbuds run, review counts, rank change, and reconciled spend. |
| [Design v4 report](data/proof/design-v4/REPORT.md) | Browser screenshots, responsive and motion verification, and the forced Flash quota limit. |
| [Design v4 fix report](data/proof/design-v4-fix/REPORT.md) | Responsive comparison pairs, remaining visual differences, and Flash-Lite browser verification. |
| [Real-world hardening report](data/proof/hardening/REPORT.md) | Nine browser checks, per-search billing, and the handwritten review-label audit. |
| [Final upgrade report](data/proof/final-upgrade/REPORT.md) | Public preview and local browser checks, Lighthouse, review depth, and wallet reconciliation. |

## Contributing and maintenance

Use the recorded session for UI and ranking changes. Add a regression test when a route, label format, or ranking rule changes. Run tests, the production build, and the TypeScript check before opening a pull request. Keep new credentials, working caches, and live session data out of commits.

Update this README in the same change when setup, configuration, app behavior, supported sources, or verification changes. Refresh the screenshots and walkthrough when the documented interaction changes. See [repository guidance](AGENTS.md).

## License and credits

Snag's code is available under the [MIT License](LICENSE). Review excerpts and listing imagery have their own sources and rights. Snag links to the Amazon listings and review pages where available.

Built for **Burn The Chat** using **OpenUI by Thesys**, with review access through **Monid** and model composition through **Gemini**. Built with AI coding assistance from Codex.
