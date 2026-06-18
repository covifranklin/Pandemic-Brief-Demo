# EpiIntel Agent Map

This file explains how to use the project-scoped Claude Code agents and skills.

Official Claude Code project subagents live in `.claude/agents/`. Project skills live in `.claude/skills/`.

## Recommended Agent Set

Use these subagents for focused work:

- `epiintel-ui-lead`: design and implement the reviewer cockpit and demo workflow.
- `epiintel-evidence-architect`: protect data model, evidence links, guardrails, and auditability.
- `epiintel-source-ingestion`: design seeded and live source ingestion without overbuilding.
- `epiintel-synthesis-critic`: review generated briefing content for unsupported claims, overclaiming, and unsafe certainty.
- `epiintel-demo-producer`: keep the demo slice coherent, polished, and rehearsable.

## Recommended Skills

Use these project skills when the task matches:

- `/epiintel-demo-slice`: keep implementation scoped to the demo-first MVP.
- `/epiintel-briefing`: write or review outbreak briefs, claims, critic findings, and audience frames.
- `/epiintel-ui-review`: review frontend UX for the operational cockpit.
- `/epiintel-source-ingestion`: work on source fixtures, connector stubs, extraction, and provenance.

## Operating Pattern

For product-building tasks:

1. Start with `/epiintel-demo-slice`.
2. Use `epiintel-ui-lead` for UI implementation or review.
3. Use `epiintel-evidence-architect` before changing claim, evidence, or brief schemas.
4. Use `epiintel-synthesis-critic` before shipping generated brief text.
5. Use `epiintel-demo-producer` near the end to make the flow showable.

Keep the work demo-real: the UI, guardrails, and evidence links must work; production ingestion and durable infrastructure can remain mocked or deferred.
