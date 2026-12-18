# Deploy Snag

Use one long-running Node container. The browser approves the priced plan, posts to the evidence endpoint, then polls progress while the server reads and labels reviews. A persistent state directory retains live sessions, billing reservations, daily quotas, and caches across deployments. The image carries the recorded category files separately.

## Runtime settings

| Name | Purpose |
| --- | --- |
| `MONID_API_KEY` | Monid wallet and reviews. Configure only as a runtime secret. |
| `GEMINI_API_KEY` | Free-tier Gemini. Configure only as a runtime secret. |
| `DEMO_MODE` | Set to `0` for the public workspace. |
| `SNAG_PUBLIC_MODE` | Set to `1` to enforce daily fresh-search quotas. |
| `SNAG_DAILY_SEARCH_LIMIT` | Set to `2` globally per UTC day. Each visitor can start at most two. |
| `SNAG_TRUST_PROXY` | Leave at `0` unless the ingress is verified to append the real client address as the final `X-Forwarded-For` entry. Without a verified address, paid requests share one visitor allowance. |
| `MONID_ALLOW_RESERVE` | Keep at `0` so $0.15 remains available. |
| `MONID_LEDGER_LIMIT_USD` | Set an optional lifetime limit on new billing and reservations on this deployment. |
| `SNAG_STATE_DIR` | Mount persistent storage at `/var/lib/snag`. |
| `SNAG_PUBLIC_URL` | Set to the generated public HTTPS origin for social previews. |
| `SNAG_SAVED_ONLY` | Set to `1` if persistent storage is unavailable or review spending should be paused. |

Search slots are charged against the daily quota when a paid lookup starts. A failed lookup can still incur the provider charge. A full supported category search currently estimates to $0.123 including candidate lookup, so two can cost up to $0.246 at the verified prices. The wallet and any deployment ledger cap are checked independently before paid requests. The app returns a dated saved board when possible. Saved category selection, evidence drawers, and priority changes have no fresh-search quota.

## Northflank dashboard

1. Sign in to Northflank and open the workspace that already runs Cue, then open **Default**. Confirm the **Sandbox** plan has a second service slot. Stop if checkout asks for a card or paid plan.
2. If the repository is missing, open **Integrations → Version control → GitHub**, edit the existing Northflank GitHub App installation, and grant access to `ELLA0VICTOR/snag`.
3. In **Default**, choose **Create service → Combined service**. Name it `snag`, select `ELLA0VICTOR/snag` and `main`, and choose a Dockerfile build. Use `/Dockerfile` with `/` as build context. Use one Sandbox instance.
4. Add public HTTP port `3000`. Under **Health checks**, add an HTTP readiness check for `/api/health` on port `3000`.
5. Under **Volumes**, mount an included persistent volume at `/var/lib/snag`. If the Sandbox offers no included volume, set `SNAG_SAVED_ONLY=1` and keep the service on the free plan.
6. Under **Environment** add the settings above. Paste the keys directly into the runtime secret fields. Save and open the generated HTTPS address. Set `SNAG_PUBLIC_URL` to that origin as a Docker build argument, then rebuild to apply it to social previews.

Vercel Hobby's function filesystem cannot retain live sessions and its request-scoped execution does not support Snag’s long-running collection workers as implemented. The Docker deployment is the supported live setup.
