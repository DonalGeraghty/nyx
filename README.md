# Nyx

**A unified personal management interface for nutrition, habits and finance.**

Nyx is a React/Vite frontend backed by Janus API. It consolidates the earlier standalone personal management frontends into one signed-in experience. The browser does not directly access Firestore, Google Sheets or provider secrets.

[Atlas documentation](https://github.com/DonalGeraghty/atlas-docs) · [Janus API](https://github.com/DonalGeraghty/janus-api) · [Praxis MCP](https://github.com/DonalGeraghty/praxis-mcp)

## Features

| Area | Features |
| --- | --- |
| Nutrition | AI-assisted meal analysis, reviewed logging, history, charts and export |
| Habits | Habit management, check-ins, streaks and calendar |
| Finance | Dashboard, ledger, rules, workbook sync and read-only AI questions |
| Account | Authentication, provider/model settings, data export and external nutrition token management |

Nyx Account can generate, replace or revoke a dedicated external nutrition token for trusted integrations such as Praxis. The token grants read-only nutrition access via Janus, not access to the normal account session. ChatGPT connects to Praxis through OAuth independently of the Nyx login.

## Development

Use the Node version from [`.nvmrc`](.nvmrc) and install locked dependencies.

```bash
npm ci
npm run dev
npm run check
npm run build
```

Set `VITE_JANUS_API_URL` to the desired API origin before building or starting Vite. Never embed credentials in Vite environment variables: frontend build configuration is visible to the browser.

For the synthetic local demo, run `python run_demo.py` in Janus, then:

```bash
npm run dev:demo
```

Open the Local Janus demo on the sign-in page. Demo data is temporary and external AI and Sheets requests are disabled.

## Code map

- `src/App.jsx` — application routes and shared layout.
- `src/context/AuthContext.jsx` — session state.
- `src/config/api.js` — shared API client.
- `src/features/habits` and `src/features/finance` — feature modules.
- `deploy/legacy-redirect` — redirect images for old frontend hosts.

## Deployment

Nyx is built into a static Vite bundle served by nginx on Cloud Run, port 8080. [GitHub Actions](.github/workflows/deploy-gcp.yml) checks the frontend and legacy redirects, builds and pushes a Docker image to Artifact Registry, deploys to Cloud Run and checks `/health`.

The intended production deployment uses keyless Workload Identity Federation and a dedicated Nyx runtime identity. Set Actions variables:

| Variable | Purpose |
| --- | --- |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | GitHub OIDC federation provider |
| `GCP_SERVICE_ACCOUNT` | Authorized deployment identity |
| `CLOUD_RUN_SERVICE_ACCOUNT` | Dedicated frontend runtime identity |
| `VITE_JANUS_API_URL` | Optional API origin override |

The current workflow retains a legacy service-account-key fallback and a master branch trigger. Neither is part of the migrated main-branch deployment path; keep federation variables configured and do not restore persistent deployment keys.

Legacy redirects are temporary HTTP 302 responses so cutovers can be reversed.

For system architecture, infrastructure, integrations and engineering decisions, see [Atlas Docs](https://github.com/DonalGeraghty/atlas-docs).
