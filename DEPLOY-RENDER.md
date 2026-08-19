# Deploy CareFlow AI on Render

The repository includes a `render.yaml` Blueprint that defines:

- one Node.js web service (`careflow-ai`)
- one PostgreSQL database (`careflow-db`)
- a generated JWT secret
- `DATABASE_URL` wired from the Render Postgres connection string
- Singapore region for both service and database
- `/api/health` as the health-check path

## Steps

1. Create a GitHub repository and upload the contents of this project folder.
2. Sign in to Render and connect the GitHub repository.
3. Create a new **Blueprint** using the repository's `render.yaml`.
4. Review the web service and database resources, then deploy.
5. Wait until the web service reports **Live**.
6. Open the generated Render URL.
7. Login with the demo patient or provider account.

If you deploy only the web service without PostgreSQL, CareFlow can still run in its seeded in-memory demo mode by omitting `DATABASE_URL`, but data resets on restart. For a persistent deployed demo, use the included PostgreSQL Blueprint.

## Production note

This is a hackathon prototype. Before healthcare production use, replace synthetic models/data with validated institutional data, add clinical governance, stronger auditing, data-retention policies, formal security review, and medical-device/regulatory assessment where applicable.


## Optional: enable the conversational AI Assistant
Add this secret in Render → Service → Environment:

```text
GEMINI_API_KEY=YOUR_KEY
GEMINI_MODEL=gemini-3.5-flash-lite
```

If the key is omitted, CareFlow still runs and all core local ML predictions work; the assistant uses the local grounded fallback.


## Easiest Gemini setup

For local Windows use, run `SETUP-GEMINI.bat`. It creates/updates `.env`, asks you to paste the API key once, and tests the connection automatically.

For Render Blueprint deployment, `GEMINI_API_KEY` is marked `sync: false`, so Render asks for the secret during Blueprint creation. Paste the same key there. The model is already set to `gemini-3.5-flash-lite`.

Do not commit `.env` or your API key to GitHub.
