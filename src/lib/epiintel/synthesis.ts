import { runCriticChecks } from "./critic";
import type {
  BriefEdition,
  Claim,
  FixtureBundle
} from "./types";

export type SynthesisStageName =
  | "ingest"
  | "extract"
  | "assess"
  | "differ"
  | "draft"
  | "critic"
  | "review";

export type SynthesisStageStatus = "pending" | "running" | "completed";
export type SynthesisRunStatus = "idle" | "running" | "completed";

export interface SynthesisStageMetric {
  label: string;
  value: string;
}

export interface SynthesisStage {
  name: SynthesisStageName;
  label: string;
  summary: string;
  detail: string;
  metrics: SynthesisStageMetric[];
  status: SynthesisStageStatus;
}

export interface SynthesisRunSnapshot {
  runId: string;
  status: SynthesisRunStatus;
  currentStageName: SynthesisStageName | null;
  currentStageLabel: string;
  startedAt: string | null;
  completedAt: string | null;
  completedStageCount: number;
  totalStageCount: number;
  visibleSignals: number;
  visibleClaims: number;
  visibleSections: number;
  visibleLines: number;
  visibleCriticChecks: number;
  visibleCriticFailures: number;
  visibleReviewEvents: number;
  stages: SynthesisStage[];
}

interface RunSynthesisOptions {
  bundle: FixtureBundle;
  onUpdate?: (snapshot: SynthesisRunSnapshot) => void;
  stageDelayMs?: number;
  targetEditionId?: string;
}

interface StageBlueprint
  extends Omit<SynthesisStage, "status"> {
  reveal: Partial<
    Pick<
      SynthesisRunSnapshot,
      | "visibleClaims"
      | "visibleCriticChecks"
      | "visibleCriticFailures"
      | "visibleLines"
      | "visibleReviewEvents"
      | "visibleSections"
      | "visibleSignals"
    >
  >;
}

type RevealedCounts = Partial<
  Pick<
    SynthesisRunSnapshot,
    | "visibleClaims"
    | "visibleCriticChecks"
    | "visibleCriticFailures"
    | "visibleLines"
    | "visibleReviewEvents"
    | "visibleSections"
    | "visibleSignals"
  >
>;

const defaultStageDelayMs = 360;

export function createInitialSynthesisRun(
  bundle: FixtureBundle,
  targetEditionId?: string
): SynthesisRunSnapshot {
  const stageBlueprints = buildStageBlueprints(bundle, targetEditionId);

  return buildSnapshot({
    completedStageCount: 0,
    completedAt: null,
    currentStageName: null,
    runId: "seeded-idle",
    stageBlueprints,
    startedAt: null,
    status: "idle"
  });
}

export async function runSynthesis({
  bundle,
  onUpdate,
  stageDelayMs = defaultStageDelayMs,
  targetEditionId
}: RunSynthesisOptions): Promise<SynthesisRunSnapshot> {
  const startedAt = new Date().toISOString();
  const runId = `synthesis-${startedAt}`;
  const stageBlueprints = buildStageBlueprints(bundle, targetEditionId);

  let snapshot = buildSnapshot({
    completedStageCount: 0,
    completedAt: null,
    currentStageName: stageBlueprints[0]?.name ?? null,
    runId,
    stageBlueprints,
    startedAt,
    status: "running"
  });
  onUpdate?.(snapshot);

  for (let index = 0; index < stageBlueprints.length; index += 1) {
    await delay(stageDelayMs);

    const completedStageCount = index + 1;
    const isLastStage = completedStageCount === stageBlueprints.length;

    snapshot = buildSnapshot({
      completedStageCount,
      completedAt: isLastStage ? new Date().toISOString() : null,
      currentStageName: isLastStage
        ? null
        : stageBlueprints[completedStageCount]?.name ?? null,
      runId,
      stageBlueprints,
      startedAt,
      status: isLastStage ? "completed" : "running"
    });
    onUpdate?.(snapshot);
  }

  return snapshot;
}

