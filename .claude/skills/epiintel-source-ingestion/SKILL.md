---
name: epiintel-source-ingestion
description: Use when working on EpiIntel source data, seeded fixtures, connector stubs, extraction outputs, deduplication, source tiers, provenance, or claim normalization for public outbreak signals.
---

# EpiIntel Source Ingestion

Use this skill when working with signals and claims.

## Demo Source Strategy

Seed stable public-signal fixtures first. Add live connectors as optional enhancements.

Good demo source mix:

- WHO Disease Outbreak News;
- ReliefWeb / OCHA;
- Africa CDC;
- GDELT-style media events;
- Ministry of Health updates;
- preprint/scientific note marked as unreviewed.

## Signal Requirements

Each signal should include:

- `id`
- `sourceName`
- `sourceTier`
- `url`
- `publishedAt`
- `retrievedAt`
- `title`
- `rawContent`
- `geography`
- `tags`

## Claim Requirements

Each claim should include:

- `id`
- `signalId`
- `type`
- `value` when applicable
- `unit` when applicable
- `asOfDate`
- `sourceSentence`
- `confidence`
- `corroboratingClaimIds`

Never store a count, declaration, capability assessment, or scientific assertion without a source sentence.

## Connector Rules

- One connector failure must not block the demo.
- Store raw content before extraction.
- Respect source terms and avoid restricted sources.
- Prefer small typed adapters over broad scraping frameworks.
- Keep live fetches behind graceful fallback behavior.
