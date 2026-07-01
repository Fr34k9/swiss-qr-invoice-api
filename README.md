# Swiss QR Invoice API

A small Node.js service that generates spec-compliant Swiss QR bills as **PDF**, **SVG** or **PNG**, plus a demo page where you can edit example data and try it live.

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

`options.pngDensity` (PNG only, default `144`) controls the rendering DPI. `options.separate` (PDF only) and `options.fontName` (non-`Helvetica` values only supported for `svg`/`png`, since `pdf` would require registering a font file with PDFKit) round out the available options — see the full table on the landing page (`/`) for details.

Response: the raw file with the matching `Content-Type` (`application/pdf`, `image/svg+xml`, or `image/png`).

### `GET /api/example`

Returns the example payload used to prefill the demo form.

### `GET /health`

Returns `200 OK` — used as the Docker/Coolify healthcheck.

## Logging

Combined-format HTTP access logs are appended to `logs/access.log`. Mount `/app/logs` as a persistent volume in Coolify if you want logs to survive redeploys.

## Deploying on Coolify

1. Push this repo to a Git provider Coolify can reach.
2. Create a new **Application** in Coolify, pointing at this repo, build pack **Dockerfile**.
3. Expose port `3000` (Coolify's proxy handles HTTPS/domain routing).
4. (Optional) Add a persistent volume mounted at `/app/logs` to keep access logs across deployments.
5. Deploy — Coolify will use the built-in `HEALTHCHECK` from the Dockerfile.
