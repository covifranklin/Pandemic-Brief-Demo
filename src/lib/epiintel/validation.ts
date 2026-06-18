import type {
  AudienceFrame,
  BriefEdition,
  BriefLine,
  Claim,
  CriticFinding,
  FixtureBundle,
  Outbreak,
  ReviewEvent,
  Signal
} from "./types";

export interface ValidationIssue {
  code: string;
  message: string;
  path: string;
}

export function validateFixtureBundle(bundle: FixtureBundle): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const signalIds = new Set(bundle.signals.map((signal) => signal.id));
  const claimIds = new Set(bundle.claims.map((claim) => claim.id));
  const outbreakIds = new Set(bundle.outbreaks.map((outbreak) => outbreak.id));
  const editionIds = new Set(bundle.briefEditions.map((edition) => edition.id));
  const briefLineIds = new Set(
    bundle.briefEditions.flatMap((edition) =>
      edition.sections.flatMap((section) => section.lines.map((line) => line.id))
    )
  );

  bundle.outbreaks.forEach((outbreak, index) => {
    issues.push(...validateOutbreak(outbreak, `outbreaks[${index}]`));
  });

  bundle.signals.forEach((signal, index) => {
    issues.push(...validateSignal(signal, `signals[${index}]`));
  });

  bundle.claims.forEach((claim, index) => {
    issues.push(
      ...validateClaim(claim, `claims[${index}]`, {
        signalIds,
        claimIds
      })
    );
  });

  bundle.briefEditions.forEach((edition, index) => {
    issues.push(
      ...validateBriefEdition(edition, `briefEditions[${index}]`, {
        outbreakIds,
        claimIds
      })
    );
  });

  bundle.audienceFrames.forEach((frame, index) => {
    issues.push(
      ...validateAudienceFrame(frame, `audienceFrames[${index}]`, {
        editionIds,
        briefLineIds
      })
    );
  });

  bundle.reviewEvents.forEach((event, index) => {
    issues.push(
      ...validateReviewEvent(event, `reviewEvents[${index}]`, {
        editionIds
      })
    );
  });

  return issues;
}

export function validateOutbreak(
  outbreak: Outbreak,
  path = "outbreak"
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  pushRequiredStringIssues(issues, path, outbreak, [
    "id",
    "disease",
    "pathogen",
    "status",
    "firstReported",
    "summary"
  ]);

  if (outbreak.geographies.length === 0) {
    issues.push({
      code: "missing-geographies",
      message: "Outbreak should include at least one geography.",
      path: `${path}.geographies`
    });
  }

  return issues;
}

export function validateSignal(
  signal: Signal,
  path = "signal"
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  pushRequiredStringIssues(issues, path, signal, [
    "id",
    "sourceName",
    "sourceTier",
    "url",
    "retrievedAt",
    "publishedAt",
    "title",
    "rawContent"
  ]);

  if (!signal.geography.country) {
    issues.push({
      code: "missing-source-geography",
      message: "Signal is missing a country in its geography metadata.",
      path: `${path}.geography.country`
    });
  }

  if (signal.tags.length === 0) {
    issues.push({
      code: "missing-signal-tags",
      message: "Signal should include at least one tag for filtering.",
      path: `${path}.tags`
    });
  }

  return issues;
}

export function validateClaim(
  claim: Claim,
  path = "claim",
  context?: { signalIds?: Set<string>; claimIds?: Set<string> }
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  pushRequiredStringIssues(issues, path, claim, [
    "id",
    "signalId",
    "type",
    "asOfDate",
    "sourceSentence",
    "confidence"
  ]);

  if (context?.signalIds && !context.signalIds.has(claim.signalId)) {
    issues.push({
      code: "unknown-claim-signal",
      message: `Claim references unknown signal "${claim.signalId}".`,
      path: `${path}.signalId`
    });
  }

  claim.corroboratingClaimIds.forEach((claimId, index) => {
    if (context?.claimIds && !context.claimIds.has(claimId)) {
      issues.push({
        code: "unknown-corroborating-claim",
        message: `Claim references unknown corroborating claim "${claimId}".`,
        path: `${path}.corroboratingClaimIds[${index}]`
      });
    }
  });

  return issues;
}

