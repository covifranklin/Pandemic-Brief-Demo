import { getBriefLines, resolveAudienceFrameSourceLines } from "./audience-frames";
import { loadDemoFixtures } from "./fixtures/demo-fixtures";
import type {
  AudienceFrame,
  BriefEdition,
  BriefLine,
  Claim,
  Outbreak,
  Signal
} from "./types";

export interface PreviewFootnoteEntry {
  claim: Claim;
  lineIds: string[];
  number: number;
  signal: Signal | null;
}

export interface PreviewLineItem {
  footnotes: PreviewFootnoteEntry[];
  line: BriefLine;
}

export interface ExportPreviewData {
  approvedEdition: BriefEdition | null;
  audienceFrame: AudienceFrame | null;
  briefAppendixEntries: PreviewFootnoteEntry[];
  briefLineItems: PreviewLineItem[];
  frameAppendixEntries: PreviewFootnoteEntry[];
  frameLineItems: PreviewLineItem[];
  outbreak: Outbreak | null;
}

export function buildPreviewHref(
  kind: "email" | "print",
  editionId: string,
  frameId?: string | null
) {
  const params = new URLSearchParams({ editionId });

  if (frameId) {
    params.set("frameId", frameId);
  }

  return `/brief/${kind}?${params.toString()}`;
}

export function loadExportPreviewData(options?: {
  editionId?: string | null;
  frameId?: string | null;
}): ExportPreviewData {
  const bundle = loadDemoFixtures();
  const approvedEditions = bundle.briefEditions.filter(
    (edition) => edition.status === "approved"
  );
  const approvedEdition =
    approvedEditions.find((edition) => edition.id === options?.editionId) ??
    approvedEditions[0] ??
    bundle.briefEditions[0] ??
    null;

  if (!approvedEdition) {
    return {
      approvedEdition: null,
      audienceFrame: null,
      briefAppendixEntries: [],
      briefLineItems: [],
      frameAppendixEntries: [],
      frameLineItems: [],
      outbreak: bundle.outbreaks[0] ?? null
    };
  }

  const outbreak =
    bundle.outbreaks.find((item) => item.id === approvedEdition.outbreakId) ??
    bundle.outbreaks[0] ??
    null;
  const editionFrames = bundle.audienceFrames.filter(
    (frame) => frame.editionId === approvedEdition.id
  );
  const audienceFrame =
    editionFrames.find((frame) => frame.id === options?.frameId) ??
    editionFrames[0] ??
    null;
  const briefLines = getBriefLines(approvedEdition);
  const frameLines = audienceFrame
    ? resolveAudienceFrameSourceLines(audienceFrame, approvedEdition)
    : [];
  const claimById = new Map(bundle.claims.map((claim) => [claim.id, claim]));
  const signalById = new Map(bundle.signals.map((signal) => [signal.id, signal]));
  const briefPreview = buildLineItems(briefLines, claimById, signalById);
  const framePreview = buildLineItems(frameLines, claimById, signalById);

  return {
    approvedEdition,
    audienceFrame,
    briefAppendixEntries: briefPreview.appendixEntries,
    briefLineItems: briefPreview.lineItems,
    frameAppendixEntries: framePreview.appendixEntries,
    frameLineItems: framePreview.lineItems,
    outbreak
  };
}

function buildLineItems(
  lines: BriefLine[],
  claimById: Map<string, Claim>,
  signalById: Map<string, Signal>
) {
  const footnoteByClaimId = new Map<string, PreviewFootnoteEntry>();
  let nextFootnoteNumber = 1;

  const lineItems = lines.map((line) => {
    const footnotes = line.evidenceClaimIds.flatMap((claimId) => {
      const claim = claimById.get(claimId);

      if (!claim) {
        return [];
      }

      const existingEntry = footnoteByClaimId.get(claimId);

      if (existingEntry) {
        if (!existingEntry.lineIds.includes(line.id)) {
          existingEntry.lineIds.push(line.id);
        }

        return [existingEntry];
      }

      const entry: PreviewFootnoteEntry = {
        claim,
        lineIds: [line.id],
        number: nextFootnoteNumber,
        signal: signalById.get(claim.signalId) ?? null
      };

      footnoteByClaimId.set(claimId, entry);
      nextFootnoteNumber += 1;

      return [entry];
    });

    return {
      footnotes,
      line
    };
  });

  return {
    appendixEntries: Array.from(footnoteByClaimId.values()).sort(
      (left, right) => left.number - right.number
    ),
    lineItems
  };
}
