# Product

## Register

product

## Users

Developers integrating Swiss QR-bill generation into their own apps — starting with the project owner's own other projects, but the page is public-facing and may be found/used by other developers or shown off as a portfolio piece. They arrive either to read API docs and copy a curl command, or to play with the live form to see what a generated QR bill looks like before integrating. Technical audience: comfortable with JSON, curl, IBANs, and Swiss payment-standard terminology — no need to over-explain basics, but field constraints (max lengths, IBAN/reference rules) must be precise and visible.

## Product Purpose

A small, self-hosted API that generates spec-compliant Swiss QR invoices (PDF, SVG, PNG) from JSON, plus a landing page that documents the API and lets a visitor try it live with editable, prefilled example data. Success looks like: a developer can land on the page, understand the contract in under a minute, copy a working curl command, and trust the output is correct — without needing to read the underlying `swissqrbill` library's source.

## Brand Personality

Precise, friendly, no-nonsense. Swiss-engineered: exact alignment, restrained color, grid discipline — a nod to the literal subject matter (Swiss payment standard, Swiss design tradition of clarity and Helvetica-grade precision) without becoming cold or corporate. Friendly enough that a quick side-project integration feels easy, not intimidating. Trustworthy and utilitarian: this generates financial documents, so the page should read as "this just works," not flashy or trend-chasing.

## Anti-references

No generic SaaS/cream-template look (no cream/sand background, no gradient-text hero, no identical icon-card grids, no tiny uppercase eyebrows over every section). No stuffy corporate-banking aesthetic (no navy-and-gold, no faux-trustworthy bank-website tropes) despite the financial-document subject matter.

## Design Principles

- **Show, don't tell**: the live try-it form and its rendered output are the pitch — let visitors see a real QR bill in seconds rather than reading marketing copy about reliability.
- **Precision as personality**: grid alignment, consistent spacing, and exact typographic rhythm carry the "Swiss-engineered" brand instead of decoration or color.
- **Docs are the product surface**: treat the parameter table and curl examples with the same craft as a "hero section" — this is the page's actual job.
- **One accent, used deliberately**: restrained palette with a single committed accent color (suggesting Swiss red is an obvious but earned choice given the subject) rather than a multi-color system.
- **Approachable precision, not coldness**: friendly microcopy and a forgiving, well-labeled form soften the engineering-grade rigor so first-time visitors don't feel like they need a finance background.

## Accessibility & Inclusion

Good baseline practice: WCAG AA contrast (≥4.5:1 body text, ≥3:1 large text), fully keyboard-navigable form with visible focus states, properly associated `<label>`s, and `prefers-reduced-motion` support for any motion added. No additional special requirements specified.
