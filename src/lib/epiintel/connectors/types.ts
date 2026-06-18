import type { Signal } from "../types";

export type SourceConnectorId =
  | "who-disease-outbreak-news"
  | "reliefweb"
  | "africa-cdc"
  | "gdelt-media";

export type SourceConnectorRequestMode = "seeded" | "live-preferred";
export type SourceConnectorResolvedMode = "live" | "seeded";

export interface SourceConnectorFetchOptions {
  limit?: number;
  mode?: SourceConnectorRequestMode;
  signalIds?: string[];
  since?: string;
}

export interface SourceConnectorError {
  code:
    | "live-fetch-disabled"
    | "live-fetch-failed"
    | "live-fetch-not-implemented";
  connectorId: SourceConnectorId;
  details?: string;
  fallbackUsed: boolean;
  message: string;
  occurredAt: string;
  retryable: boolean;
}

export interface SourceConnectorResult {
  connectorId: SourceConnectorId;
  connectorLabel: string;
  error: SourceConnectorError | null;
  mode: SourceConnectorResolvedMode;
  requestMode: SourceConnectorRequestMode;
  signals: Signal[];
  supportsLiveFetch: boolean;
  usedSeededFallback: boolean;
}

export interface SourceConnector {
  fetchSignals(options?: SourceConnectorFetchOptions): Promise<SourceConnectorResult>;
  id: SourceConnectorId;
  label: string;
  supportsLiveFetch: boolean;
}
