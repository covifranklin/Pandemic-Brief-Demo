# EpiIntel Build Prompt Breakdown

Use these prompts in order. Each prompt is intentionally scoped so an agent can complete it, verify it, and leave the repo in a usable state.

## Capability Key

- **5.5**: Use for ambiguous product judgment, visual design, architecture choices, synthesis quality, and final polish.
- **5.4**: Use for bounded implementation, fixtures, tests, refactors, docs, and routine UI wiring once the design direction is clear.

## Prompt 1: Scaffold The App

**Capability:** 5.4

**Depends on:** none

**Prompt:**

```text
Read CLAUDE.md, docs/mvp-plan.md, and claude/agents.md. Scaffold the EpiIntel demo as a Next.js App Router project with TypeScript, Tailwind, and lucide-react. Keep the app focused on the single-outbreak demo cockpit, not a landing page. Add sensible scripts for dev, build, lint, and typecheck. Create the initial app shell and a root outbreak cockpit route. Verify the app starts locally.
```

**Expected output:**

- Next.js app structure.
- Tailwind configured.
- App shell route loads.
- Basic responsive page frame.
- Dev server verified.

## Prompt 2: Define Demo Types And Fixture Shape

**Capability:** 5.4

**Depends on:** Prompt 1

**Prompt:**

```text
Use the epiintel-source-ingestion and epiintel-briefing skills. Define TypeScript types for Outbreak, Signal, Claim, BriefEdition, BriefLine, AudienceFrame, ReviewEvent, and CriticFinding according to docs/mvp-plan.md. Add fixture loader helpers that import local JSON or TS fixture objects. Keep this local and deterministic; do not add a database. Add lightweight validation helpers so missing sourceSentence, evidence IDs, or source metadata are easy to catch.
```

**Expected output:**

- Shared domain types.
- Fixture module structure.
- Validation helpers.
- No backend/database dependency.

## Prompt 3: Seed Credible Demo Data

**Capability:** 5.5

**Depends on:** Prompt 2

**Prompt:**

```text
Create realistic seeded demo data for one Ebola-family outbreak workspace. Include 16-24 signals from WHO Disease Outbreak News, ReliefWeb/OCHA, Africa CDC, GDELT-style media events, one Ministry of Health update, and one preprint/scientific note clearly marked unreviewed. Create extracted claims with sourceSentence, sourceTier, URL, timestamps, confidence, and corroboration links. Create one previous approved edition and one current draft edition. Include at least one seeded issue that the critic checks should flag.
```

**Expected output:**

- Credible fixture data.
- Claims trace back to signals.
- Historical and current editions.
- One deliberate guardrail issue for demo drama.

## Prompt 4: Build The Visual System And Cockpit Layout

**Capability:** 5.5

**Depends on:** Prompt 1

**Prompt:**

```text
Use the epiintel-ui-lead agent and epiintel-ui-review skill. Design and implement the EpiIntel cockpit visual system: a dense, calm, serious intelligence interface with a three-pane desktop layout and a mobile tab/stack layout. Build the static shell for signal inbox, brief workspace, and evidence/critic drawer. Use modest radius, strong typography, accessible focus states, labels beyond color, and lucide icons for common actions. Do not build a marketing hero.
```

**Expected output:**

- Strong first impression UI.
- Desktop three-pane layout.
- Mobile responsive layout.
- Accessible base components.

## Prompt 5: Implement Signal Inbox And Filters

**Capability:** 5.4

**Depends on:** Prompts 2-4

**Prompt:**

```text
Implement the signal inbox using the seeded fixtures. Show source, tier, recency, geography, tags, extraction status, and confidence coverage. Add filters for source tier, tag, geography, and status. Include populated, empty, and no-results states. Selecting a signal should expose its raw content summary and related extracted claims without losing the cockpit context.
```

**Expected output:**

- Functional signal list.
- Filtering.
- Selected signal state.
- Claims linked from signals.

## Prompt 6: Implement Brief Workspace

**Capability:** 5.4

**Depends on:** Prompts 2-4

**Prompt:**

```text
Implement the five-section brief workspace: What we know, What we do not know, What changed, Decisions needed, and Where AI helps. Render brief lines with confidence labels, uncertainty notes, and evidence count. Selecting a line should update shared selected state for the evidence drawer. Include draft, in-review, and approved edition status UI.
```

