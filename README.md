# CloudSight POC Hybrid

Public demo URL:

- `https://cloudsight-poc-hybrid.onrender.com`

Purpose:

- demonstrate the recommended `hybrid` integration path
- provide a premium demo console at `/console.html`
- authenticate to CloudSight
- ensure provider connections exist
- send provider-native payloads to the deployed AWS, GCP, Azure, and OpenAI collector services
- manually verify matching CloudSight entries
- read dashboard, usage, connection, and report data back from CloudSight

Key endpoints:

- `/`
- `/console.html`
- `/api/info`
- `/health`
- `/demo/overview`
- `/demo/scenarios`
- `/demo/scenarios/{id}/run`
- `/demo/live/setup`
- `/demo/catalogs`
- `/demo/live/providers/{provider}/run`
- `/demo/contract`
- `/demo/bootstrap`
- `/demo/bootstrap/realtime`
- `/demo/audit`

CloudSight target:

- `https://dargio-cloudsight-backend.onrender.com`

This app demonstrates the end-to-end sequence:

1. `POST /auth/login`
2. `GET /api/connections`
3. `POST /api/connections` when needed
4. `POST` provider-native payloads to the deployed collector services
5. `GET /api/usage/logs` to verify matching entries
6. `POST /api/usage` as the optional fallback path
7. `GET /api/dashboard/overview`
8. `GET /api/usage/summary`
9. `GET /api/reports/statement`

Important note:

- the premium console proves the collector-first architecture using safe provider-native signals through live collectors
- it does not claim that every service in every cloud can be live-called without real cloud credentials and real cloud resources
- `live provider calls` now support one safe selected service per provider when credentials and resources are configured:
  - `AWS`: S3 PutObject
  - `GCP`: Cloud Storage upload
  - `AZURE`: Blob upload
  - `OPENAI`: Responses API
- the expanded provider catalogs in the console show a broader service-family surface than the currently live-called subset

### Demo evidence and offline regression checks

The hybrid console is a POC, not a billing/invoice verification tool. A synthetic
collector replay is not a real provider operation. HTTP 202 is a queued or
pending collector job; only a terminal result with an explicit CloudSight
SUCCESS acknowledgement and valid stored count indicates acknowledged
ingestion. A zero count acknowledges no newly stored rows. RATE_LIMITED, ERROR,
unknown/malformed responses and unconfirmed jobs do not establish stored usage.

Ingestion receipt details are distinct from independent current-run readback.
The current CloudSight collector response lacks persistent usage row IDs (and
may omit units), so receipt-only evidence must not be called independently
verified. The console does not invent IDs, timestamps or units and does not
promote historical endpoint matches to current-run verification. An independent
match requires all exact persistent receipt IDs returned by the authorized
readback. Cached/preview rows are not live readback. Do not use demo receipts as
provider-invoice certification or collector-runtime health proof.

Offline regression checks (use a local JDK 17+ and an approved Maven dependency
cache; the committed POM remains unchanged):

    ./mvnw -o -Dtest=CollectorEvidenceTest test
    node --test src/test/node/console-evidence.test.mjs

The Java fixture intercepts all collector HTTP requests with a mock Spring
transport; the Node fixture prevents live fetches and tests actual console
functions. Neither performs provider operations or writes real usage.
