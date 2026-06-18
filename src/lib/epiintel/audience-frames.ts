import type { AudienceFrame, BriefEdition, BriefLine } from "./types";

export type AudienceFrameCheckStatus = "fail" | "pass";

export interface AudienceFrameCheckResult {
  id: string;
  frameId: string;
  label: string;
  reason: string;
  status: AudienceFrameCheckStatus;
  affectedLineIds: string[];
}

const predictivePhrases = [
  /\bwill\s+(?:reach|rise|spread|become|trigger)\b/i,
  /\b(?:is|are)\s+certain\s+to\b/i,
  /\bguaranteed\s+to\b/i,
  /\binevitable\b/i
];

export function getBriefLines(edition: BriefEdition): BriefLine[] {
  return edition.sections.flatMap((section) => section.lines);
}

export function resolveAudienceFrameSourceLines(
  frame: AudienceFrame,
  approvedEdition: BriefEdition
): BriefLine[] {
  const lineById = new Map(getBriefLines(approvedEdition).map((line) => [line.id, line]));

  return frame.factSourceLineIds.flatMap((lineId) => {
    const line = lineById.get(lineId);
    return line ? [line] : [];
  });
}

export function validateAudienceFrameFacts(
  frame: AudienceFrame,
  approvedEdition: BriefEdition
): AudienceFrameCheckResult[] {
  const approvedLines = getBriefLines(approvedEdition);
  const approvedLineIds = new Set(approvedLines.map((line) => line.id));
  const unknownLineIds = frame.factSourceLineIds.filter(
    (lineId) => !approvedLineIds.has(lineId)
  );
  const frameText = [frame.bottomLine, ...frame.talkingPoints, frame.ask].join(" ");
  const approvedText = approvedLines.map((line) => line.text).join(" ");
  const unsupportedNumbers = extractNumbers(frameText).filter(
    (number) => !extractNumbers(approvedText).includes(number)
  );
  const predictiveMatches = predictivePhrases
    .filter((pattern) => pattern.test(frameText))
    .map((pattern) => pattern.source);

  return [
    {
      affectedLineIds: [],
      frameId: frame.id,
      id: `${frame.id}-approved-edition`,
      label: "Approved edition only",
      reason:
        approvedEdition.status === "approved" && frame.editionId === approvedEdition.id
          ? `Frame is grounded in approved edition #${approvedEdition.editionNumber}.`
          : "Frame must cite the approved edition before audience reframing is shown.",
      status:
        approvedEdition.status === "approved" && frame.editionId === approvedEdition.id
          ? "pass"
          : "fail"
    },
    {
      affectedLineIds: unknownLineIds,
      frameId: frame.id,
      id: `${frame.id}-source-lines`,
      label: "Known fact-source line IDs",
      reason:
        unknownLineIds.length === 0 && frame.factSourceLineIds.length > 0
          ? `${frame.factSourceLineIds.length} approved brief line(s) are linked.`
          : `Unknown or missing source lines: ${unknownLineIds.join(", ") || "none linked"}.`,
      status:
        unknownLineIds.length === 0 && frame.factSourceLineIds.length > 0
          ? "pass"
          : "fail"
    },
    {
      affectedLineIds: frame.factSourceLineIds,
      frameId: frame.id,
      id: `${frame.id}-talking-points`,
      label: "Three talking points",
      reason:
        frame.talkingPoints.length === 3
          ? "Frame contains exactly three talking points."
          : `Frame contains ${frame.talkingPoints.length} talking point(s).`,
      status: frame.talkingPoints.length === 3 ? "pass" : "fail"
    },
    {
      affectedLineIds: frame.factSourceLineIds,
      frameId: frame.id,
      id: `${frame.id}-new-figures`,
      label: "No unsupported figures",
      reason:
        unsupportedNumbers.length === 0
          ? "All quantitative claims also appear in the approved brief."
          : `Unsupported figure(s) introduced: ${unsupportedNumbers.join(", ")}.`,
      status: unsupportedNumbers.length === 0 ? "pass" : "fail"
    },
    {
      affectedLineIds: frame.factSourceLineIds,
      frameId: frame.id,
      id: `${frame.id}-predictive-drift`,
      label: "No predictive drift",
      reason:
        predictiveMatches.length === 0
          ? "No banned deterministic forecast phrasing was found."
          : "Frame uses predictive phrasing that should be removed or caveated.",
      status: predictiveMatches.length === 0 ? "pass" : "fail"
    }
  ];
}

function extractNumbers(value: string) {
  return Array.from(new Set(value.match(/\b\d+(?:[.,]\d+)?\b/g) ?? []));
}