**Expected output:**

- Five briefing sections.
- Selectable brief lines.
- Confidence and uncertainty visible.
- Edition status visible.

## Prompt 7: Implement Evidence Drawer

**Capability:** 5.5

**Depends on:** Prompts 2, 3, 6

**Prompt:**

```text
Use the epiintel-evidence-architect agent. Implement the evidence drawer for the selected brief line. Show supporting claims, source sentences, source metadata, URL, confidence rationale, corroborating claims, and signal context. Make it obvious whether the brief line is strongly supported, weakly supported, or marked insufficient signal. The interaction should be the trust centerpiece of the demo.
```

**Expected output:**

- Click brief line -> evidence appears.
- Claims and source sentences are clear.
- Confidence rationale is visible.
- Weak evidence state is polished.

## Prompt 8: Add Guardrail And Critic Checks

**Capability:** 5.5

**Depends on:** Prompts 2, 3, 6, 7

**Prompt:**

```text
Use the epiintel-synthesis-critic agent and epiintel-briefing skill. Implement deterministic critic checks for unsupported numbers, brief lines without evidence or insufficient-signal marking, audience frames that reference unknown line IDs, banned predictive phrasing, and quote text not found in source sentences. Render the critic panel with severity, affected line, reason, and recommended fix. Ensure the seeded issue is caught.
```

**Expected output:**

- Guardrail check functions.
- Critic panel.
- Seeded issue flagged.
- Passing checks displayed too.

## Prompt 9: Implement Demo Synthesis Replay

**Capability:** 5.4

**Depends on:** Prompts 2, 3, 6, 8

**Prompt:**

```text
Implement a deterministic runSynthesis() demo service that replays the pipeline from signals to claims to brief edition using seeded data. It should create or reveal run stages for ingest, extract, assess, differ, draft, critic, and review. Add a "Run synthesis" or "Replay synthesis" control in the UI with loading and completion states. Do not require live AI or network access.
```

**Expected output:**

- Replayable synthesis flow.
- Loading/progress UI.
- Run stage data.
- No network requirement.

## Prompt 10: Add Optional Anthropic Integration Stub

**Capability:** 5.4

**Depends on:** Prompt 9

**Prompt:**

```text
Add an optional Anthropic integration boundary behind environment flags, but keep deterministic fixtures as the default. Create service interfaces and placeholder/example prompts for extraction, drafting, criticism, and audience framing. If no API key is present, the app must keep working exactly via fixtures. Document the env vars in .env.example.
```

**Expected output:**

- Clean AI service boundary.
- Env-gated optional integration.
- Fixture fallback remains default.
- `.env.example`.

## Prompt 11: Implement Review Actions And Audit Trail

**Capability:** 5.4

**Depends on:** Prompts 6-9

**Prompt:**

```text
Implement demo review actions: approve edition, request revision, mark line as needs evidence, and add reviewer note. Store state locally in React state or browser storage for the demo. Render ReviewEvent history with actor, action, timestamp, and before/after summary where applicable. Keep the primary approval path simple and reliable.
```

**Expected output:**

- Working review controls.
- Local review event history.
- Approval moment.
- Clear demo state reset path.

## Prompt 12: Implement Audience Framing

**Capability:** 5.5

**Depends on:** Prompts 2, 3, 6, 8, 11

**Prompt:**

```text
Use the epiintel-briefing skill. Implement audience frame previews for Peter Piot / Accra Reset, African health minister, European Commission president, and research seminar. Each frame should include bottom line, three talking points, and one ask. Enforce that each frame references approved brief line IDs and introduces no new facts. Render fact-source links back to the underlying brief lines and evidence drawer.
```

**Expected output:**

- Audience switcher.
- Four useful frames.
- Fact-preservation constraints.
- Links back to brief/evidence.

## Prompt 13: Add Print, PDF, And Email Preview Routes

**Capability:** 5.4

**Depends on:** Prompts 6, 7, 12

**Prompt:**

```text
Create print-ready and email-preview surfaces for an approved brief and selected audience frame. This can be a print route and styled preview rather than full production PDF/email delivery. Include evidence footnotes or source appendix. Add export buttons from the cockpit that open these previews.
```

**Expected output:**