export function validateBriefEdition(
  edition: BriefEdition,
  path = "briefEdition",
  context?: { outbreakIds?: Set<string>; claimIds?: Set<string> }
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (context?.outbreakIds && !context.outbreakIds.has(edition.outbreakId)) {
    issues.push({
      code: "unknown-edition-outbreak",
      message: `Brief edition references unknown outbreak "${edition.outbreakId}".`,
      path: `${path}.outbreakId`
    });
  }

  edition.sections.forEach((section, sectionIndex) => {
    section.lines.forEach((line, lineIndex) => {
      issues.push(
        ...validateBriefLine(
          line,
          `${path}.sections[${sectionIndex}].lines[${lineIndex}]`,
          context
        )
      );
    });
  });

  edition.criticFindings.forEach((finding, findingIndex) => {
    issues.push(
      ...validateCriticFinding(
        finding,
        `${path}.criticFindings[${findingIndex}]`,
        context
      )
    );
  });

  return issues;
}

export function validateBriefLine(
  line: BriefLine,
  path = "briefLine",
  context?: { claimIds?: Set<string> }
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  pushRequiredStringIssues(issues, path, line, [
    "id",
    "sectionKind",
    "text",
    "confidence"
  ]);

  if (line.evidenceClaimIds.length === 0 && !allowsMissingEvidence(line)) {
    issues.push({
      code: "missing-line-evidence",
      message:
        'Brief line must include evidence claim IDs or be marked as "insufficient signal".',
      path: `${path}.evidenceClaimIds`
    });
  }

  line.evidenceClaimIds.forEach((claimId, index) => {
    if (context?.claimIds && !context.claimIds.has(claimId)) {
      issues.push({
        code: "unknown-line-evidence-claim",
        message: `Brief line references unknown claim "${claimId}".`,
        path: `${path}.evidenceClaimIds[${index}]`
      });
    }
  });

  return issues;
}

export function validateCriticFinding(
  finding: CriticFinding,
  path = "criticFinding",
  context?: { claimIds?: Set<string> }
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  pushRequiredStringIssues(issues, path, finding, [
    "id",
    "severity",
    "rule",
    "summary"
  ]);

  finding.evidenceClaimIds.forEach((claimId, index) => {
    if (context?.claimIds && !context.claimIds.has(claimId)) {
      issues.push({
        code: "unknown-finding-evidence-claim",
        message: `Critic finding references unknown claim "${claimId}".`,
        path: `${path}.evidenceClaimIds[${index}]`
      });
    }
  });

  return issues;
}

export function validateAudienceFrame(
  frame: AudienceFrame,
  path = "audienceFrame",
  context?: { editionIds?: Set<string>; briefLineIds?: Set<string> }
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  pushRequiredStringIssues(issues, path, frame, [
    "id",
    "editionId",
    "audience",
    "bottomLine",
    "ask"
  ]);

  if (context?.editionIds && !context.editionIds.has(frame.editionId)) {
    issues.push({
      code: "unknown-audience-frame-edition",
      message: `Audience frame references unknown edition "${frame.editionId}".`,
      path: `${path}.editionId`
    });
  }

  if (frame.talkingPoints.length === 0) {
    issues.push({
      code: "missing-talking-points",
      message: "Audience frame should include at least one talking point.",
      path: `${path}.talkingPoints`
    });
  }

  frame.factSourceLineIds.forEach((lineId, index) => {
    if (context?.briefLineIds && !context.briefLineIds.has(lineId)) {
      issues.push({
        code: "unknown-audience-frame-line",
        message: `Audience frame references unknown brief line "${lineId}".`,
        path: `${path}.factSourceLineIds[${index}]`
      });
    }
  });

  return issues;
}

export function validateReviewEvent(
  event: ReviewEvent,
  path = "reviewEvent",
  context?: { editionIds?: Set<string> }
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  pushRequiredStringIssues(issues, path, event, [
    "id",
    "editionId",
    "actor",
    "action",
    "createdAt"
  ]);

  if (context?.editionIds && !context.editionIds.has(event.editionId)) {
    issues.push({
      code: "unknown-review-event-edition",
      message: `Review event references unknown edition "${event.editionId}".`,
      path: `${path}.editionId`
    });
  }

  return issues;
}

function pushRequiredStringIssues<T extends object>(
  issues: ValidationIssue[],
  path: string,
  value: T,
  keys: Array<keyof T>
) {
  keys.forEach((key) => {
    const fieldValue = value[key];

    if (typeof fieldValue !== "string" || fieldValue.trim().length === 0) {
      issues.push({
        code: "missing-required-string",
        message: `Missing required string field "${String(key)}".`,
        path: `${path}.${String(key)}`
      });
    }
  });
}

function allowsMissingEvidence(line: BriefLine) {
  return (
    line.uncertaintyNote?.toLowerCase().includes("insufficient signal") ?? false
  );
}
