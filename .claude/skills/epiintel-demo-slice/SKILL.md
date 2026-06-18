---
name: epiintel-demo-slice
description: Use when planning, implementing, reviewing, or scoping EpiIntel MVP/demo work. Keeps the project focused on a polished single-outbreak briefing cockpit with seeded data, evidence traceability, critic checks, and audience framing instead of production platform scope.
---

# EpiIntel Demo Slice

Use this skill to keep work aligned with the MVP in `docs/mvp-plan.md`.

## Default Build Bias

Prefer demo-real behavior over production infrastructure.

Build first:

- single outbreak workspace;
- seeded signals and claims;
- reviewer cockpit;
- evidence drawer;
- critic checks;
- audience frame preview;
- print/email preview route.

Defer:

- full auth;
- scheduled jobs;
- multiple outbreaks;
- pgvector;
- production email;
- restricted data sources;
- governance platform features.

## Demo Integrity Rules

- The main workflow must work without network access.
- Live AI or live connectors may enhance the demo but must have deterministic fallbacks.
- Never claim a mocked step is live.
- Keep UI controls functional on the primary path.
- Do not add admin screens until the cockpit is polished.

## Before Finishing A Task

Check whether the change improves one of:

- comprehension of what changed;
- trust through evidence;
- reviewer control;
- audience usefulness;
- demo reliability;
- visual polish.

If it does not, leave it for later.
