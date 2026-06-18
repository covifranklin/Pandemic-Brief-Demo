import type {
  AudienceFrame,
  BriefEdition,
  BriefLine,
  Claim,
  CriticSeverity
} from "./types";

export type GuardrailStatus = "pass" | "fail";

export interface GuardrailCheckResult {
  id: string;
  status: GuardrailStatus;
  severity: CriticSeverity;
  rule: string;
  label: string;
  reason: string;
  recommendation: string;
  affectedLineId?: string;
  affectedAudienceFrameId?: string;
  evidenceClaimIds: string[];
}

interface CriticInput {
  audienceFrames: AudienceFrame[];
  claims: Claim[];
  editions: BriefEdition[];
  targetEditionId?: string;
}

const bannedPredictivePatterns = [
  /\bwill reach\b/i,
  /\bis expected to reach\b/i,
  /\bare expected to reach\b/i,
  /\bwill spread\b/i,
  /\bwill become\b/i
];

export function runCriticChecks({
  audienceFrames,
  claims,
  editions,
  targetEditionId
}: CriticInput): GuardrailCheckResult[] {
  const claimById = new Map(claims.map((claim) => [claim.id, claim]));
  const targetEdition =
    editions.find((edition) => edition.id === targetEditionId) ??
    editions.find((edition) => edition.status === "draft") ??
    editions[0];

  if (!targetEdition) {
    return [];
  }

  return [
    ...checkUnsupportedNumbers(targetEdition, claimById),
    ...checkMissingEvidence(targetEdition),
    ...checkAudienceFrameReferences(audienceFrames, editions),
    ...checkBannedPredictivePhrasing(targetEdition, claimById),
    ...checkQuotedText(targetEdition, audienceFrames, claimById)
  ];
}

function checkUnsupportedNumbers(
  edition: BriefEdition,
  claimById: Map<string, Claim>
): GuardrailCheckResult[] {
  const failures: GuardrailCheckResult[] = [];
  const lines = getBriefLines(edition);

  lines.forEach((line) => {
    const numericTokens = extractNumericTokens(line.text);

    if (numericTokens.length === 0) {
      return;
    }

    const claims = getLineClaims(line, claimById);
    const supportedTokens = new Set(
      claims.flatMap((claim) => [
        ...extractNumericTokens(claim.sourceSentence),
        ...extractNumericTokens(String(claim.value ?? ""))
      ])
    );
    const unsupportedTokens = numericTokens.filter(
      (token) => !supportedTokens.has(token)
    );

    if (claims.length === 0 || unsupportedTokens.length > 0) {
      failures.push({
        affectedLineId: line.id,
        evidenceClaimIds: line.evidenceClaimIds,
        id: `unsupported-number-${line.id}`,
        label: "Unsupported numbers",
        reason:
          claims.length === 0
            ? "Brief line contains a number but has no evidence claims."
            : `Number(s) ${unsupportedTokens.join(", ")} do not appear in linked source sentences or claim values.`,
        recommendation:
          "Attach source claims containing the figure or rewrite the line without unsupported numbers.",
        rule: "unsupported-numbers",
        severity: "error",
        status: "fail"
      });
    }
  });

  if (failures.length > 0) {
    return failures;
  }

  return [
    {
      evidenceClaimIds: [],
      id: "unsupported-numbers-pass",
      label: "Unsupported numbers",
      reason: "All numeric brief lines have evidence claims containing their figures.",
      recommendation: "Keep figures tied to claim IDs during edits.",
      rule: "unsupported-numbers",
      severity: "info",
      status: "pass"
    }
  ];
}

