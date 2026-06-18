---
name: epiintel-ui-review
description: Use when designing, implementing, or reviewing EpiIntel frontend UI for the demo cockpit, including signal inbox, evidence drawer, critic panel, approval flow, responsive behavior, visual polish, and accessibility.
---

# EpiIntel UI Review

Use this skill for frontend work on the EpiIntel demo.

## Product Shape

Build an operational cockpit:

- signal list;
- brief workspace;
- evidence/critic drawer;
- approval and edition status;
- audience frame preview.

Do not build a marketing landing page as the main experience.

## Visual Standard

- Dense, calm, credible.
- Modest border radius.
- Clear hierarchy.
- Good contrast.
- Status labels include text, not color alone.
- Use icons for common actions when available.
- Avoid decorative gradients, blobs, and empty card piles.

## Required States

For primary surfaces include:

- populated;
- loading;
- empty;
- error;
- selected;
- pending mutation;
- approved/success.

## Responsive Checks

Desktop can use a three-pane cockpit. Mobile should collapse into tabs or stacked panels.

Check:

- no horizontal overflow except intentional tables;
- no clipped source titles or brief lines;
- evidence drawer remains reachable;
- action buttons remain tappable;
- selected state is obvious.

## Done Criteria

The user can complete:

signal review -> brief line selection -> evidence inspection -> critic review -> approval -> audience frame preview.