function buildStageBlueprints(
  bundle: FixtureBundle,
  targetEditionId?: string
): StageBlueprint[] {
  const targetEdition =
    bundle.briefEditions.find((edition) => edition.id === targetEditionId) ??
    bundle.briefEditions.find((edition) => edition.status === "draft") ??
    bundle.briefEditions[0];
  const approvedEdition =
    bundle.briefEditions.find((edition) => edition.status === "approved") ??
    bundle.briefEditions[0];

  if (!targetEdition || !approvedEdition) {
    return [];
  }

  const criticResults = runCriticChecks({
    audienceFrames: bundle.audienceFrames,
    claims: bundle.claims,
    editions: bundle.briefEditions,
    targetEditionId: targetEdition.id
  });
  const confidenceDistribution = getConfidenceDistribution(bundle.claims);
  const totalDraftLines = getEditionLineCount(targetEdition);
  const totalApprovedLines = getEditionLineCount(approvedEdition);
  const targetReviewEvents = bundle.reviewEvents.filter(
    (event) => event.editionId === targetEdition.id
  );
  const criticFailCount = criticResults.filter(
    (result) => result.status === "fail"
  ).length;

  return [
    {
      detail: "Seeded fixture bundle loaded from local JSON with no external requests.",
      label: "Ingest",
      metrics: [
        { label: "Signals", value: String(bundle.signals.length) },
        {
          label: "Source tiers",
          value: String(new Set(bundle.signals.map((signal) => signal.sourceTier)).size)
        }
      ],
      name: "ingest",
      reveal: {
        visibleSignals: bundle.signals.length
      },
      summary: `Loaded ${bundle.signals.length} outbreak signals into the local inbox.`
    },
    {
      detail: "Claims are replayed from source-linked fixture data, preserving source sentences and timestamps.",
      label: "Extract",
      metrics: [
        { label: "Claims", value: String(bundle.claims.length) },
        {
          label: "Linked signals",
          value: String(new Set(bundle.claims.map((claim) => claim.signalId)).size)
        }
      ],
      name: "extract",
      reveal: {
        visibleClaims: bundle.claims.length
      },
      summary: `Revealed ${bundle.claims.length} extracted claims with provenance.`
    },
    {
      detail: "Confidence labels and corroboration links are replayed deterministically from the seeded claim set.",
      label: "Assess",
      metrics: [
        { label: "High", value: String(confidenceDistribution.high) },
        { label: "Medium", value: String(confidenceDistribution.medium) },
        { label: "Low", value: String(confidenceDistribution.low) }
      ],
      name: "assess",
      reveal: {},
      summary: "Applied confidence assessment and corroboration coverage."
    },
    {
      detail: `Edition #${approvedEdition.editionNumber} remains the approved baseline while the replay surfaces net-new draft content.`,
      label: "Differ",
      metrics: [
        { label: "Approved lines", value: String(totalApprovedLines) },
        { label: "Draft lines", value: String(totalDraftLines) },
        {
          label: "Net new",
          value: String(Math.max(totalDraftLines - totalApprovedLines, 0))
        }
      ],
      name: "differ",
      reveal: {},
      summary: `Compared edition #${approvedEdition.editionNumber} against draft #${targetEdition.editionNumber}.`
    },
    {
      detail: "The five-section briefing draft is reconstructed exactly from the seeded edition fixture.",
      label: "Draft",
      metrics: [
        { label: "Sections", value: String(targetEdition.sections.length) },
        { label: "Lines", value: String(totalDraftLines) }
      ],
      name: "draft",
      reveal: {
        visibleLines: totalDraftLines,
        visibleSections: targetEdition.sections.length
      },
      summary: `Drafted edition #${targetEdition.editionNumber} across ${targetEdition.sections.length} briefing sections.`
    },
    {
      detail: "Deterministic guardrails run locally against the replayed draft and audience frames.",
      label: "Critic",
      metrics: [
        { label: "Checks", value: String(criticResults.length) },
        { label: "Failures", value: String(criticFailCount) }
      ],
      name: "critic",
      reveal: {
        visibleCriticChecks: criticResults.length,
        visibleCriticFailures: criticFailCount
      },
      summary: `Critic checks flagged ${criticFailCount} issue${criticFailCount === 1 ? "" : "s"} for review.`
    },
    {
      detail: "Review history is replayed from the local audit fixture so the demo ends with a ready-for-review draft.",
      label: "Review",
      metrics: [
        { label: "Review events", value: String(targetReviewEvents.length) },
        { label: "Status", value: targetEdition.status }
      ],
      name: "review",
      reveal: {
        visibleReviewEvents: targetReviewEvents.length
      },
      summary: `Left draft #${targetEdition.editionNumber} ready for analyst review.`
    }
  ];
}