function checkMissingEvidence(edition: BriefEdition): GuardrailCheckResult[] {
  const failures = getBriefLines(edition)
    .filter(
      (line) =>
        line.evidenceClaimIds.length === 0 && !isMarkedInsufficientSignal(line)
    )
    .map<GuardrailCheckResult>((line) => ({
      affectedLineId: line.id,
      evidenceClaimIds: [],
      id: `missing-evidence-${line.id}`,
      label: "Evidence coverage",
      reason:
        "Brief line has no evidence claim IDs and is not marked as insufficient signal.",
      recommendation:
        'Add evidence claim IDs or mark the uncertainty note with "insufficient signal".',
      rule: "missing-evidence",
      severity: "error",
      status: "fail"
    }));

  if (failures.length > 0) {
    return failures;
  }

  return [
    {
      evidenceClaimIds: [],
      id: "missing-evidence-pass",
      label: "Evidence coverage",
      reason:
        "Every brief line has evidence claims or an explicit insufficient-signal caveat.",
      recommendation: "Keep this check passing before approval.",
      rule: "missing-evidence",
      severity: "info",
      status: "pass"
    }
  ];
}

function checkAudienceFrameReferences(
  frames: AudienceFrame[],
  editions: BriefEdition[]
): GuardrailCheckResult[] {
  const failures: GuardrailCheckResult[] = [];
  const editionById = new Map(editions.map((edition) => [edition.id, edition]));

  frames.forEach((frame) => {
    const edition = editionById.get(frame.editionId);
    const approvedLineIds = new Set(
      edition?.status === "approved" ? getBriefLines(edition).map((line) => line.id) : []
    );
    const unknownLineIds = frame.factSourceLineIds.filter(
      (lineId) => !approvedLineIds.has(lineId)
    );

    if (!edition || edition.status !== "approved" || unknownLineIds.length > 0) {
      failures.push({
        affectedAudienceFrameId: frame.id,
        evidenceClaimIds: [],
        id: `audience-frame-reference-${frame.id}`,
        label: "Audience frame references",
        reason: !edition
          ? `Audience frame references unknown edition "${frame.editionId}".`
          : edition.status !== "approved"
            ? `Audience frame references edition "${frame.editionId}", which is not approved.`
            : `Audience frame references unknown approved line ID(s): ${unknownLineIds.join(", ")}.`,
        recommendation:
          "Point each audience frame fact source to line IDs from an approved brief edition.",
        rule: "audience-frame-references",
        severity: "error",
        status: "fail"
      });
    }
  });

  if (failures.length > 0) {
    return failures;
  }

  return [
    {
      evidenceClaimIds: [],
      id: "audience-frame-references-pass",
      label: "Audience frame references",
      reason: "Audience frames only reference line IDs from approved editions.",
      recommendation:
        "Preserve approved line IDs when adding new audience frame variants.",
      rule: "audience-frame-references",
      severity: "info",
      status: "pass"
    }
  ];
}

function checkBannedPredictivePhrasing(
  edition: BriefEdition,
  claimById: Map<string, Claim>
): GuardrailCheckResult[] {
  const failures = getBriefLines(edition).flatMap((line) => {
    const matchedPattern = bannedPredictivePatterns.find((pattern) =>
      pattern.test(line.text)
    );

    if (!matchedPattern) {
      return [];
    }

    const claims = getLineClaims(line, claimById);
    const isQuotedSourceUncertainty =
      isMarkedInsufficientSignal(line) ||
      claims.some((claim) => matchedPattern.test(claim.sourceSentence));

    if (isQuotedSourceUncertainty) {
      return [];
    }

    return [
      {
        affectedLineId: line.id,
        evidenceClaimIds: line.evidenceClaimIds,
        id: `banned-predictive-phrasing-${line.id}`,
        label: "Predictive phrasing",
        reason:
          "Brief line uses banned predictive phrasing as a finding rather than quoted source uncertainty.",
        recommendation:
          'Replace forecast-like language with sourced uncertainty, such as "signals suggest" or "insufficient signal".',
        rule: "banned-predictive-phrasing",
        severity: "error",
        status: "fail"
      } satisfies GuardrailCheckResult
    ];
  });

  if (failures.length > 0) {
    return failures;
  }

  return [
    {
      evidenceClaimIds: [],
      id: "banned-predictive-phrasing-pass",
      label: "Predictive phrasing",
      reason:
        "No banned forecast phrasing appears outside source-backed uncertainty.",
      recommendation:
        "Keep precise forecasts out of briefing lines unless explicitly quoted and caveated.",
      rule: "banned-predictive-phrasing",
      severity: "info",
      status: "pass"
    }
  ];
}

