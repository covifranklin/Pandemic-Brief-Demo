"use client";

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  AlertTriangle,
  Archive,
  BookOpenText,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileSearch,
  ExternalLink,
  FileDown,
  Mail,
  MapPinned,
  PanelRightOpen,
  PenLine,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  TimerReset
} from "lucide-react";
import type {
  AudienceFrame,
  AudienceFrameCheckResult,
  BriefLine,
  Claim,
  GuardrailCheckResult,
  Signal,
  SynthesisRunSnapshot,
  ReviewEvent,
  SourceTier
} from "@/lib/epiintel";
import {
  buildPreviewHref,
  clearPersistedReviewState,
  createInitialSynthesisRun,
  getBriefLines,
  loadDemoFixtures,
  loadPersistedReviewState,
  resolveAudienceFrameSourceLines,
  runCriticChecks,
  runSynthesis,
  savePersistedReviewState,
  validateAudienceFrameFacts
} from "@/lib/epiintel";

const sourceTierLabels = {
  official: "Official",
  regional: "Regional",
  field: "Field",
  media: "Media",
  science: "Science",
  unreviewed: "Unreviewed"
} satisfies Record<SourceTier, string>;

const confidenceLabels = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence"
};

type SignalStatus = "all" | "extracted" | "needs-review" | "unreviewed";

const statusLabels: Record<SignalStatus, string> = {
  all: "All statuses",
  extracted: "Extracted",
  "needs-review": "Needs review",
  unreviewed: "Unreviewed"
};

