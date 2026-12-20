# CitePilot Official Brand Asset Vault Index

Welcome to the centralized brand asset repository for **CitePilot** — the Academic Citation & Manuscript Verification Platform.

---

## 1. Brand Guidelines Document

- **PDF Document**: [`CitePilot_Brand_Guidelines.pdf`](CitePilot_Brand_Guidelines.pdf) (6-page publication-grade specification)

---

## 2. Official Logo & Vector Assets (`brand/logos/`)

| Asset File | Format | Usage & Description |
|---|---|---|
| [`logo-primary.svg`](../logos/logo-primary.svg) | SVG | Primary horizontal logo on Cream Paper background |
| [`logo-dark.svg`](../logos/logo-dark.svg) | SVG | High-contrast logo for dark navy (`#0F172A`) backgrounds |
| [`logo-light.svg`](../logos/logo-light.svg) | SVG | Light background logo for paper cards (`#FAF6EC`) |
| [`icon-mark.svg`](../logos/icon-mark.svg) | SVG | Standalone checkmark emblem icon mark |
| [`icon-app.svg`](../logos/icon-app.svg) | SVG | App launcher square tile icon (512x512) |

---

## 3. Social Sharing & OpenGraph Assets (`brand/social/`)

| Asset File | Format | Dimensions | Usage |
|---|---|---|---|
| [`og-image.png`](../social/og-image.png) | PNG | 1200 x 630 px | OpenGraph + Twitter preview for WhatsApp, LinkedIn, Facebook, X (regenerate with `social/generate-og-image.py`) |
| [`og-image.svg`](../social/og-image.svg) / [`twitter-card.svg`](../social/twitter-card.svg) | SVG | source artwork | Retained as editable source only; social platforms do not render SVG previews, so metadata must use the PNG above |

---

## 4. Integration & Status Badges (`brand/badges/`)

| Asset File | Format | Description |
|---|---|---|
| [`badge-verified.svg`](../badges/badge-verified.svg) | SVG | Emerald manuscript verification badge |
| [`badge-crossref.svg`](../badges/badge-crossref.svg) | SVG | Official Crossref registry integration badge |
| [`badge-pubmed.svg`](../badges/badge-pubmed.svg) | SVG | Official PubMed registry integration badge |
| [`badge-retractionwatch.svg`](../badges/badge-retractionwatch.svg) | SVG | Retraction Watch alert badge |

---

## 5. Web App Public Mirror

Public static web assets are mirrored directly to `citepilot-web/public/brand/` for production Next.js static asset serving. The social preview PNG is mirrored to `citepilot-web/public/brand/og-image.png` and referenced by both OpenGraph and Twitter metadata in `citepilot-web/src/app/layout.tsx`.
