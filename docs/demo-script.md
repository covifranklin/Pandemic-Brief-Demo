# EpiIntel Five-Minute Demo Script

Use `http://localhost:3001` for the demo. Start by clicking **Reset demo state** so local review state is clean.

## Setup, 20 seconds

Open the cockpit on the Bundibugyo outbreak workspace.

Say: "This is a seeded, offline outbreak-intelligence cockpit. The point is not live scraping today; the point is whether an analyst can move from noisy public signals to a traceable, approved brief and audience-specific framing."

Point out the three panes:

- Signal inbox on the left.
- Brief workspace in the center.
- Evidence and critic drawer on the right.

## 1. Signals, 40 seconds

In the signal inbox, show the source mix: WHO Disease Outbreak News, Ministry of Health, Africa CDC, ReliefWeb/OCHA, GDELT-style media, and an unreviewed preprint.

Click a WHO or Ministry signal.

Say: "Each signal keeps source tier, recency, geography, tags, raw source summary, and extracted claims. The demo is deterministic, but the data shape is the same one a live connector would feed."

## 2. Synthesis Replay, 45 seconds

Click **Run synthesis**.

As stages complete, narrate:

- Ingest loads public signals.
- Extract reveals source-sentence claims.
- Assess applies confidence and corroboration.
- Differ compares the previous approved edition to the current draft.
- Draft, critic, and review prepare the analyst surface.

Say: "This is replayed locally so the demo never depends on network access or model latency."

## 3. Evidence Inspection, 60 seconds

Click **Inspect evidence** in the five-minute path panel, or select the "Operational pressure has shifted toward logistics..." line under **What changed**.

In the evidence drawer, show:

- Support strength.
- Confidence rationale.
- Supporting claims.
- Source sentence.
- Source metadata and source link.
- Corroboration.

Say: "This is the trust centerpiece: every important sentence in the brief can be audited back to a claim and source sentence."

## 4. Critic Finding, 55 seconds

Click **Show critic issue** in the five-minute path panel, or select the **Seeded critic issue** line under **Where AI helps**.

Show the drawer state:

- No supporting claims.
- Unsupported forecast language.
- Critic guardrail failures.
- Recommended fix.

Say: "The critic is deterministic. It catches unsupported numbers, missing evidence, and banned predictive phrasing before approval. This seeded issue is here deliberately so reviewers can see the guardrail working."

## 5. Approval Moment, 35 seconds

Click **Approve edition**.

Show:

- Edition status changes to approved.
- Review history records the approval event.
- Reset remains available for rehearsals.

Say: "The approval path is intentionally simple for the demo. Production audit storage can come later; here, reviewers can see the state transition and event history."

## 6. Audience Frame, 55 seconds

Scroll to **Audience frames**.

Switch between:

- Peter Piot / Accra Reset.
- African health minister.
- European Commission president.
- Research seminar.

Show fact-preservation checks and fact-source lines.

Say: "Audience framing changes emphasis, not facts. Each frame references approved brief-line IDs and introduces no new figures or unsupported claims."

Click a fact-source line and show the evidence drawer update.

## 7. Export Preview, 30 seconds

Click **Email preview** or **Export PDF** in the cockpit header.

Show:

- Email-style memo for the selected audience frame.
- Print-ready brief.
- Evidence footnotes and source appendix.

Say: "For the MVP, export is a styled preview route rather than production email/PDF delivery. It is enough to show the artifact and keep the evidence chain visible."

## Close, 20 seconds

Say: "The demo proves the loop: public signals become claims, claims become a brief, the brief is critic-checked and human-approved, then reframed for a specific audience without losing provenance."

If anything is out of sync during rehearsal, click **Reset demo state** and start again.
