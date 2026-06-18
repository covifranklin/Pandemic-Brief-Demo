# EpiIntel Project Instructions

## Product Thesis

EpiIntel is not a forecasting tool. It is a decision-support briefing engine that turns fragmented public outbreak signals into reviewed, evidence-linked weekly intelligence.

The demo succeeds when a viewer can see:

1. messy signals entering the system;
2. claims extracted with source sentences preserved;
3. a brief drafted only from those claims;
4. a reviewer approving, editing, or challenging the draft;
5. every important statement linking back to evidence;
6. audience framing that changes emphasis, not facts.

## MVP Priority

This is a demo. Optimize for a strong, believable product experience before production infrastructure.

Prefer:

- seeded realistic data over brittle full ingestion;
- deterministic mock pipeline fallbacks over broken live AI;
- a polished reviewer cockpit over admin screens;
- evidence traceability over model sophistication;
- a visible audit trail over hidden backend cleverness.

Defer:

- multi-outbreak portfolio;
- role-based auth;
- full Postgres/pgvector if local JSON or SQLite is enough for the demo;
- production scheduling;
- restricted sources;
- governance-map v3 features.

## UI Direction

Build an operational cockpit, not a landing page.

Core surfaces:

- signal inbox with source, tier, recency, location, and extraction status;
- briefing workspace with five memo sections;
- right-side evidence drawer for the selected brief line;
- confidence and uncertainty flags visible beside claims;
- critic findings with pass/fail guardrail status;
- approval and edition history;
- audience frame preview for 3-4 named audiences.

The first screen should be the working product. Keep layout calm, dense, and credible.

## Non-Negotiable Product Rules

- No figure may appear in a brief unless it links to a claim ID.
- Every claim must preserve `sourceSentence`, `url`, `sourceName`, `retrievedAt`, and `sourceTier`.
- Audience framing must not add facts.
- The system must say "insufficient signal" when evidence is weak.
- The demo must never fabricate quotes from real people.
- Avoid predictive claims. Describe trajectory, uncertainty, and decision implications.
- The Critic pass should be visible in the UI.

## Suggested Stack

Default to Next.js App Router, React, TypeScript, Tailwind, and lucide-react.

Use local fixture data first:

- `data/demo/signals.json`
- `data/demo/claims.json`
- `data/demo/brief-editions.json`
- `data/demo/audience-frames.json`

Add real connector stubs only where they improve the demo without destabilizing it.

## Verification Expectations

Before calling a UI task done:

- run available lint/type/test commands;
- start the dev server when applicable;
- inspect desktop and mobile layouts;
- verify the main workflow: signal -> extraction -> draft -> evidence -> critic -> approve -> frame;
- check that long source titles, locations, and brief lines do not overflow.

Do not claim live ingestion or live AI if the demo is using seeded data.