- Print-friendly route.
- Email-style preview.
- Evidence/source appendix.
- Export buttons wired.

## Prompt 14: Add Connector Stubs

**Capability:** 5.4

**Depends on:** Prompts 2, 3, 9

**Prompt:**

```text
Use the epiintel-source-ingestion skill. Add connector stub modules for WHO Disease Outbreak News, ReliefWeb, Africa CDC, and GDELT-style media events. Each connector should expose the same interface and return seeded data by default. Include graceful error objects for future live fetch failures. Do not make live network calls required for the app.
```

**Expected output:**

- Connector interface.
- Four stub connectors.
- Seeded fallback behavior.
- Clear future extension points.

## Prompt 15: Add Tests For Guardrails And Data Integrity

**Capability:** 5.4

**Depends on:** Prompts 2, 3, 8, 12, 14

**Prompt:**

```text
Add focused tests for fixture integrity, claim provenance, brief line evidence links, critic checks, audience-frame fact preservation, and connector fallback behavior. Keep the test suite fast. Ensure the deliberately seeded critic issue is caught by tests.
```

**Expected output:**

- Fast test suite.
- Data integrity tests.
- Guardrail tests.
- Connector fallback tests.

## Prompt 16: Responsive And Accessibility QA Pass

**Capability:** 5.5

**Depends on:** Prompts 4-13

**Prompt:**

```text
Use the epiintel-ui-review skill. Run a full responsive and accessibility QA pass on the cockpit, evidence drawer, critic panel, audience frames, and export previews. Fix text overflow, overlapping UI, weak focus states, unlabeled icon buttons, color-only statuses, mobile layout issues, and awkward empty/loading/error states. Verify desktop and mobile in browser.
```

**Expected output:**

- Polished responsive UI.
- Better accessibility.
- Browser-verified core screens.
- No obvious clipping or overlap.

## Prompt 17: Demo Script And Reset State

**Capability:** 5.5

**Depends on:** Prompts 9, 11, 12, 13, 16

**Prompt:**

```text
Use the epiintel-demo-producer agent. Create a concise demo script and add any small product affordances needed to make the five-minute demo smooth. Include a reset-demo-state control if local state persists. The script should walk from signals to synthesis replay to evidence inspection to critic finding to approval to audience frame to export preview.
```

**Expected output:**

- Demo script in docs.
- Reset state control if needed.
- Smooth five-minute show path.
- Any tiny UI labels needed for clarity.

## Prompt 18: Final Integration And Build Verification

**Capability:** 5.5

**Depends on:** all previous prompts

**Prompt:**

```text
Perform final integration for the EpiIntel demo. Run lint, typecheck, tests, and production build. Start the app and manually verify the full workflow: signal review, synthesis replay, brief line selection, evidence inspection, critic panel, approval, audience framing, and export preview. Fix any breakage, then summarize what is complete, what is mocked, and what is deferred.
```

**Expected output:**

- Passing verification commands.
- Browser-checked workflow.
- Honest completion summary.
- Known mock/deferred list.

## Suggested Execution Batches

Run in batches, not all at once:

1. Foundation: Prompts 1-3.
2. Core UI: Prompts 4-7.
3. Trust workflow: Prompts 8-12.
4. Demo support: Prompts 13-15.
5. Polish and ship: Prompts 16-18.

## Capability Summary

| Prompt | Task | Capability |
|---|---|---|
| 1 | Scaffold app | 5.4 |
| 2 | Types and fixtures shape | 5.4 |
| 3 | Seed credible demo data | 5.5 |
| 4 | Visual system and cockpit layout | 5.5 |
| 5 | Signal inbox and filters | 5.4 |
| 6 | Brief workspace | 5.4 |
| 7 | Evidence drawer | 5.5 |
| 8 | Guardrail and critic checks | 5.5 |
| 9 | Demo synthesis replay | 5.4 |
| 10 | Optional Anthropic integration stub | 5.4 |
| 11 | Review actions and audit trail | 5.4 |
| 12 | Audience framing | 5.5 |
| 13 | Print/PDF/email preview | 5.4 |
| 14 | Connector stubs | 5.4 |
| 15 | Tests | 5.4 |
| 16 | Responsive/accessibility QA | 5.5 |
| 17 | Demo script and reset state | 5.5 |
| 18 | Final integration | 5.5 |