export default function Home() {
  const fixtures = useMemo(() => loadDemoFixtures(), []);
  const outbreak = fixtures.outbreaks[0];
  const seededCurrentEdition =
    fixtures.briefEditions.find((edition) => edition.status === "draft") ??
    fixtures.briefEditions[0];
  const previousEdition =
    fixtures.briefEditions.find((edition) => edition.status === "approved") ??
    fixtures.briefEditions[0];
  const seededReviewEvents = useMemo(
    () =>
      fixtures.reviewEvents.filter(
        (event) => event.editionId === seededCurrentEdition.id
      ),
    [fixtures.reviewEvents, seededCurrentEdition.id]
  );
  const [currentEdition, setCurrentEdition] = useState(seededCurrentEdition);
  const [reviewEvents, setReviewEvents] = useState(seededReviewEvents);
  const [flaggedLineIds, setFlaggedLineIds] = useState<string[]>([]);
  const [synthesisRun, setSynthesisRun] = useState(() =>
    createInitialSynthesisRun(fixtures, seededCurrentEdition.id)
  );
  const [isRunningSynthesis, setIsRunningSynthesis] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const isMountedRef = useRef(true);
  const currentEditionLines = useMemo(
    () => currentEdition.sections.flatMap((section) => section.lines),
    [currentEdition]
  );
  const approvedEditionLines = useMemo(
    () => getBriefLines(previousEdition),
    [previousEdition]
  );
  const inspectableLines = useMemo(
    () => [...currentEditionLines, ...approvedEditionLines],
    [approvedEditionLines, currentEditionLines]
  );
  const audienceFrames = useMemo(
    () =>
      fixtures.audienceFrames.filter(
        (frame) => frame.editionId === previousEdition.id
      ),
    [fixtures.audienceFrames, previousEdition.id]
  );
  const [selectedAudienceFrameId, setSelectedAudienceFrameId] = useState<
    string | null
  >(audienceFrames[0]?.id ?? null);
  const [selectedBriefLineId, setSelectedBriefLineId] = useState<string | null>(
    currentEditionLines.find((line) => line.id === "curr-changed-ops")?.id ??
      currentEditionLines[0]?.id ??
      null
  );
  const selectedLine =
    inspectableLines.find((line) => line.id === selectedBriefLineId) ??
    currentEditionLines[0] ??
    approvedEditionLines[0] ??
    null;
  const selectedLineIsCurrentDraft = Boolean(
    selectedLine && currentEditionLines.some((line) => line.id === selectedLine.id)
  );
  const selectedAudienceFrame =
    audienceFrames.find((frame) => frame.id === selectedAudienceFrameId) ??
    audienceFrames[0] ??
    null;
  const selectedAudienceFrameChecks = useMemo(
    () =>
      selectedAudienceFrame
        ? validateAudienceFrameFacts(selectedAudienceFrame, previousEdition)
        : [],
    [previousEdition, selectedAudienceFrame]
  );
  const selectedAudienceFrameSourceLines = useMemo(
    () =>
      selectedAudienceFrame
        ? resolveAudienceFrameSourceLines(selectedAudienceFrame, previousEdition)
        : [],
    [previousEdition, selectedAudienceFrame]
  );
  const claimById = useMemo(
    () => new Map(fixtures.claims.map((claim) => [claim.id, claim])),
    [fixtures.claims]
  );
  const signalById = useMemo(
    () => new Map(fixtures.signals.map((signal) => [signal.id, signal])),
    [fixtures.signals]
  );
  const selectedClaims = (selectedLine?.evidenceClaimIds ?? []).flatMap((claimId) => {
    const claim = claimById.get(claimId);
    return claim ? [claim] : [];
  });
  const criticResults = useMemo(
    () =>
      runCriticChecks({
        audienceFrames: fixtures.audienceFrames,
        claims: fixtures.claims,
        editions: fixtures.briefEditions,
        targetEditionId: currentEdition.id
      }),
    [currentEdition.id, fixtures]
  );
  const failedCriticCount = criticResults.filter(
    (result) => result.status === "fail"
  ).length;
  const flaggedLineSet = useMemo(() => new Set(flaggedLineIds), [flaggedLineIds]);
  const synthesisButtonLabel = isRunningSynthesis
    ? `Replaying ${synthesisRun.completedStageCount}/${synthesisRun.totalStageCount}`
    : synthesisRun.status === "completed"
      ? "Replay synthesis"
      : "Run synthesis";
  const printPreviewHref = buildPreviewHref(
    "print",
    selectedAudienceFrame?.editionId ?? previousEdition.id,
    selectedAudienceFrame?.id
  );
  const emailPreviewHref = buildPreviewHref(
    "email",
    selectedAudienceFrame?.editionId ?? previousEdition.id,
    selectedAudienceFrame?.id
  );

  useEffect(() => {
    const persistedState = loadPersistedReviewState();

    if (persistedState) {
      startTransition(() => {
        setCurrentEdition(persistedState.currentEdition);
        setFlaggedLineIds(persistedState.flaggedLineIds);
        setReviewEvents(persistedState.reviewEvents);
        setSynthesisRun(
          createInitialSynthesisRun(fixtures, persistedState.currentEdition.id)
        );
      });
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [fixtures]);

  useEffect(() => {
    savePersistedReviewState({
      currentEdition,
      flaggedLineIds,
      reviewEvents
    });
  }, [currentEdition, flaggedLineIds, reviewEvents]);

  async function handleRunSynthesis() {
    if (isRunningSynthesis) {
      return;
    }

    setIsRunningSynthesis(true);

    try {
      await runSynthesis({
        bundle: fixtures,
        onUpdate(snapshot) {
          if (!isMountedRef.current) {
            return;
          }

          startTransition(() => {
            setSynthesisRun(snapshot);
          });
        },
        targetEditionId: currentEdition.id
      });
    } finally {
      if (isMountedRef.current) {
        setIsRunningSynthesis(false);
      }
    }
  }

  function appendReviewEvent(event: ReviewEvent) {
    setReviewEvents((currentEvents) => [event, ...currentEvents]);
  }

  function createReviewEvent(
    action: ReviewEvent["action"],
    actor: string,
    before?: string | null,
    after?: string | null
  ): ReviewEvent {
    return {
      action,
      actor,
      after: after ?? null,
      before: before ?? null,
      createdAt: new Date().toISOString(),
      editionId: currentEdition.id,
      id: `${action}-${Date.now()}`,
    };
  }

  function handleApproveEdition() {
    if (currentEdition.status === "approved") {
      return;
    }

    const approvedAt = new Date().toISOString();

    setCurrentEdition((edition) => ({
      ...edition,
      approvedAt,
      status: "approved"
    }));
    appendReviewEvent(
      createReviewEvent(
        "approve",
        "Duty reviewer",
        currentEdition.status,
        `Edition #${currentEdition.editionNumber} approved for briefing circulation.`
      )
    );
  }

  function handleRequestRevision() {
    const revisionReason = selectedLine
      ? `Revision requested against ${formatLineReference(selectedLine)}.`
      : "Revision requested on the overall draft.";

    setCurrentEdition((edition) => ({
      ...edition,
      approvedAt: null,
      status: "in-review"
    }));
    appendReviewEvent(
      createReviewEvent(
        "request-revision",
        "Duty reviewer",
        currentEdition.status,
        revisionReason
      )
    );
  }

  function handleMarkNeedsEvidence() {
    if (
      !selectedLine ||
      !selectedLineIsCurrentDraft ||
      flaggedLineSet.has(selectedLine.id)
    ) {
      return;
    }

    setCurrentEdition((edition) => ({
      ...edition,
      approvedAt: null,
      status: edition.status === "approved" ? "in-review" : edition.status
    }));
    setFlaggedLineIds((lineIds) => [...lineIds, selectedLine.id]);
    appendReviewEvent(
      createReviewEvent(
        "mark-needs-evidence",
        "Duty reviewer",
        selectedLine.text,
        `${formatLineReference(selectedLine)} flagged for evidence follow-up.`
      )
    );
  }

  function handleAddReviewerNote() {
    const note = reviewNote.trim();

    if (note.length === 0) {
      return;
    }

    appendReviewEvent(
      createReviewEvent("add-note", "Senior analyst", null, note)
    );
    setReviewNote("");
  }

  function handleResetDemoState() {
    clearPersistedReviewState();
    setCurrentEdition(seededCurrentEdition);
    setReviewEvents(seededReviewEvents);
    setFlaggedLineIds([]);
    setReviewNote("");
    setSelectedBriefLineId(
      seededCurrentEdition.sections.flatMap((section) => section.lines)[0]?.id ?? null
    );
    setSynthesisRun(createInitialSynthesisRun(fixtures, seededCurrentEdition.id));
  }

  return (
    <main className="min-h-screen bg-[#eef1ed] text-slate-950">
      <div className="mx-auto flex min-h-screen max-w-[1760px] flex-col">
        <header className="border-b border-slate-300 bg-[#f8faf7] px-4 py-3 sm:px-5 lg:px-6">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold uppercase tracking-[0.16em] text-slate-500">
                  EpiIntel
                </span>
                <span className="h-3 w-px bg-slate-300" aria-hidden="true" />
                <span className="font-medium text-slate-700">
                  {outbreak.disease} / {outbreak.strain}
                </span>
                <StatusPill
                  label={formatEditionStatus(currentEdition.status)}
                  tone={getEditionStatusTone(currentEdition.status)}
                />
                <StatusPill label="Evidence linked" tone="ok" />
              </div>
              <div className="mt-2 flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h1 className="text-balance text-2xl font-semibold leading-tight text-slate-950 sm:text-3xl">
                    Bundibugyo Outbreak Briefing Workspace
                  </h1>
                  <p className="mt-1 max-w-4xl text-sm leading-6 text-slate-600">
                    Active response cockpit for public signals, extracted claims,
                    evidence-backed brief review, critic checks, and audience
                    framing.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:min-w-[520px]">
              <Metric label="Signals" value={fixtures.signals.length} detail="seeded" />
              <Metric label="Claims" value={fixtures.claims.length} detail="traced" />
              <Metric
                label="Edition"
                value={`#${currentEdition.editionNumber}`}
                detail={currentEdition.status}
              />
              <Metric
                label="Critic"
                value={failedCriticCount}
                detail="fails"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              <RunSynthesisButton
                label={synthesisButtonLabel}
                onClick={handleRunSynthesis}
                running={isRunningSynthesis}
              />
              <IconButton label="Refresh signals" icon={RefreshCw} />
              <ReviewActionButton
                icon={ClipboardCheck}
                label={currentEdition.status === "approved" ? "Approved" : "Approve edition"}
                onClick={handleApproveEdition}
                tone="ok"
                disabled={currentEdition.status === "approved"}
              />
              <ResetDemoButton onClick={handleResetDemoState} />
              <IconButton
                href={printPreviewHref}
                icon={FileDown}
                label="Export PDF"
                target="_blank"
              />
              <IconButton
                href={emailPreviewHref}
                icon={Mail}
                label="Email preview"
                target="_blank"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <StatusPill
                label={
                  synthesisRun.status === "running"
                    ? "Replay running"
                    : synthesisRun.status === "completed"
                      ? "Replay complete"
                      : "Local replay ready"
                }
                tone={
                  synthesisRun.status === "running"
                    ? "warning"
                    : synthesisRun.status === "completed"
                      ? "ok"
                      : "neutral"
                }
              />
              <span>Previous approved edition #{previousEdition.editionNumber}</span>
              <span className="hidden h-3 w-px bg-slate-300 sm:block" />
              <span>Retrieved through 10 Jun 2026, 09:31 UTC</span>
            </div>
          </div>
        </header>

        <nav
          aria-label="Cockpit sections"
          className="sticky top-0 z-10 grid grid-cols-3 border-b border-slate-300 bg-[#f8faf7] text-xs font-semibold text-slate-700 lg:hidden"
        >
          <a
            className="border-r border-slate-200 px-3 py-3 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-700"
            href="#signals"
          >
            Signals
          </a>
          <a
            className="border-r border-slate-200 px-3 py-3 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-700"
            href="#brief"
          >
            Brief
          </a>
          <a
            className="px-3 py-3 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-700"
            href="#evidence"
          >
            Evidence
          </a>
        </nav>

        <div className="grid flex-1 gap-3 p-3 lg:grid-cols-[400px_minmax(0,1fr)_380px] xl:grid-cols-[420px_minmax(0,1fr)_390px] lg:overflow-hidden lg:p-4">
          <SignalInboxPanel signals={fixtures.signals} claims={fixtures.claims} />

          <BriefWorkspacePanel
            currentEdition={currentEdition}
            audienceFrameChecks={selectedAudienceFrameChecks}
            audienceFrameSourceLines={selectedAudienceFrameSourceLines}
            audienceFrames={audienceFrames}
            flaggedLineIds={flaggedLineIds}
            onAddReviewerNote={handleAddReviewerNote}
            onApproveEdition={handleApproveEdition}
            onRequestRevision={handleRequestRevision}
            onSelectAudienceFrame={setSelectedAudienceFrameId}
            reviewEvents={reviewEvents}
            reviewNote={reviewNote}
            setReviewNote={setReviewNote}
            previousEdition={previousEdition}
            selectedAudienceFrame={selectedAudienceFrame}
            selectedLineId={selectedLine?.id ?? null}
            synthesisRun={synthesisRun}
            onSelectLine={setSelectedBriefLineId}
          />

          <EvidenceDrawerPanel
            claimById={claimById}
            criticResults={criticResults}
            flaggedLineIds={flaggedLineIds}
            canMarkNeedsEvidence={selectedLineIsCurrentDraft}
            onMarkNeedsEvidence={handleMarkNeedsEvidence}
            selectedClaims={selectedClaims}
            selectedLine={selectedLine}
            signalById={signalById}
          />
        </div>
      </div>
    </main>
  );
}

function SignalInboxPanel({
  claims,
  signals
}: {
  claims: Claim[];
  signals: Signal[];
}) {
  const [query, setQuery] = useState("");
  const [sourceTier, setSourceTier] = useState<SourceTier | "all">("all");
  const [tag, setTag] = useState("all");
  const [geography, setGeography] = useState("all");
  const [status, setStatus] = useState<SignalStatus>("all");

  const deferredQuery = useDeferredValue(query);

  const signalClaims = useMemo(() => {
    return new Map(
      signals.map((signal) => [
        signal.id,
        claims.filter((claim) => claim.signalId === signal.id)
      ])
    );
  }, [claims, signals]);

  const tagOptions = useMemo(() => {
    return Array.from(new Set(signals.flatMap((signal) => signal.tags))).sort();
  }, [signals]);

  const geographyOptions = useMemo(() => {
    return Array.from(
      new Set(signals.map((signal) => formatGeography(signal.geography)))
    ).sort();
  }, [signals]);

  const filteredSignals = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase();

    return signals.filter((signal) => {
      const geographyLabel = formatGeography(signal.geography);
      const statusValue = getSignalStatus(signal, signalClaims.get(signal.id) ?? []);
      const matchesQuery =
        normalizedQuery.length === 0 ||
        signal.title.toLowerCase().includes(normalizedQuery) ||
        signal.sourceName.toLowerCase().includes(normalizedQuery) ||
        signal.tags.some((item) => item.toLowerCase().includes(normalizedQuery));

      const matchesTier = sourceTier === "all" || signal.sourceTier === sourceTier;
      const matchesTag = tag === "all" || signal.tags.includes(tag);
      const matchesGeography = geography === "all" || geographyLabel === geography;
      const matchesStatus = status === "all" || statusValue === status;

      return (
        matchesQuery &&
        matchesTier &&
        matchesTag &&
        matchesGeography &&
        matchesStatus
      );
    });
  }, [deferredQuery, geography, signalClaims, signals, sourceTier, status, tag]);

  const [selectedSignalId, setSelectedSignalId] = useState<string | null>(
    signals[0]?.id ?? null
  );

  const selectedSignal =
    filteredSignals.find((signal) => signal.id === selectedSignalId) ??
    signals.find((signal) => signal.id === selectedSignalId) ??
    filteredSignals[0] ??
    null;

  const selectedSignalClaims = selectedSignal
    ? signalClaims.get(selectedSignal.id) ?? []
    : [];

  const hasActiveFilters =
    deferredQuery.trim().length > 0 ||
    sourceTier !== "all" ||
    tag !== "all" ||
    geography !== "all" ||
    status !== "all";

  return (
    <Panel id="signals" title="Signal Inbox" eyebrow={`${signals.length} public signals`}>
      <div className="border-b border-slate-200 bg-white px-3 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Search signals"
            className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles, sources, or tags"
            type="search"
            value={query}
          />
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          <FilterSelect
            label="Tier"
            onChange={(value) => setSourceTier(value as SourceTier | "all")}
            options={[
              { label: "All tiers", value: "all" },
              ...Object.entries(sourceTierLabels).map(([value, label]) => ({
                label,
                value
              }))
            ]}
            value={sourceTier}
          />
          <FilterSelect
            label="Tag"
            onChange={setTag}
            options={[
              { label: "All tags", value: "all" },
              ...tagOptions.map((value) => ({ label: value, value }))
            ]}
            value={tag}
          />
          <FilterSelect
            label="Geography"
            onChange={setGeography}
            options={[
              { label: "All geographies", value: "all" },
              ...geographyOptions.map((value) => ({ label: value, value }))
            ]}
            value={geography}
          />
          <FilterSelect
            label="Status"
            onChange={(value) => setStatus(value as SignalStatus)}
            options={Object.entries(statusLabels).map(([value, label]) => ({
              label,
              value
            }))}
            value={status}
          />
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_92px] border-b border-slate-200 bg-slate-50 text-[0.7rem] font-semibold uppercase text-slate-500 sm:grid-cols-[minmax(0,1.6fr)_92px_70px]">
        <span className="px-3 py-2">Signal</span>
        <span className="px-2 py-2">Status</span>
        <span className="hidden px-3 py-2 text-right sm:block">Claims</span>
      </div>

      {signals.length === 0 ? (
        <PanelMessage
          icon={Archive}
          title="No seeded signals"
          text="This workspace has no source fixtures yet, so the inbox is preserving its frame and waiting for ingestion data."
        />
      ) : filteredSignals.length === 0 ? (
        <PanelMessage
          icon={Search}
          title="No results"
          text={
            hasActiveFilters
              ? "The current filters remove every signal. Clear one or two constraints to bring the inbox back into view."
              : "No signals matched the current query."
          }
        />
      ) : (
        <div className="divide-y divide-slate-200 lg:max-h-[calc(100vh-535px)] lg:overflow-auto">
          {filteredSignals.map((signal) => {
            const relatedClaims = signalClaims.get(signal.id) ?? [];
            const statusValue = getSignalStatus(signal, relatedClaims);
            const selected = selectedSignal?.id === signal.id;

            return (
              <button
                className={`grid w-full grid-cols-[minmax(0,1fr)_92px] items-start gap-2 px-3 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-700 sm:grid-cols-[minmax(0,1.6fr)_92px_70px] ${
                  selected
                    ? "border-l-4 border-l-emerald-700 bg-white"
                    : "border-l-4 border-l-transparent bg-[#fbfcfa] hover:bg-white"
                }`}
                key={signal.id}
                onClick={() => setSelectedSignalId(signal.id)}
                type="button"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-950">
                    {signal.title}
                  </span>
                  <span className="mt-1 block truncate text-xs text-slate-600">
                    {signal.sourceName}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {formatRecency(signal.publishedAt)} • {formatGeography(signal.geography)}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {getConfidenceCoverage(relatedClaims)}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    <TierPill tier={signal.sourceTier} />
                    {signal.tags.slice(0, 2).map((item) => (
                      <span
                        className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[0.68rem] text-slate-600"
                        key={item}
                      >
                        {item}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="pt-0.5">
                  <StatusPill
                    label={statusLabels[statusValue]}
                    tone={getStatusTone(statusValue)}
                  />
                </span>
                <span className="hidden pt-1 text-right text-sm font-semibold text-slate-900 sm:block">
                  {relatedClaims.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <section className="border-t border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-3 py-2">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Selected signal
            </p>
            <h2 className="mt-0.5 text-sm font-semibold text-slate-950">
              {selectedSignal ? selectedSignal.title : "No signal selected"}
            </h2>
          </div>
          {selectedSignal ? (
            <a
              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              href={selectedSignal.url}
              rel="noreferrer"
              target="_blank"
            >
              Source
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>

        {selectedSignal ? (
          <div className="space-y-3 p-3">
            <div className="flex flex-wrap gap-1.5">
              <TierPill tier={selectedSignal.sourceTier} />
              <StatusPill
                label={statusLabels[getSignalStatus(selectedSignal, selectedSignalClaims)]}
                tone={getStatusTone(
                  getSignalStatus(selectedSignal, selectedSignalClaims)
                )}
              />
              <StatusPill
                label={getConfidenceCoverage(selectedSignalClaims)}
                tone={getCoverageTone(selectedSignalClaims)}
              />
            </div>

            <div className="grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
              <MetaItem
                label="Recency"
                value={formatRecency(selectedSignal.publishedAt)}
              />
              <MetaItem
                icon={MapPinned}
                label="Geography"
                value={formatGeography(selectedSignal.geography)}
              />
              <MetaItem label="Published" value={formatDate(selectedSignal.publishedAt)} />
              <MetaItem label="Retrieved" value={formatDate(selectedSignal.retrievedAt)} />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                Raw content summary
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-900">
                {summarizeRawContent(selectedSignal.rawContent)}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
                <h3 className="text-sm font-semibold text-slate-950">
                  Extracted claims
                </h3>
                <StatusPill
                  label={`${selectedSignalClaims.length} linked`}
                  tone={selectedSignalClaims.length > 0 ? "ok" : "warning"}
                />
              </div>

              {selectedSignalClaims.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {selectedSignalClaims.map((claim) => (
                    <article className="px-3 py-3" key={claim.id}>
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        <ConfidencePill confidence={claim.confidence} />
                        <StatusPill label={claim.type} tone="neutral" />
                      </div>
                      <p className="text-sm leading-6 text-slate-900">
                        {claim.sourceSentence}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="px-3 py-4 text-sm text-slate-600">
                  No extracted claims yet for this signal.
                </div>
              )}
            </div>
          </div>
        ) : (
          <PanelMessage
            icon={Archive}
            title="Nothing selected"
            text="Choose a signal to inspect its raw content summary and linked claims without leaving the cockpit."
          />
        )}
      </section>
    </Panel>
  );
}

function BriefWorkspacePanel({
  audienceFrameChecks,
  audienceFrameSourceLines,
  audienceFrames,
  currentEdition,
  flaggedLineIds,
  onAddReviewerNote,
  onApproveEdition,
  onSelectAudienceFrame,
  onSelectLine,
  onRequestRevision,
  previousEdition,
  reviewEvents,
  reviewNote,
  selectedAudienceFrame,
  selectedLineId,
  setReviewNote,
  synthesisRun
}: {
  audienceFrameChecks: AudienceFrameCheckResult[];
  audienceFrameSourceLines: BriefLine[];
  audienceFrames: AudienceFrame[];
  currentEdition: {
    approvedAt?: string | null;
    createdAt: string;
    editionNumber: number;
    sections: Array<{
      kind: string;
      lines: BriefLine[];
      title: string;
    }>;
    status: string;
  };
  flaggedLineIds: string[];
  onAddReviewerNote: () => void;
  onApproveEdition: () => void;
  onSelectAudienceFrame: (frameId: string) => void;
  onSelectLine: (lineId: string) => void;
  onRequestRevision: () => void;
  previousEdition: {
    approvedAt?: string | null;
    editionNumber: number;
  };
  reviewEvents: ReviewEvent[];
  reviewNote: string;
  selectedAudienceFrame: AudienceFrame | null;
  selectedLineId: string | null;
  setReviewNote: (value: string) => void;
  synthesisRun: SynthesisRunSnapshot;
}) {
  const flaggedLineSet = useMemo(() => new Set(flaggedLineIds), [flaggedLineIds]);
  const totalLines = currentEdition.sections.reduce(
    (count, section) => count + section.lines.length,
    0
  );
  const blockingLines = currentEdition.sections
    .flatMap((section) => section.lines)
    .filter(
      (line) => line.evidenceClaimIds.length === 0 || flaggedLineSet.has(line.id)
    ).length;
  const approvedEditionDetail =
    currentEdition.status === "approved" && currentEdition.approvedAt
      ? `Edition #${currentEdition.editionNumber} approved ${formatDate(
          currentEdition.approvedAt
        )}`
      : `Edition #${previousEdition.editionNumber} approved ${
          previousEdition.approvedAt ? formatDate(previousEdition.approvedAt) : "previously"
        }`;

  return (
    <Panel
      id="brief"
      title="Brief Workspace"
      eyebrow={`Draft edition #${currentEdition.editionNumber}`}
    >
      <div className="border-b border-slate-200 bg-white px-3 py-3">
        <div className="grid gap-2 md:grid-cols-3">
          <EditionStageCard
            icon={PenLine}
            label="Draft"
            detail={`Edition #${currentEdition.editionNumber} created ${formatDate(currentEdition.createdAt)}`}
            active={currentEdition.status === "draft"}
            tone="warning"
          />
          <EditionStageCard
            icon={BookOpenText}
            label="In review"
            detail="Selected lines update the evidence drawer and expose uncertainty before approval."
            active={currentEdition.status === "in-review"}
            tone="neutral"
          />
          <EditionStageCard
            icon={CheckCircle2}
            label="Approved"
            detail={approvedEditionDetail}
            active={currentEdition.status === "approved"}
            tone="ok"
          />
        </div>

        <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            <StatusPill
              label={formatEditionStatus(currentEdition.status)}
              tone={getEditionStatusTone(currentEdition.status)}
            />
            <StatusPill label={`${totalLines} lines`} tone="neutral" />
            <StatusPill
              label={`${blockingLines} blocking issue${blockingLines === 1 ? "" : "s"}`}
              tone={blockingLines > 0 ? "danger" : "ok"}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <span>Choose a line to inspect evidence and caveats</span>
          </div>
        </div>
      </div>

      <div className="space-y-3 p-3 lg:max-h-[calc(100vh-255px)] lg:overflow-auto">
        <SynthesisRunPanel run={synthesisRun} />
        <DemoPathPanel
          onSelectEvidenceLine={() => onSelectLine("curr-changed-ops")}
          onSelectCriticLine={() => onSelectLine("curr-ai-critic-drama")}
        />
        <ReviewControlPanel
          currentEdition={currentEdition}
          onAddReviewerNote={onAddReviewerNote}
          onApproveEdition={onApproveEdition}
          onRequestRevision={onRequestRevision}
          reviewEvents={reviewEvents}
          reviewNote={reviewNote}
          setReviewNote={setReviewNote}
        />
        <AudienceFramePanel
          checks={audienceFrameChecks}
          frames={audienceFrames}
          onSelectFrame={onSelectAudienceFrame}
          onSelectLine={onSelectLine}
          selectedFrame={selectedAudienceFrame}
          selectedLineId={selectedLineId}
          sourceLines={audienceFrameSourceLines}
        />

        {currentEdition.sections.map((section) => (
          <section
            className="rounded-lg border border-slate-200 bg-white"
            key={section.kind}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-3 py-2">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
                  {section.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {section.lines.length} reviewed lines
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </div>

            <div className="divide-y divide-slate-100">
              {section.lines.map((line) => {
                const isSelected = line.id === selectedLineId;
                const isProblemLine =
                  line.id === "curr-ai-critic-drama" || flaggedLineSet.has(line.id);

                return (
                  <button
                    className={`grid w-full gap-2 px-3 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-700 sm:grid-cols-[minmax(0,1fr)_150px] ${
                      isSelected
                        ? "bg-emerald-50"
                        : isProblemLine
                          ? "bg-rose-50/70 hover:bg-rose-50"
                          : "bg-white hover:bg-slate-50"
                    }`}
                    key={line.id}
                    onClick={() => onSelectLine(line.id)}
                    type="button"
                  >
                    <span>
                      <span className="text-sm leading-6 text-slate-900">
                        {line.text}
                      </span>
                      {line.uncertaintyNote ? (
                        <span className="mt-2 block rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs leading-5 text-amber-950">
                          Uncertainty: {line.uncertaintyNote}
                        </span>
                      ) : null}
                    </span>
                    <span className="flex flex-wrap items-start justify-start gap-1 sm:justify-end">
                      <ConfidencePill confidence={line.confidence} />
                      {flaggedLineSet.has(line.id) ? (
                        <StatusPill label="Needs evidence" tone="danger" />
                      ) : null}
                      {line.id === "curr-ai-critic-drama" ? (
                        <StatusPill label="Seeded critic issue" tone="danger" />
                      ) : null}
                      <StatusPill
                        label={`${line.evidenceClaimIds.length} evidence`}
                        tone={line.evidenceClaimIds.length > 0 ? "ok" : "danger"}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </Panel>
  );
}

function SynthesisRunPanel({
  run
}: {
  run: SynthesisRunSnapshot;
}) {
  const statusTone =
    run.status === "completed"
      ? "ok"
      : run.status === "running"
        ? "warning"
        : "neutral";

  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
              Synthesis replay
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {run.currentStageLabel}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatusPill
              label={run.status === "idle" ? "idle" : run.status}
              tone={statusTone}
            />
            <StatusPill
              label={`${run.completedStageCount}/${run.totalStageCount} stages`}
              tone={statusTone}
            />
            <StatusPill label="No network" tone="neutral" />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <StatusPill
            label={`${run.visibleSignals} signals ready`}
            tone={run.visibleSignals > 0 ? "ok" : "neutral"}
          />
          <StatusPill
            label={`${run.visibleClaims} claims revealed`}
            tone={run.visibleClaims > 0 ? "ok" : "neutral"}
          />
          <StatusPill
            label={`${run.visibleLines} lines drafted`}
            tone={run.visibleLines > 0 ? "ok" : "neutral"}
          />
          <StatusPill
            label={`${run.visibleCriticChecks} critic checks`}
            tone={run.visibleCriticChecks > 0 ? "warning" : "neutral"}
          />
          <StatusPill
            label={`${run.visibleReviewEvents} review events`}
            tone={run.visibleReviewEvents > 0 ? "ok" : "neutral"}
          />
        </div>

        {run.completedAt ? (
          <p className="mt-3 text-xs text-slate-500">
            Last replay completed {formatDate(run.completedAt)}
          </p>
        ) : null}
      </div>

      <div className="divide-y divide-slate-100">
        {run.stages.map((stage) => (
          <SynthesisStageRow key={stage.name} stage={stage} />
        ))}
      </div>
    </section>
  );
}

function SynthesisStageRow({
  stage
}: {
  stage: SynthesisRunSnapshot["stages"][number];
}) {
  const statusTone =
    stage.status === "completed"
      ? "ok"
      : stage.status === "running"
        ? "warning"
        : "neutral";
  const rowClass =
    stage.status === "completed"
      ? "bg-emerald-50/40"
      : stage.status === "running"
        ? "bg-amber-50/50"
        : "bg-white";

  return (
    <div className={`px-3 py-3 ${rowClass}`}>
      <div className="flex items-start gap-3">
        <div className="pt-0.5">
          {stage.status === "completed" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          ) : stage.status === "running" ? (
            <TimerReset className="h-4 w-4 animate-spin text-amber-800" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-950">{stage.label}</p>
            <StatusPill label={stage.status} tone={statusTone} />
          </div>
          <p className="mt-1 text-sm leading-6 text-slate-800">
            {stage.summary}
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {stage.detail}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {stage.metrics.map((metric) => (
              <span
                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[0.68rem] font-medium text-slate-600"
                key={`${stage.name}-${metric.label}`}
              >
                {metric.label}: {metric.value}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoPathPanel({
  onSelectCriticLine,
  onSelectEvidenceLine
}: {
  onSelectCriticLine: () => void;
  onSelectEvidenceLine: () => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-[#fbfcfa] px-3 py-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill label="Five-minute path" tone="neutral" />
            <StatusPill label="Seeded and offline" tone="ok" />
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Run synthesis, inspect a sourced logistics line, jump to the seeded
            critic issue, approve, switch audience frame, then open an export
            preview.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <ReviewActionButton
            icon={FileSearch}
            label="Inspect evidence"
            onClick={onSelectEvidenceLine}
            tone="neutral"
          />
          <ReviewActionButton
            icon={AlertTriangle}
            label="Show critic issue"
            onClick={onSelectCriticLine}
            tone="warning"
          />
        </div>
      </div>
    </section>
  );
}

function ReviewControlPanel({
  currentEdition,
  onAddReviewerNote,
  onApproveEdition,
  onRequestRevision,
  reviewEvents,
  reviewNote,
  setReviewNote
}: {
  currentEdition: {
    approvedAt?: string | null;
    editionNumber: number;
    status: string;
  };
  onAddReviewerNote: () => void;
  onApproveEdition: () => void;
  onRequestRevision: () => void;
  reviewEvents: ReviewEvent[];
  reviewNote: string;
  setReviewNote: (value: string) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
              Review controls
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Keep the approval path simple: request revision if needed, then
              approve when the evidence chain is ready.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatusPill
              label={formatEditionStatus(currentEdition.status)}
              tone={getEditionStatusTone(currentEdition.status)}
            />
            {currentEdition.approvedAt ? (
              <StatusPill
                label={`Approved ${formatDate(currentEdition.approvedAt)}`}
                tone="ok"
              />
            ) : null}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <ReviewActionButton
            icon={ClipboardCheck}
            label={
              currentEdition.status === "approved" ? "Edition approved" : "Approve edition"
            }
            onClick={onApproveEdition}
            tone="ok"
            disabled={currentEdition.status === "approved"}
          />
          <ReviewActionButton
            icon={PenLine}
            label="Request revision"
            onClick={onRequestRevision}
            tone="warning"
          />
        </div>

        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Reviewer note
            </span>
            <textarea
              className="mt-2 min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm leading-6 text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Add a short reviewer note for the event history."
              value={reviewNote}
            />
          </label>
          <div className="mt-3 flex justify-end">
            <ReviewActionButton
              icon={BookOpenText}
              label="Add reviewer note"
              onClick={onAddReviewerNote}
              tone="neutral"
              disabled={reviewNote.trim().length === 0}
            />
          </div>
        </div>
      </div>

      <div className="px-3 py-3">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-950">Review history</h3>
          <StatusPill
            label={`${reviewEvents.length} event${reviewEvents.length === 1 ? "" : "s"}`}
            tone="neutral"
          />
        </div>

        {reviewEvents.length > 0 ? (
          <div className="space-y-2">
            {reviewEvents.map((event) => (
              <article
                className="rounded-lg border border-slate-200 bg-white px-3 py-3"
                key={event.id}
              >
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill
                        label={formatReviewAction(event.action)}
                        tone={getReviewActionTone(event.action)}
                      />
                      <p className="text-sm font-semibold text-slate-950">
                        {event.actor}
                      </p>
                    </div>
                    {event.after ? (
                      <p className="mt-2 text-sm leading-6 text-slate-800">
                        {event.after}
                      </p>
                    ) : null}
                    {event.before ? (
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Before: {event.before}
                      </p>
                    ) : null}
                  </div>
                  <p className="shrink-0 text-xs text-slate-500">
                    {formatDate(event.createdAt)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <PanelMessage
            icon={BookOpenText}
            title="No review activity yet"
            text="Approve, request revision, flag a line for evidence, or add a note to start the demo review trail."
          />
        )}
      </div>
    </section>
  );
}

function AudienceFramePanel({
  checks,
  frames,
  onSelectFrame,
  onSelectLine,
  selectedFrame,
  selectedLineId,
  sourceLines
}: {
  checks: AudienceFrameCheckResult[];
  frames: AudienceFrame[];
  onSelectFrame: (frameId: string) => void;
  onSelectLine: (lineId: string) => void;
  selectedFrame: AudienceFrame | null;
  selectedLineId: string | null;
  sourceLines: BriefLine[];
}) {
  const failedChecks = checks.filter((check) => check.status === "fail");

  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-600" />
              <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
                Audience frames
              </h2>
            </div>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Reframe the approved brief for different rooms while preserving
              line-level evidence.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatusPill label={`${frames.length} frames`} tone="neutral" />
            <StatusPill
              label={
                failedChecks.length === 0
                  ? "Facts preserved"
                  : `${failedChecks.length} frame issue${
                      failedChecks.length === 1 ? "" : "s"
                    }`
              }
              tone={failedChecks.length === 0 ? "ok" : "danger"}
            />
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {frames.map((frame) => {
            const selected = frame.id === selectedFrame?.id;

            return (
              <button
                className={`rounded-md border px-3 py-2 text-left text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  selected
                    ? "border-slate-950 bg-slate-950 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
                key={frame.id}
                onClick={() => onSelectFrame(frame.id)}
                type="button"
              >
                {frame.audience}
              </button>
            );
          })}
        </div>
      </div>

      {selectedFrame ? (
        <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusPill label={selectedFrame.audience} tone="neutral" />
              <StatusPill label="Approved brief source" tone="ok" />
            </div>

            <div className="mt-3">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Bottom line
              </p>
              <p className="mt-1 text-sm font-semibold leading-6 text-slate-950">
                {selectedFrame.bottomLine}
              </p>
            </div>

            <div className="mt-4">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Talking points
              </p>
              <div className="mt-2 grid gap-2">
                {selectedFrame.talkingPoints.map((point, index) => (
                  <div
                    className="flex gap-2 rounded-md border border-slate-200 bg-white px-3 py-2"
                    key={`${selectedFrame.id}-point-${point}`}
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700">
                      {index + 1}
                    </span>
                    <p className="text-sm leading-6 text-slate-800">{point}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-3">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-emerald-950">
                Ask
              </p>
              <p className="mt-1 text-sm leading-6 text-emerald-950">
                {selectedFrame.ask}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
                <h3 className="text-sm font-semibold text-slate-950">
                  Fact preservation
                </h3>
                <StatusPill
                  label={`${checks.length - failedChecks.length}/${checks.length} pass`}
                  tone={failedChecks.length === 0 ? "ok" : "warning"}
                />
              </div>
              <div className="divide-y divide-slate-100">
                {checks.map((check) => (
                  <article className="px-3 py-2" key={check.id}>
                    <div className="flex items-start gap-2">
                      {check.status === "pass" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusPill
                            label={check.status}
                            tone={check.status === "pass" ? "ok" : "danger"}
                          />
                          <p className="text-sm font-semibold text-slate-950">
                            {check.label}
                          </p>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          {check.reason}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
                <h3 className="text-sm font-semibold text-slate-950">
                  Fact-source lines
                </h3>
                <StatusPill label={`${sourceLines.length} linked`} tone="ok" />
              </div>
              <div className="divide-y divide-slate-100">
                {sourceLines.map((line) => {
                  const selected = line.id === selectedLineId;

                  return (
                    <button
                      className={`w-full px-3 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-700 ${
                        selected ? "bg-emerald-50" : "bg-white hover:bg-slate-50"
                      }`}
                      key={line.id}
                      onClick={() => onSelectLine(line.id)}
                      type="button"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusPill
                          label={formatSectionKind(line.sectionKind)}
                          tone="neutral"
                        />
                        <ConfidencePill confidence={line.confidence} />
                        <StatusPill
                          label={`${line.evidenceClaimIds.length} evidence`}
                          tone={line.evidenceClaimIds.length > 0 ? "ok" : "danger"}
                        />
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-800">
                        {line.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <PanelMessage
          icon={Users}
          title="No audience frame selected"
          text="Select an audience to preview the bottom line, talking points, ask, and source links."
        />
      )}
    </section>
  );
}

function EvidenceDrawerPanel({
  canMarkNeedsEvidence,
  claimById,
  criticResults,
  flaggedLineIds,
  onMarkNeedsEvidence,
  selectedClaims,
  selectedLine,
  signalById
}: {
  canMarkNeedsEvidence: boolean;
  claimById: Map<string, Claim>;
  criticResults: GuardrailCheckResult[];
  flaggedLineIds: string[];
  onMarkNeedsEvidence: () => void;
  selectedClaims: Claim[];
  selectedLine: BriefLine | null;
  signalById: Map<string, Signal>;
}) {
  const flaggedLineSet = useMemo(() => new Set(flaggedLineIds), [flaggedLineIds]);
  const support = selectedLine
    ? getEvidenceSupport(selectedLine, selectedClaims)
    : null;
  const lineFindings = selectedLine
    ? criticResults.filter((result) => result.affectedLineId === selectedLine.id)
    : [];
  const orderedCriticResults = [
    ...criticResults.filter((result) => result.status === "fail"),
    ...criticResults.filter((result) => result.status === "pass")
  ];
  const failedCriticCount = criticResults.filter(
    (result) => result.status === "fail"
  ).length;
  const sourceCount = new Set(selectedClaims.map((claim) => claim.signalId)).size;
  const sourceTiers = Array.from(
    new Set(
      selectedClaims
        .map((claim) => signalById.get(claim.signalId)?.sourceTier)
        .filter((tier): tier is SourceTier => Boolean(tier))
    )
  );

  return (
    <Panel id="evidence" title="Evidence / Critic" eyebrow="Selected line review">
      <div className="border-b border-slate-200 bg-white px-3 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              Selected line
            </p>
            <p className="mt-1 text-sm font-semibold leading-5 text-slate-950">
              {selectedLine?.text ?? "Select a brief line to inspect evidence"}
            </p>
            {selectedLine && flaggedLineSet.has(selectedLine.id) ? (
              <div className="mt-2">
                <StatusPill label="Needs evidence" tone="danger" />
              </div>
            ) : null}
            {selectedLine && !canMarkNeedsEvidence ? (
              <div className="mt-2">
                <StatusPill label="Approved source line" tone="neutral" />
              </div>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <ReviewActionButton
              icon={AlertTriangle}
              label="Needs evidence"
              onClick={onMarkNeedsEvidence}
              tone="danger"
              disabled={
                !selectedLine || !canMarkNeedsEvidence || flaggedLineSet.has(selectedLine.id)
              }
            />
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-slate-200 bg-slate-50 text-slate-400"
            >
              <PanelRightOpen className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3 p-3 lg:max-h-[calc(100vh-255px)] lg:overflow-auto">
        {selectedLine && support ? (
          <section
            className={`rounded-lg border px-3 py-3 ${getSupportPanelClass(
              support.tone
            )}`}
          >
            <div className="flex items-start gap-3">
              {support.tone === "danger" ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-800" />
              ) : support.tone === "ok" ? (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800" />
              ) : (
                <FileSearch className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill label={support.label} tone={support.tone} />
                  <StatusPill
                    label={formatSectionKind(selectedLine.sectionKind)}
                    tone="neutral"
                  />
                  <ConfidencePill confidence={selectedLine.confidence} />
                  <StatusPill
                    label={`${selectedLine.evidenceClaimIds.length} evidence`}
                    tone={selectedLine.evidenceClaimIds.length > 0 ? "ok" : "danger"}
                  />
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-800">
                  {support.summary}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-600">
                  {getConfidenceRationale(selectedLine, selectedClaims, sourceTiers)}
                </p>
              </div>
            </div>
          </section>
        ) : (
          <PanelMessage
            icon={FileSearch}
            title="No brief line selected"
            text="Choose a brief line to inspect its claims, source sentences, and signal context."
          />
        )}

        {selectedLine?.uncertaintyNote ? (
          <section className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-950">
              Uncertainty note
            </p>
            <p className="mt-2 text-sm leading-6 text-amber-950">
              {selectedLine.uncertaintyNote}
            </p>
          </section>
        ) : null}

        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
            <h2 className="min-w-0 text-sm font-semibold text-slate-950">
              Supporting claims
            </h2>
            <StatusPill
              label={`${selectedClaims.length} claim${
                selectedClaims.length === 1 ? "" : "s"
              } / ${sourceCount} source${sourceCount === 1 ? "" : "s"}`}
              tone={selectedClaims.length > 0 ? "ok" : "danger"}
            />
          </div>

          {selectedClaims.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {selectedClaims.map((claim) => (
                <EvidenceClaimCard
                  claim={claim}
                  claimById={claimById}
                  key={claim.id}
                  signal={signalById.get(claim.signalId)}
                  signalById={signalById}
                />
              ))}
            </div>
          ) : (
            <div className="px-3 py-4">
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-3">
                <p className="text-sm font-semibold text-rose-950">
                  No supporting claims are attached.
                </p>
                <p className="mt-1 text-sm leading-6 text-rose-900">
                  This line is not traceable to a source sentence. It should be
                  revised, removed, or explicitly marked as insufficient signal.
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
            <h2 className="min-w-0 text-sm font-semibold text-slate-950">
              Critic guardrails
            </h2>
            <StatusPill
              label={`${failedCriticCount} fail${
                failedCriticCount === 1 ? "" : "s"
              } / ${criticResults.length} checks`}
              tone={failedCriticCount > 0 ? "warning" : "ok"}
            />
          </div>

          {lineFindings.length > 0 ? (
            <div className="border-b border-amber-200 bg-amber-50 px-3 py-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                <div>
                  <p className="text-sm font-semibold text-amber-950">
                    {lineFindings.length} guardrail result
                    {lineFindings.length === 1 ? "" : "s"} affect the selected
                    line.
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-900">
                    Resolve line-specific failures before moving this edition to
                    approved.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="border-b border-emerald-200 bg-emerald-50 px-3 py-3">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
                <p className="text-sm leading-6 text-emerald-950">
                  No line-specific critic failure is attached to the selected
                  brief line.
                </p>
              </div>
            </div>
          )}

          <div className="divide-y divide-slate-100">
            {orderedCriticResults.map((result) => (
              <CriticResultCard
                key={result.id}
                result={result}
                selected={Boolean(
                  selectedLine && result.affectedLineId === selectedLine.id
                )}
              />
            ))}
          </div>
        </section>
      </div>
    </Panel>
  );
}

function CriticResultCard({
  result,
  selected
}: {
  result: GuardrailCheckResult;
  selected: boolean;
}) {
  const failed = result.status === "fail";
  const tone =
    result.status === "pass"
      ? "ok"
      : result.severity === "error"
        ? "danger"
        : "warning";

  return (
    <article className={`px-3 py-3 ${selected ? "bg-amber-50/70" : "bg-white"}`}>
      <div className="flex items-start gap-2">
        {failed ? (
          <AlertTriangle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              result.severity === "error" ? "text-rose-700" : "text-amber-700"
            }`}
          />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill label={result.status} tone={tone} />
            <StatusPill label={result.severity} tone={tone} />
            {selected ? <StatusPill label="selected line" tone="warning" /> : null}
            <span className="text-xs font-medium text-slate-500">
              {result.rule}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-950">
            {result.label}
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-800">
            {result.reason}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {result.affectedLineId ? (
              <span className="max-w-full break-all rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-slate-600">
                Line: {result.affectedLineId}
              </span>
            ) : null}
            {result.affectedAudienceFrameId ? (
              <span className="max-w-full break-all rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-slate-600">
                Frame: {result.affectedAudienceFrameId}
              </span>
            ) : null}
            {result.evidenceClaimIds.length > 0 ? (
              <span className="max-w-full break-all rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-slate-600">
                Evidence: {result.evidenceClaimIds.join(", ")}
              </span>
            ) : null}
          </div>
          <p className="mt-2 rounded-md bg-slate-50 px-2 py-1.5 text-xs leading-5 text-slate-600">
            Recommended fix: {result.recommendation}
          </p>
        </div>
      </div>
    </article>
  );
}

function EvidenceClaimCard({
  claim,
  claimById,
  signal,
  signalById
}: {
  claim: Claim;
  claimById: Map<string, Claim>;
  signal?: Signal;
  signalById: Map<string, Signal>;
}) {
  const corroboratingClaims = claim.corroboratingClaimIds
    .map((claimId) => claimById.get(claimId))
    .filter((item): item is Claim => Boolean(item));

  return (
    <article className="px-3 py-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <ConfidencePill confidence={claim.confidence} />
        <StatusPill label={formatClaimType(claim.type)} tone="neutral" />
        {signal ? <TierPill tier={signal.sourceTier} /> : null}
      </div>

      <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          Source sentence
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-950">
          {claim.sourceSentence}
        </p>
      </div>

      <div className="mt-3 grid gap-2 text-xs text-slate-600">
        <MetaItem label="Claim value" value={formatClaimValue(claim)} />
        <MetaItem label="As of" value={formatDate(claim.asOfDate)} />
        <MetaItem label="Source" value={signal?.sourceName ?? "Unknown source"} />
        <MetaItem
          icon={MapPinned}
          label="Geography"
          value={signal ? formatGeography(signal.geography) : "Unknown geography"}
        />
      </div>

      {signal ? (
        <div className="mt-3 rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-950">
                {signal.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Published {formatDate(signal.publishedAt)} • Retrieved{" "}
                {formatDate(signal.retrievedAt)}
              </p>
            </div>
            <a
              aria-label={`Open source for ${signal.sourceName}`}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              href={signal.url}
              rel="noreferrer"
              target="_blank"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="px-3 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              Signal context
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {summarizeRawContent(signal.rawContent)}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {signal.tags.slice(0, 4).map((tag) => (
                <span
                  className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[0.68rem] text-slate-600"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-3 rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
          <p className="text-sm font-semibold text-slate-950">Corroboration</p>
          <StatusPill
            label={`${corroboratingClaims.length} linked`}
            tone={corroboratingClaims.length > 0 ? "ok" : "neutral"}
          />
        </div>
        {corroboratingClaims.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {corroboratingClaims.map((corroboratingClaim) => {
              const corroboratingSignal = signalById.get(
                corroboratingClaim.signalId
              );

              return (
                <div className="px-3 py-2" key={corroboratingClaim.id}>
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <ConfidencePill confidence={corroboratingClaim.confidence} />
                    {corroboratingSignal ? (
                      <TierPill tier={corroboratingSignal.sourceTier} />
                    ) : null}
                  </div>
                  <p className="text-xs leading-5 text-slate-700">
                    {corroboratingClaim.sourceSentence}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="px-3 py-3 text-sm leading-6 text-slate-600">
            No corroborating claim is linked yet; treat this evidence item as a
            single-source support point.
          </p>
        )}
      </div>
    </article>
  );
}

function EditionStageCard({
  active,
  detail,
  icon: Icon,
  label,
  tone
}: {
  active: boolean;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  tone: "neutral" | "ok" | "warning";
}) {
  const activeClass = active
    ? "border-slate-950 bg-slate-950 text-white"
    : "border-slate-200 bg-slate-50 text-slate-900";
  const iconToneClass = {
    neutral: active ? "text-white" : "text-slate-600",
    ok: active ? "text-white" : "text-emerald-700",
    warning: active ? "text-white" : "text-amber-800"
  }[tone];

  return (
    <div className={`rounded-lg border px-3 py-3 ${activeClass}`}>
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${iconToneClass}`} />
        <p className="text-sm font-semibold uppercase tracking-[0.08em]">{label}</p>
      </div>
      <p
        className={`mt-2 text-sm leading-6 ${
          active ? "text-slate-100" : "text-slate-600"
        }`}
      >
        {detail}
      </p>
    </div>
  );
}

function FilterSelect({
  label,
  onChange,
  options,
  value
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {label}
      </span>
      <select
        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Panel({
  children,
  eyebrow,
  id,
  title
}: {
  children: React.ReactNode;
  eyebrow: string;
  id: string;
  title: string;
}) {
  return (
    <section
      className="min-h-[520px] overflow-hidden rounded-lg border border-slate-300 bg-[#fbfcfa] shadow-sm lg:min-h-0"
      id={id}
    >
      <div className="flex items-center justify-between border-b border-slate-300 bg-[#f8faf7] px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-500">
            {eyebrow}
          </p>
          <h2 className="mt-0.5 text-base font-semibold text-slate-950">
            {title}
          </h2>
        </div>
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-slate-200 bg-white text-slate-400"
        >
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
      {children}
    </section>
  );
}

function Metric({
  detail,
  label,
  value
}: {
  detail: string;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-lg border border-slate-300 bg-white px-3 py-2">
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 flex items-baseline gap-1 text-xl font-semibold text-slate-950">
        <span>{value}</span>
        <span className="text-xs font-medium text-slate-500">{detail}</span>
      </p>
    </div>
  );
}

function MetaItem({
  icon: Icon,
  label,
  value
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2">
      <p className="flex items-center gap-1 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
        {label}
      </p>
      <p className="mt-1 break-words text-sm text-slate-800">{value}</p>
    </div>
  );
}

function IconButton({
  href,
  icon: Icon,
  label,
  target
}: {
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  target?: "_blank" | "_self";
}) {
  const className =
    "group relative grid h-9 w-9 place-items-center rounded-md border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
  const tooltip = (
    <span className="pointer-events-none absolute left-1/2 top-[calc(100%+6px)] z-20 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-950 px-2 py-1 text-xs font-medium text-white shadow-lg group-hover:block group-focus-visible:block">
      {label}
    </span>
  );

  if (href) {
    return (
      <a
        aria-label={label}
        className={className}
        href={href}
        rel={target === "_blank" ? "noreferrer" : undefined}
        target={target}
      >
        <Icon className="h-4 w-4" />
        {tooltip}
      </a>
    );
  }

  return (
    <button
      aria-label={label}
      className={className}
      type="button"
    >
      <Icon className="h-4 w-4" />
      {tooltip}
    </button>
  );
}

function RunSynthesisButton({
  label,
  onClick,
  running
}: {
  label: string;
  onClick: () => void;
  running: boolean;
}) {
  return (
    <button
      className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
        running
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-slate-950 bg-slate-950 text-white hover:bg-slate-800"
      }`}
      disabled={running}
      onClick={onClick}
      type="button"
    >
      <TimerReset className={`h-4 w-4 ${running ? "animate-spin" : ""}`} />
      <span>{label}</span>
    </button>
  );
}

function ReviewActionButton({
  disabled = false,
  icon: Icon,
  label,
  onClick,
  tone
}: {
  disabled?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  tone: "danger" | "neutral" | "ok" | "warning";
}) {
  const toneClass = {
    danger: disabled
      ? "border-rose-200 bg-rose-50 text-rose-300"
      : "border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100",
    neutral: disabled
      ? "border-slate-200 bg-slate-100 text-slate-400"
      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
    ok: disabled
      ? "border-emerald-200 bg-emerald-50 text-emerald-300"
      : "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
    warning: disabled
      ? "border-amber-200 bg-amber-50 text-amber-300"
      : "border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100"
  }[tone];

  return (
    <button
      className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${toneClass}`}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}

function ResetDemoButton({
  onClick
}: {
  onClick: () => void;
}) {
  return (
    <button
      className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      onClick={onClick}
      type="button"
    >
      <RefreshCw className="h-4 w-4" />
      <span>Reset demo state</span>
    </button>
  );
}

function PanelMessage({
  icon: Icon,
  text,
  title
}: {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
  title: string;
}) {
  return (
    <div className="px-3 py-5">
      <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-4">
        <div className="flex gap-3">
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <div>
            <p className="text-sm font-semibold text-slate-950">{title}</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">{text}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusPill({
  label,
  tone
}: {
  label: string;
  tone: "danger" | "neutral" | "ok" | "warning";
}) {
  const classes = {
    danger: "border-rose-300 bg-rose-50 text-rose-900",
    neutral: "border-slate-300 bg-slate-100 text-slate-700",
    ok: "border-emerald-300 bg-emerald-50 text-emerald-900",
    warning: "border-amber-300 bg-amber-50 text-amber-950"
  };

  return (
    <span
      className={`inline-flex min-h-6 max-w-full items-center rounded-md border px-2 py-0.5 text-xs font-semibold break-words ${classes[tone]}`}
    >
      {label}
    </span>
  );
}

function TierPill({
  tier
}: {
  tier: keyof typeof sourceTierLabels;
}) {
  const tone =
    tier === "official"
      ? "ok"
      : tier === "unreviewed"
        ? "warning"
        : "neutral";

  return <StatusPill label={sourceTierLabels[tier]} tone={tone} />;
}

function ConfidencePill({
  confidence
}: {
  confidence: keyof typeof confidenceLabels;
}) {
  const tone =
    confidence === "high" ? "ok" : confidence === "medium" ? "warning" : "danger";

  return <StatusPill label={confidenceLabels[confidence]} tone={tone} />;
}

function formatGeography(signal: Signal["geography"]) {
  return [signal.locality, signal.admin2, signal.admin1, signal.country]
    .filter(Boolean)
    .join(", ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
    year: "numeric"
  }).format(new Date(value));
}

function formatRecency(value: string) {
  const now = new Date("2026-06-10T12:00:00.000Z");
  const then = new Date(value);
  const diffHours = Math.round((now.getTime() - then.getTime()) / (1000 * 60 * 60));

  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

function summarizeRawContent(rawContent: string) {
  const sentences = rawContent
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean)
    .slice(0, 2);

  return sentences.join(" ");
}

function formatSectionKind(kind: BriefLine["sectionKind"]) {
  const labels = {
    ai: "Where AI helps",
    changed: "What changed",
    decide: "Decisions needed",
    know: "What we know",
    unknown: "What we do not know"
  } satisfies Record<BriefLine["sectionKind"], string>;

  return labels[kind];
}

function formatEditionStatus(status: string) {
  if (status === "approved") {
    return "Approved";
  }

  if (status === "in-review") {
    return "In review";
  }

  return "Draft";
}

function getEditionStatusTone(status: string) {
  if (status === "approved") {
    return "ok" as const;
  }

  if (status === "in-review") {
    return "neutral" as const;
  }

  return "warning" as const;
}

function formatReviewAction(action: ReviewEvent["action"]) {
  const labels = {
    "add-note": "Note added",
    approve: "Approved",
    "create-draft": "Draft created",
    "mark-needs-evidence": "Needs evidence",
    "request-revision": "Revision requested"
  } satisfies Record<ReviewEvent["action"], string>;

  return labels[action];
}

function getReviewActionTone(action: ReviewEvent["action"]) {
  if (action === "approve") {
    return "ok" as const;
  }

  if (action === "request-revision") {
    return "warning" as const;
  }

  if (action === "mark-needs-evidence") {
    return "danger" as const;
  }

  return "neutral" as const;
}

function formatLineReference(line: BriefLine) {
  return `${formatSectionKind(line.sectionKind)} / ${line.id}`;
}

function getEvidenceSupport(line: BriefLine, claims: Claim[]) {
  const hasInsufficientSignal = line.uncertaintyNote
    ?.toLowerCase()
    .includes("insufficient signal");
  const hasLowConfidence = line.confidence === "low" ||
    claims.some((claim) => claim.confidence === "low");
  const sourceCount = new Set(claims.map((claim) => claim.signalId)).size;
  const corroboratedCount = claims.filter(
    (claim) => claim.corroboratingClaimIds.length > 0
  ).length;

  if (line.evidenceClaimIds.length === 0 && hasInsufficientSignal) {
    return {
      label: "Insufficient signal",
      summary:
        "This line is explicitly marked as insufficient signal, so it should be treated as a caveated analytic note rather than a sourced finding.",
      tone: "warning" as const
    };
  }

  if (line.evidenceClaimIds.length === 0) {
    return {
      label: "Unsupported",
      summary:
        "This line has no evidence claim IDs. It is not traceable to a source sentence and should not be approved as written.",
      tone: "danger" as const
    };
  }

  if (hasInsufficientSignal || hasLowConfidence || sourceCount === 1) {
    return {
      label: "Weak support",
      summary:
        "The line has traceable evidence, but confidence, source diversity, or caveats mean it should stay visibly qualified.",
      tone: "warning" as const
    };
  }

  if (line.confidence === "high" && sourceCount >= 2 && corroboratedCount > 0) {
    return {
      label: "Strong support",
      summary:
        "The line is backed by multiple source-linked claims and at least one corroboration chain.",
      tone: "ok" as const
    };
  }

  return {
    label: "Moderate support",
    summary:
      "The line has traceable source sentences, but it should remain reviewable until source breadth and corroboration are stronger.",
    tone: "warning" as const
  };
}

function getSupportPanelClass(tone: "danger" | "ok" | "warning") {
  const classes = {
    danger: "border-rose-300 bg-rose-50",
    ok: "border-emerald-300 bg-emerald-50",
    warning: "border-amber-300 bg-amber-50"
  };

  return classes[tone];
}

function getConfidenceRationale(
  line: BriefLine,
  claims: Claim[],
  sourceTiers: SourceTier[]
) {
  if (line.evidenceClaimIds.length === 0) {
    return "Confidence rationale: no claims are linked, so there is no provenance chain from brief line to source sentence.";
  }

  const confidenceCounts = {
    high: claims.filter((claim) => claim.confidence === "high").length,
    low: claims.filter((claim) => claim.confidence === "low").length,
    medium: claims.filter((claim) => claim.confidence === "medium").length
  };
  const tierList =
    sourceTiers.map((tier) => sourceTierLabels[tier]).join(", ") ||
    "unknown source tier";
  const corroborationCount = claims.filter(
    (claim) => claim.corroboratingClaimIds.length > 0
  ).length;

  return `Confidence rationale: brief line is ${confidenceLabels[
    line.confidence
  ].toLowerCase()} with ${confidenceCounts.high} high, ${
    confidenceCounts.medium
  } medium, and ${confidenceCounts.low} low-confidence claim(s) across ${tierList}; ${corroborationCount} claim(s) include corroboration links.`;
}

function formatClaimType(type: Claim["type"]) {
  const labels = {
    capability: "Capability",
    count: "Count",
    declaration: "Declaration",
    narrative: "Narrative",
    response: "Response",
    risk: "Risk"
  } satisfies Record<Claim["type"], string>;

  return labels[type];
}

function formatClaimValue(claim: Claim) {
  if (claim.value === null || typeof claim.value === "undefined") {
    return formatClaimType(claim.type);
  }

  if (claim.unit) {
    return `${claim.value} ${claim.unit}`;
  }

  return String(claim.value);
}

function getSignalStatus(signal: Signal, claims: Claim[]): SignalStatus {
  if (signal.sourceTier === "unreviewed") {
    return "unreviewed";
  }

  if (claims.length === 0) {
    return "needs-review";
  }

  return claims.some((claim) => claim.confidence === "low")
    ? "needs-review"
    : "extracted";
}

function getStatusTone(status: SignalStatus) {
  if (status === "extracted") {
    return "ok";
  }

  if (status === "needs-review" || status === "unreviewed") {
    return "warning";
  }

  return "neutral";
}

function getConfidenceCoverage(claims: Claim[]) {
  if (claims.length === 0) {
    return "No claim coverage";
  }

  const highCount = claims.filter((claim) => claim.confidence === "high").length;
  const mediumCount = claims.filter((claim) => claim.confidence === "medium").length;
  const lowCount = claims.filter((claim) => claim.confidence === "low").length;

  return `${highCount}H / ${mediumCount}M / ${lowCount}L coverage`;
}

function getCoverageTone(claims: Claim[]) {
  if (claims.length === 0) {
    return "warning";
  }

  return claims.some((claim) => claim.confidence === "low") ? "warning" : "ok";
}
