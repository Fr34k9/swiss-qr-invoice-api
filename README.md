# Swiss QR Invoice API

[![CI](https://github.com/Fr34k9/swiss-qr-invoice-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Fr34k9/swiss-qr-invoice-api/actions/workflows/ci.yml)
[![Publish Docker image](https://github.com/Fr34k9/swiss-qr-invoice-api/actions/workflows/docker-publish.yml/badge.svg)](https://github.com/Fr34k9/swiss-qr-invoice-api/actions/workflows/docker-publish.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js >=20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](package.json)

A small Node.js service that generates spec-compliant Swiss QR bills as **PDF**, **SVG** or **PNG**, plus a demo page where you can edit example data and try it live.

Live at [swiss-qr-bill.fr34k.ch](https://swiss-qr-bill.fr34k.ch).

Built on top of [`swissqrbill`](https://github.com/schoero/swissqrbill), which natively produces PDF (via PDFKit) and SVG; PNG is derived from the SVG in-process via [`sharp`](https://sharp.pixelplumbing.com/).

## Run locally

```sh
npm install
npm start
# open http://localhost:3000
```

## Run with Docker

```sh
docker compose up --build
# open http://localhost:3000
```

A prebuilt image is also published to GHCR on every push to `main`:

```sh
docker run -p 3000:3000 ghcr.io/fr34k9/swiss-qr-invoice-api:latest
```

## API

### `POST /api/qr-bill?format=pdf|svg|png`

Body: JSON object with the QR bill data (see `src/exampleData.js` for a full example, or `GET /api/example`).

```json
{
  "creditor": {
    "account": "CH44 3199 9123 0008 8901 2",
    "name": "SwissQRBill",
    "address": "Musterstrasse",
    "buildingNumber": 7,
    "zip": 1234,
    "city": "Musterstadt",
    "country": "CH"
  },
  "debtor": {
    "name": "Peter Muster",
    "address": "Musterstrasse",
    "buildingNumber": 1,
    "zip": 1234,
    "city": "Musterstadt",
    "country": "CH"
  },
  "currency": "CHF",
  "amount": 1994.75,
  "reference": "21 00000 00003 13947 14300 09017",
  "additionalInformation": "Invoice 10978 / Order 3957",
  "options": {
    "language": "EN",
    "outlines": true,
    "scissors": true
  }
}
```

`debtor`, `amount`, `reference`, `additionalInformation`, `message`, `av1`, `av2` and `options` are all optional. Field limits (max lengths, IBAN/reference validity) are enforced by the `swissqrbill` library and returned as `400` errors with a descriptive message.

`options.pngDensity` (PNG only, default `144`) controls the rendering DPI. `options.separate` (PDF only) and `options.fontName` (non-`Helvetica` values only supported for `svg`/`png`, since `pdf` would require registering a font file with PDFKit) round out the available options — see the [`swissqrbill`](https://github.com/schoero/swissqrbill#readme) README for the full field-by-field reference; this API mirrors its data model 1:1.

Response: the raw file with the matching `Content-Type` (`application/pdf`, `image/svg+xml`, or `image/png`).

Rate limited to **100 requests per day per IP**; exceeding it returns `429` with `{ "error": "..." }`. No API key is required. No CORS headers are sent, so server-to-server calls (curl, a backend `fetch`, etc.) work out of the box; a browser calling this from a different origin will be blocked by the same-origin policy and should proxy the request through its own backend instead.

### `GET /api/example`

Returns the example payload used to prefill the demo form.

### `GET /health`

Returns `200 OK` — used as the Docker/Coolify healthcheck.

## Security & reliability

- **[`helmet`](https://helmetjs.github.io/)** sets standard security headers, with a `Content-Security-Policy` scoped to what the demo page actually loads (self + Google Fonts + `blob:` for the generated-file preview).
- **`app.set("trust proxy", 1)`** — the app trusts exactly one hop, matching Coolify's Traefik proxy sitting directly in front of it. This keeps `req.ip` (and therefore the rate limiter) accurate.
- **Graceful shutdown** — `SIGTERM`/`SIGINT` (sent by Coolify on redeploy/stop) drain in-flight requests via `server.close()` before exiting, with a 10s hard-exit fallback.

## Logging

Combined-format HTTP access logs are appended to `logs/access.log`. Mount `/app/logs` as a persistent volume in Coolify if you want logs to survive redeploys.

## Deploying on Coolify

1. Push this repo to a Git provider Coolify can reach.
2. Create a new **Application** in Coolify, either pointing at this repo with build pack **Dockerfile**, or pulling the prebuilt `ghcr.io/fr34k9/swiss-qr-invoice-api:latest` image published by [`docker-publish.yml`](.github/workflows/docker-publish.yml).
3. Expose port `3000` (Coolify's proxy handles HTTPS/domain routing and sits exactly one hop in front, matching the `trust proxy` setting above).
4. (Optional) Add a persistent volume mounted at `/app/logs` to keep access logs across deployments.
5. Deploy — Coolify will use the built-in `HEALTHCHECK` from the Dockerfile.
