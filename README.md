# Nyx

Nyx brings habits, nutrition, and personal finance into one account. [Janus API](https://github.com/DonalGeraghty/janus-api) stores habits, check-ins, nutrition entries, account settings, and finance rules. It also reads the connected Google Sheet and calls the selected AI provider. Existing Janus accounts and records work in Nyx.

| Area | Routes | Features |
| --- | --- | --- |
| Habits | `/habits`, `/habits/manage`, `/habits/calendar` | Today, habit management, streaks, and check-in history |
| Nutrition | `/nutrition`, `/nutrition/data`, `/nutrition/charts` | Meal analysis, reviewed logging, weekly history, CSV export, and charts |
| Finance | `/finance/ask`, `/finance`, `/finance/ledger`, `/finance/rules`, `/finance/sheets`, `/finance/guide` | Read-only Ask, cash-flow dashboard, ledger, rules, workbook connection and import, and the Finance guide |
| Account | `/account` | AI provider and model settings, data download, habit timezone, sign-out, and account deletion |

The root opens the last area visited by the signed-in account on this browser and defaults to Nutrition. Private links stay on the requested route through sign-in. Legacy Nyx links for Data and Charts redirect to their new routes.

## Development

Use the Node version from `.nvmrc` and install the locked dependencies with `npm ci`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite using `VITE_JANUS_API_URL` from the environment, or the configured Janus default |
| `npm run dev:demo` | Start Vite on port 5173 and target the loopback Janus demo on port 5000 |
| `npm run check` | Run ESLint and all Vitest tests |
| `npm run build` | Build and verify the production bundle |
| `npm run preview` | Serve the built bundle locally |

For the full local demo, run `python run_demo.py` from the Janus repository, then `npm run dev:demo` here. Open **Local Janus demo** from the Nyx sign-in page. The demo has a synthetic finance workbook. Habit and nutrition changes are stored in the local demo process and reset when it restarts. External AI and Google Sheets calls are blocked in demo mode.

The Habits and Finance code lives in `src/features/habits` and `src/features/finance`. Nyx routes and the shared signed-in layout live in `src/App.jsx`. All three areas use the Janus client in `src/config/api.js` and the session in `src/context/AuthContext.jsx`. Finance keeps its working state in memory until the account signs out or the browser refreshes.

## Janus API

The frontend uses `/api/auth/*` and `/api/user/*` for account and provider settings, the habit and check-in routes for Habits, `/api/nutrition/*` for Nutrition, and `/api/finance/*` for Finance. Nyx sends bearer authentication to Janus. Janus validates and encrypts the provider keys and uses the selected provider for meal analysis and Ask.

The Nutrition Data page requests a single local Monday-to-Sunday period as UTC timestamps and uses the full-history endpoint option for CSV export. AI meal analysis is saved only after the user logs the reviewed result. Finance still requires a workbook shared with the Janus reader and approved for the account. Finance reports read the last successful import.

## Release and cutover

The existing Nyx Cloud Run service serves the Vite build through nginx on port 8080. The GitHub workflow checks the application and redirect containers on pull requests and `codex/*` branch pushes. It deploys Nyx from `main` or `master` using the existing `GCP_WORKLOAD_IDENTITY_PROVIDER` or `GCP_SA_KEY` configuration. `VITE_JANUS_API_URL`, `GCP_SERVICE_ACCOUNT`, and `CLOUD_RUN_SERVICE_ACCOUNT` can override deployment defaults.

1. Preview the branch locally. Before cutting over live traffic, verify an existing Janus account can open all three areas, switch areas without re-signing in, and sign out. Verify meal analysis and logging, habit creation and completion, and an approved workbook's import, dashboard, ledger, rules, and Ask.
2. Deploy the unified Nyx revision. Verify its `/health` endpoint, direct routes, and account flow, and verify that the previous revision is available for rollback.
3. Build the appropriate image from [deploy/legacy-redirect](deploy/legacy-redirect) for each old frontend and deploy it to that frontend's existing Cloud Run service with `NYX_ORIGIN` set to the canonical Nyx HTTPS origin. Deploy and verify a tagged revision before sending traffic to it.
4. Check the original Aether URL opens Habits and the original Minerva URL opens Finance. Verify bookmarks for Minerva's ledger, rules, Ask, and guide, and both old Account URLs. Users moving from another origin sign in once on Nyx. Keep the existing Cloud Run revisions available for rollback before archiving the two original source repos.

The old hosts use temporary redirects so the cutover can be reversed. Roll back by routing traffic to the previous Cloud Run revision for the affected service.

To exercise an old-host redirect locally, choose `aether` or `minerva` as `LEGACY_APP`.

```bash
docker build --build-arg LEGACY_APP=minerva -t nyx-minerva-redirect deploy/legacy-redirect
docker run --rm -p 8088:8080 -e NYX_ORIGIN=https://nyx.example nyx-minerva-redirect
curl -I http://localhost:8088/transactions
```
