# Snag v4 component mapping

The supplied standalone reference is at the workspace root as `index.html` and `DESIGN-SPEC.md`. The app has no runtime dependency on either file.

| Reference | Checkpoint D | v4 |
| --- | --- | --- |
| Landing and search | One-page shopping UI | Server-rendered landing at `/`, with the editable comparison and the tool at `/app` |
| Snag mark and shared controls | Arrow wordmark and bespoke controls | Shared mark, links and buttons, stars, input, state text and skeletons |
| CostPlan | CostPlan and CandidateCards | CostPlan starts the stream and uses the inspected plan |
| ReadingProgress | FetchProgress | ReadingProgress uses the existing poll responses |
| Verdict | VerdictCard | Verdict and saved-read date |
| RankBoard | RankedProducts and ProductCard | RankBoard with product rows and evidence-backed comparisons |
| ProblemMatrix | FailureList and FailureRow | ProblemMatrix with evidence cells |
| Receipt | ReceiptsPanel | Receipt expands real runs |
| Priorities | PrefToggle and controls in FailureRow | Priorities and CostMeter in the shared rail |
| EvidenceDrawer | EvidenceDrawer | EvidenceDrawer inside an accessible responsive overlay |
| FollowUps | New | FollowUps, ThemeFocus, QuoteWall and ProductDossier |
| History and model output | New | Saved-session rows and an OpenUI Lang inspector |

The old one-page shell, arrow logo, colored badges and separate candidate card grid give way to these routes and components. Shared tokens live in Tailwind CSS. The tool continues to use the existing Monid endpoints, Gemini retry behavior, aggregation, situations and browser rank function.