function checkQuotedText(
  edition: BriefEdition,
  frames: AudienceFrame[],
  claimById: Map<string, Claim>
): GuardrailCheckResult[] {
  const failures: GuardrailCheckResult[] = [];

  getBriefLines(edition).forEach((line) => {
    const quotedSnippets = extractQuotedSnippets(line.text);

    if (quotedSnippets.length === 0) {
      return;
    }

    const sourceSentences = getLineClaims(line, claimById).map((claim) =>
      normalizeText(claim.sourceSentence)
    );
    const missingSnippets = quotedSnippets.filter(
      (snippet) =>
        !sourceSentences.some((sentence) =>
          sentence.includes(normalizeText(snippet))
        )
    );

    if (missingSnippets.length > 0) {
      failures.push({
        affectedLineId: line.id,
        evidenceClaimIds: line.evidenceClaimIds,
        id: `quoted-text-${line.id}`,
        label: "Quoted text",
        reason: `Quoted text not found in linked source sentences: ${missingSnippets.join(", ")}.`,
        recommendation:
          "Remove the quote or attach a source claim whose sentence contains the quoted wording.",
        rule: "quoted-text-source-match",
        severity: "error",
        status: "fail"
      });
    }
  });

  frames.forEach((frame) => {
    const frameText = [
      frame.bottomLine,
      ...frame.talkingPoints,
      frame.ask
    ].join(" ");
    const quotedSnippets = extractQuotedSnippets(frameText);

    if (quotedSnippets.length > 0) {
      failures.push({
        affectedAudienceFrameId: frame.id,
        evidenceClaimIds: [],
        id: `quoted-text-audience-frame-${frame.id}`,
        label: "Quoted text",
        reason:
          "Audience frame contains quote-like text; quoted audience wording must be backed by source sentences.",
        recommendation:
          "Remove quote marks from reframing copy unless the exact quote is sourced.",
        rule: "quoted-text-source-match",
        severity: "warning",
        status: "fail"
      });
    }
  });

  if (failures.length > 0) {
    return failures;
  }

  return [
    {
      evidenceClaimIds: [],
      id: "quoted-text-source-match-pass",
      label: "Quoted text",
      reason: "No fabricated or unsupported quoted text was detected.",
      recommendation:
        "Keep exact quotations tied to source sentences if quotes are added later.",
      rule: "quoted-text-source-match",
      severity: "info",
      status: "pass"
    }
  ];
}

function getBriefLines(edition: BriefEdition) {
  return edition.sections.flatMap((section) => section.lines);
}

function getLineClaims(line: BriefLine, claimById: Map<string, Claim>) {
  return line.evidenceClaimIds.flatMap((claimId) => {
    const claim = claimById.get(claimId);
    return claim ? [claim] : [];
  });
}

function extractNumericTokens(text: string) {
  return Array.from(text.matchAll(/\b\d+(?:[.,]\d+)?\b/g)).map((match) =>
    match[0].replace(/,/g, "")
  );
}

function extractQuotedSnippets(text: string) {
  return [
    ...Array.from(text.matchAll(/"([^"]+)"/g)).map((match) => match[1]),
    ...Array.from(text.matchAll(/(?:^|\s)'([^']+)'(?=\s|[.,;:!?]|$)/g)).map(
      (match) => match[1]
    )
  ]
    .filter((snippet) => snippet.trim().length > 0);
}

function isMarkedInsufficientSignal(line: BriefLine) {
  return (
    line.uncertaintyNote?.toLowerCase().includes("insufficient signal") ?? false
  );
}

function normalizeText(text: string) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}
