# EpiIntel MVP/Demo Plan

## Executive Decision

Amend the original pilot plan into a demo-first MVP: build the complete human-in-the-loop briefing experience with seeded, realistic outbreak data and optional live connector stubs. The demo should feel like a credible pilot cockpit, while avoiding eight weeks of production plumbing before anyone can react to the product.

The MVP is not "fake." Evidence traceability, confidence labels, critic checks, audience reframing constraints, and reviewer approval should be real product behavior. Ingestion scale, scheduling, auth, pgvector, and delivery infrastructure can wait.

## Demo Promise

In five minutes, a viewer should understand:

1. what changed in the outbreak this week;
2. what is still uncertain;
3. which decisions need attention;
4. why each important claim is supported;
5. how the same approved brief can be reframed for different principals without changing facts.

## Primary User

A senior global health advisor or analyst preparing a weekly outbreak briefing for Peter Piot / Accra Reset-style decision-makers.

## MVP Scope

Build one outbreak workspace for Bundibugyo or another Ebola-family outbreak.

Use 16-24 seeded signals across:

- WHO Disease Outbreak News;
- ReliefWeb / OCHA;
- Africa CDC;
- GDELT-style media events;
- one Ministry of Health update;
- one preprint or scientific note, clearly marked unreviewed.

Each seeded signal should contain enough text to extract concrete claims and uncertainty. Use real public URLs where practical, but keep local fixture data as the demo source of truth.

## Core User Flow

1. Open the outbreak cockpit.
2. See a signal inbox grouped by source tier, recency, and extraction status.
3. Run or replay synthesis.
4. Review extracted claims with source sentences.
5. Inspect the generated five-section brief:
   - What we know
   - What we do not know
   - What changed
   - Decisions needed
   - Where AI helps
6. Click any brief line to open its evidence drawer.
7. Review critic findings and guardrail checks.
8. Approve the edition.
9. Switch audience framing for:
   - Peter Piot / Accra Reset
   - African health minister
   - European Commission president
   - research seminar
10. Export or preview PDF/email as a polished artifact. This can be generated client-side or represented as a print-ready route for the MVP.

## MVP Data Model

Use typed local data first. Move to Prisma/Postgres only when the UI and workflow are working.

Minimum objects:

- `Outbreak`: id, disease, pathogen, status, geographies, firstReported, summary
- `Signal`: id, sourceName, sourceTier, url, retrievedAt, publishedAt, title, rawContent, geography, tags
- `Claim`: id, signalId, type, value, unit, asOfDate, sourceSentence, confidence, corroboratingClaimIds
- `BriefEdition`: id, outbreakId, status, editionNumber, createdAt, approvedAt, sections, criticFindings
- `BriefLine`: id, sectionKind, text, confidence, evidenceClaimIds, uncertaintyNote
- `AudienceFrame`: id, editionId, audience, bottomLine, talkingPoints, ask, factSourceLineIds
- `ReviewEvent`: id, editionId, actor, action, before, after, createdAt

## Guardrail Checks

Implement lightweight checks that can run on fixtures and generated drafts:

- every number in a brief line has at least one evidence claim;
- every brief line has at least one evidence claim or is explicitly marked "insufficient signal";
- audience frames reference approved brief line IDs;
- no banned predictive phrasing such as "will reach" or "is expected to reach" unless quoted as source uncertainty;
- no quoted text unless it exists in a source sentence.

Show these checks in the UI as the Critic panel.

## UI Requirements

The demo should look like a serious intelligence product:

- three-pane desktop layout: signal list, brief workspace, evidence/critic drawer;
- mobile layout that becomes stacked tabs;
- dense tables for signals and claims;
- clear confidence markers that include labels, not color alone;
- icon buttons with tooltips for refresh, rerun, approve, export, and copy;
- stable cards or rows with modest radius;
- no marketing hero;
- no decorative gradient blobs;
- empty/loading/error states for the signal inbox, synthesis run, and export preview.

Use a restrained palette with neutrals plus purposeful accents for evidence, uncertainty, and urgent decisions.

## Implementation Phases

### Phase 0: Product Skeleton, 1-2 Days

- Create Next.js app.
- Add Tailwind, TypeScript, lucide-react.
- Add fixture schema/types.
- Build the app shell and outbreak cockpit route.
- Seed initial outbreak, signals, claims, and one approved historical edition.

### Phase 1: Reviewer Cockpit, 2-4 Days

- Signal inbox with filters.
- Brief workspace with five sections.
- Evidence drawer keyed by selected brief line.
- Confidence and uncertainty UI.
- Edition status and review actions.

### Phase 2: Demo Pipeline, 2-3 Days

- Add `runSynthesis()` service that can use fixtures deterministically.
- Add optional Anthropic integration behind an env flag.
- Persist or simulate run logs.
- Add critic checks and visible pass/fail findings.

### Phase 3: Audience Framing + Export, 2-3 Days

- Audience switcher.
- Frame preview that references approved brief lines.
- Print/PDF-friendly edition route.
- Email-style preview.

### Phase 4: Polish + Rehearsal, 2-4 Days

- Responsive QA.
- Demo script.
- Error/empty/loading states.
- One complete dry run from raw signals to approved audience frame.

## Later Pilot Work

Move these out of the demo:

- Postgres + pgvector;
- scheduled connector jobs;
- auth allowlist;
- PDF/email delivery service;
- multiple outbreaks;
- long-term eval harness;
- durable audit database;
- ProMED/restricted source handling.

Bring them back only after the demo proves the workflow and product appetite.

## Success Criteria

The MVP is successful when:

- the UI is strong enough to show without apology;
- the evidence drawer makes the brief feel trustworthy;
- the critic panel catches at least one seeded issue in the demo;
- the audience frame visibly changes emphasis while preserving facts;
- the whole workflow can be demonstrated without network access;
- optional live AI or live connectors enhance the demo but are not required for it to work.
