import { loadDemoFixtures } from "../fixtures/demo-fixtures";
import type { Signal } from "../types";
import type {
  SourceConnector,
  SourceConnectorError,
  SourceConnectorFetchOptions,
  SourceConnectorId,
  SourceConnectorRequestMode,
  SourceConnectorResult
} from "./types";

interface CreateSeededConnectorOptions {
  fetchLiveSignals?: (options: SourceConnectorFetchOptions) => Promise<Signal[]>;
  id: SourceConnectorId;
  label: string;
  matchesSignal: (signal: Signal) => boolean;
}

export function createSeededConnector({
  fetchLiveSignals,
  id,
  label,
  matchesSignal
}: CreateSeededConnectorOptions): SourceConnector {
  return {
    async fetchSignals(options = {}) {
      const requestMode = options.mode ?? "seeded";
      const seededSignals = getSeededSignals(matchesSignal, options);

      if (requestMode === "seeded") {
        return createSuccessResult({
          connectorId: id,
          connectorLabel: label,
          mode: "seeded",
          requestMode,
          signals: seededSignals,
          supportsLiveFetch: Boolean(fetchLiveSignals),
          usedSeededFallback: false
        });
      }

      if (!fetchLiveSignals) {
        return createFallbackResult({
          connectorId: id,
          connectorLabel: label,
          error: createConnectorError({
            code: "live-fetch-not-implemented",
            connectorId: id,
            fallbackUsed: true,
            message: `${label} live fetch is not implemented yet; returning seeded demo data.`,
            retryable: false
          }),
          requestMode,
          seededSignals,
          supportsLiveFetch: false
        });
      }

      try {
        const liveSignals = await fetchLiveSignals(options);

        return createSuccessResult({
          connectorId: id,
          connectorLabel: label,
          mode: "live",
          requestMode,
          signals: filterSignals(liveSignals, options),
          supportsLiveFetch: true,
          usedSeededFallback: false
        });
      } catch (error) {
        return createFallbackResult({
          connectorId: id,
          connectorLabel: label,
          error: createConnectorError({
            code: "live-fetch-failed",
            connectorId: id,
            details: error instanceof Error ? error.message : String(error),
            fallbackUsed: true,
            message: `${label} live fetch failed; returning seeded demo data.`,
            retryable: true
          }),
          requestMode,
          seededSignals,
          supportsLiveFetch: true
        });
      }
    },
    id,
    label,
    supportsLiveFetch: Boolean(fetchLiveSignals)
  };
}

function getSeededSignals(
  matchesSignal: (signal: Signal) => boolean,
  options: SourceConnectorFetchOptions
) {
  return filterSignals(loadDemoFixtures().signals.filter(matchesSignal), options);
}

function filterSignals(signals: Signal[], options: SourceConnectorFetchOptions) {
  let filteredSignals = [...signals];

  if (options.signalIds && options.signalIds.length > 0) {
    const requestedSignalIds = new Set(options.signalIds);
    filteredSignals = filteredSignals.filter((signal) =>
      requestedSignalIds.has(signal.id)
    );
  }

  if (options.since) {
    const sinceTime = new Date(options.since).getTime();

    filteredSignals = filteredSignals.filter(
      (signal) => new Date(signal.publishedAt).getTime() >= sinceTime
    );
  }

  filteredSignals.sort(
    (left, right) =>
      new Date(right.publishedAt).getTime() - new Date(left.publishedAt).getTime()
  );

  if (typeof options.limit === "number") {
    return filteredSignals.slice(0, Math.max(options.limit, 0));
  }

  return filteredSignals;
}

function createSuccessResult({
  connectorId,
  connectorLabel,
  mode,
  requestMode,
  signals,
  supportsLiveFetch,
  usedSeededFallback
}: {
  connectorId: SourceConnectorId;
  connectorLabel: string;
  mode: SourceConnectorResult["mode"];
  requestMode: SourceConnectorRequestMode;
  signals: Signal[];
  supportsLiveFetch: boolean;
  usedSeededFallback: boolean;
}): SourceConnectorResult {
  return {
    connectorId,
    connectorLabel,
    error: null,
    mode,
    requestMode,
    signals,
    supportsLiveFetch,
    usedSeededFallback
  };
}

function createFallbackResult({
  connectorId,
  connectorLabel,
  error,
  requestMode,
  seededSignals,
  supportsLiveFetch
}: {
  connectorId: SourceConnectorId;
  connectorLabel: string;
  error: SourceConnectorError;
  requestMode: SourceConnectorRequestMode;
  seededSignals: Signal[];
  supportsLiveFetch: boolean;
}): SourceConnectorResult {
  return {
    connectorId,
    connectorLabel,
    error,
    mode: "seeded",
    requestMode,
    signals: seededSignals,
    supportsLiveFetch,
    usedSeededFallback: true
  };
}

function createConnectorError({
  code,
  connectorId,
  details,
  fallbackUsed,
  message,
  retryable
}: {
  code: SourceConnectorError["code"];
  connectorId: SourceConnectorId;
  details?: string;
  fallbackUsed: boolean;
  message: string;
  retryable: boolean;
}): SourceConnectorError {
  return {
    code,
    connectorId,
    details,
    fallbackUsed,
    message,
    occurredAt: new Date().toISOString(),
    retryable
  };
}
