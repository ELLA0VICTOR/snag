# Deploy Snag

Use one long-running Node container. The browser approves the priced plan, posts to the evidence endpoint, then polls progress while the server reads and labels reviews. On Northflank Sandbox the Docker image works without a volume. It keeps live sessions, the spend ledger, daily quotas, and caches in `/tmp/snag`. This state can reset when Northflank replaces the container. The live wallet and its $0.15 reserve are checked against Monid independently of that state. The recorded category files ship in the image.

## Runtime settings

| Name | Purpose |
| --- | --- |
| `MONID_API_KEY` | Monid wallet and reviews. Configure only as a runtime secret. |
| `GEMINI_API_KEY` | Free-tier Gemini. Configure only as a runtime secret. |
| `DEMO_MODE` | Defaults to `0` in Docker for live searches. |
| `SNAG_PUBLIC_MODE` | Defaults to `1` in Docker to enforce daily fresh-search quotas. |
| `SNAG_DAILY_SEARCH_LIMIT` | Defaults to `2` globally per UTC day. Each visitor can start at most two. |
| `SNAG_TRUST_PROXY` | Leave at `0` unless the ingress is verified to append the real client address as the final `X-Forwarded-For` entry. Without a verified address, paid requests share one visitor allowance. |
| `MONID_ALLOW_RESERVE` | Defaults to `0` in Docker so $0.15 remains available. |
| `MONID_LEDGER_LIMIT_USD` | Optional cumulative limit on new billing and reservations for the current ledger. |
| `SNAG_STATE_DIR` | Defaults to `/tmp/snag` in Docker. If overridden, the directory must already exist and be writable by the container's `node` user. |
| `SNAG_PUBLIC_URL` | Set to the generated public HTTPS origin for social previews. |
| `SNAG_SAVED_ONLY` | Set to `1` to pause fresh review spending. |

Search slots are charged against the daily quota when a paid lookup starts. A failed lookup can still incur the provider charge. A full supported category search currently estimates to $0.123 including candidate lookup, so two can cost up to $0.246 at the verified prices. The wallet and any deployment ledger cap are checked independently before paid requests. The app returns a dated saved board when possible. Saved category selection, evidence drawers, and priority changes have no fresh-search quota.

## Northflank dashboard

1. Sign in to Northflank and open the workspace that already runs Cue, then open **Default**. Confirm the **Sandbox** plan has a second service slot. Stop if checkout asks for a card or paid plan.
2. If the repository is missing, open **Integrations → Version control → GitHub**, edit the existing Northflank GitHub App installation, and grant access to `ELLA0VICTOR/snag`.
3. In **Default**, choose **Create service → Combined service**. Name it `snag`, select `ELLA0VICTOR/snag` and `main`, and choose a Dockerfile build. Use `/Dockerfile` with `/` as build context. Use one Sandbox instance.
4. In **Configure → Networking**, expose HTTP port `3000` as public. In **Health checks**, set HTTP readiness to `/api/health` on port `3000`. Use the image's default command. It binds to `0.0.0.0:3000` even if the platform passes a different `PORT`.
5. Leave **Volumes** empty on the 0.1 vCPU, 256 MB Sandbox plan. Under **Environment**, add `MONID_API_KEY` and `GEMINI_API_KEY` as runtime secrets. Docker supplies the remaining defaults for live mode and spend protection. Remove any old `SNAG_STATE_DIR=/var/lib/snag` override when running without a volume.
6. Save and open the generated HTTPS address. Set `SNAG_PUBLIC_URL` to that origin as a Docker build argument, then rebuild to apply it to social previews.

To check the free-plan image locally without making provider calls, build with `docker build -t snag:sandbox .` and use `docker run --rm --memory=256m --memory-swap=256m --cpus=0.1 -e PORT=8080 -p 127.0.0.1:3000:3000 snag:sandbox`. Check `http://127.0.0.1:3000/api/health` and open `/app?sid=demo-airfryer-axesso`. The intentionally mismatched environment port exercises the ingress fix.

Vercel Hobby's function filesystem cannot retain live sessions and its request-scoped execution does not support Snag’s long-running collection workers as implemented. The Docker deployment is the supported live setup.
