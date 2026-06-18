import type { AIRequest, PromptTemplate } from "./types";

export function buildPrompt(request: AIRequest): PromptTemplate {
  switch (request.workflow) {
    case "extract":
      return {
        responseFormat:
          'Return JSON with a top-level "claims" array. Each claim should include type, value, unit, asOfDate, sourceSentence, confidence, and corroboratingClaimIds.',
        system:
          "You are an outbreak intelligence extraction assistant. Extract only source-grounded claims, preserve timestamps, and keep uncertainty explicit.",
        temperature: 0,
        user: [
          "Extract the operationally relevant claims from this signal.",
          "Requirements:",
          "- Keep each claim traceable to a single source sentence.",
          "- Do not infer figures that are not written.",
          "- Mark unreviewed or weak signals as low confidence.",
          "",
          `Outbreak summary:\n${request.outbreak.summary}`,
          "",
          `Signal metadata:\n${toJsonBlock({
            geography: request.signal.geography,
            publishedAt: request.signal.publishedAt,
            retrievedAt: request.signal.retrievedAt,
            sourceName: request.signal.sourceName,
            sourceTier: request.signal.sourceTier,
            tags: request.signal.tags,
            title: request.signal.title,
            url: request.signal.url
          })}`,
          "",
          `Signal text:\n${request.signal.rawContent}`
        ].join("\n"),
        workflow: "extract"
      };
    case "draft":
      return {
        responseFormat:
          'Return JSON with sections named "know", "unknown", "changed", "decide", and "ai". Each section should contain lines with text, confidence, evidenceClaimIds, and optional uncertaintyNote.',
        system:
          "You are drafting a weekly outbreak briefing for a senior public health advisor. Keep it concise, evidence-linked, and explicit about uncertainty.",
        temperature: 0.1,
        user: [
          "Draft a five-section outbreak briefing from the claims below.",
          "Requirements:",
          "- Write only what the cited claims support.",
          "- Separate certainty from open questions.",
          "- Keep every line linked to evidenceClaimIds.",
          "- Do not introduce predictive wording such as will reach or is expected to reach.",
          "",
          `Outbreak summary:\n${request.outbreak.summary}`,
          "",
          request.previousApprovedEdition
            ? `Previous approved edition:\n${toJsonBlock({
                approvedAt: request.previousApprovedEdition.approvedAt,
                editionNumber: request.previousApprovedEdition.editionNumber,
                sections: request.previousApprovedEdition.sections
              })}`
            : "Previous approved edition: none supplied.",
          "",
          `Claims:\n${toJsonBlock(request.claims)}`
        ].join("\n"),
        workflow: "draft"
      };
    case "critic":
      return {
        responseFormat:
          'Return JSON with a "findings" array. Each finding should include severity, rule, summary, affectedLineId, evidenceClaimIds, and recommendation.',
        system:
          "You are a synthesis critic for outbreak briefings. Find overclaiming, unsupported numbers, predictive phrasing, and evidence gaps.",
        temperature: 0,
        user: [
          "Review this draft outbreak briefing and surface only concrete, evidence-grounded findings.",
          "Requirements:",
          "- Flag unsupported figures or quoted text.",
          "- Flag lines without evidence or insufficient-signal caveats.",
          "- Flag banned predictive phrasing unless clearly quoted source uncertainty.",
          "",
          `Outbreak summary:\n${request.outbreak.summary}`,
          "",
          `Draft edition:\n${toJsonBlock({
            createdAt: request.draftEdition.createdAt,
            editionNumber: request.draftEdition.editionNumber,
            sections: request.draftEdition.sections,
            status: request.draftEdition.status
          })}`,
          "",
          `Available claims:\n${toJsonBlock(request.claims)}`
        ].join("\n"),
        workflow: "critic"
      };
    case "frame":
      return {
        responseFormat:
          'Return JSON with bottomLine, talkingPoints, ask, and factSourceLineIds. Reframe emphasis only; do not alter facts.',
        system:
          "You are reframing an approved outbreak briefing for a named audience. Preserve facts, change emphasis, and cite approved source line IDs.",
        temperature: 0.2,
        user: [
          `Create an audience frame for ${request.audience}.`,
          "Requirements:",
          "- Preserve the approved facts exactly.",
          "- Change emphasis, not substance.",
          "- Reference only approved line IDs in factSourceLineIds.",
          "",
          `Outbreak summary:\n${request.outbreak.summary}`,
          "",
          `Approved edition:\n${toJsonBlock({
            approvedAt: request.approvedEdition.approvedAt,
            editionNumber: request.approvedEdition.editionNumber,
            sections: request.approvedEdition.sections
          })}`,
          "",
          request.existingFrames?.length
            ? `Existing audience frames:\n${toJsonBlock(request.existingFrames)}`
            : "Existing audience frames: none supplied."
        ].join("\n"),
        workflow: "frame"
      };
    default:
      return exhaustiveGuard(request);
  }
}

function toJsonBlock(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function exhaustiveGuard(value: never): never {
  throw new Error(`Unhandled AI workflow request: ${JSON.stringify(value)}`);
}