function buildSnapshot({
  completedStageCount,
  completedAt,
  currentStageName,
  runId,
  stageBlueprints,
  startedAt,
  status
}: {
  completedStageCount: number;
  completedAt: string | null;
  currentStageName: SynthesisStageName | null;
  runId: string;
  stageBlueprints: StageBlueprint[];
  startedAt: string | null;
  status: SynthesisRunStatus;
}): SynthesisRunSnapshot {
  const completedBlueprints = stageBlueprints.slice(0, completedStageCount);
  const revealed = completedBlueprints.reduce<RevealedCounts>(
    (accumulator, stage) => ({
      ...accumulator,
      ...stage.reveal
    }),
    {}
  );

  return {
    completedAt,
    completedStageCount,
    currentStageLabel: getCurrentStageLabel(status, stageBlueprints, currentStageName),
    currentStageName,
    runId,
    stages: stageBlueprints.map((stage, index) => ({
      detail: stage.detail,
      label: stage.label,
      metrics: stage.metrics,
      name: stage.name,
      status:
        index < completedStageCount
          ? "completed"
          : stage.name === currentStageName
            ? "running"
            : "pending",
      summary: stage.summary
    })),
    startedAt,
    status,
    totalStageCount: stageBlueprints.length,
    visibleClaims: revealed.visibleClaims ?? 0,
    visibleCriticChecks: revealed.visibleCriticChecks ?? 0,
    visibleCriticFailures: revealed.visibleCriticFailures ?? 0,
    visibleLines: revealed.visibleLines ?? 0,
    visibleReviewEvents: revealed.visibleReviewEvents ?? 0,
    visibleSections: revealed.visibleSections ?? 0,
    visibleSignals: revealed.visibleSignals ?? 0
  };
}

function getCurrentStageLabel(
  status: SynthesisRunStatus,
  stageBlueprints: StageBlueprint[],
  currentStageName: SynthesisStageName | null
) {
  if (status === "idle") {
    return "Replay seeded synthesis to step through ingest, extract, assess, differ, draft, critic, and review.";
  }

  if (status === "completed") {
    return "Replay completed locally. The draft, critic checks, and review trail are ready without network access.";
  }

  const currentStage = stageBlueprints.find((stage) => stage.name === currentStageName);

  return currentStage
    ? `Running ${currentStage.label.toLowerCase()} stage against seeded outbreak data.`
    : "Preparing deterministic synthesis replay.";
}

function getEditionLineCount(edition: BriefEdition) {
  return edition.sections.reduce(
    (lineCount, section) => lineCount + section.lines.length,
    0
  );
}

function getConfidenceDistribution(claims: Claim[]) {
  return claims.reduce(
    (accumulator, claim) => {
      accumulator[claim.confidence] += 1;
      return accumulator;
    },
    {
      high: 0,
      low: 0,
      medium: 0
    }
  );
}

function delay(timeoutMs: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, timeoutMs);
  });
}
