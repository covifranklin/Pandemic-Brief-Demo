import type { SourceConnector, SourceConnectorId } from "./types";
import { africaCdcConnector } from "./africa-cdc";
import { gdeltMediaConnector } from "./gdelt-media";
import { reliefWebConnector } from "./reliefweb";
import { whoDiseaseOutbreakNewsConnector } from "./who-disease-outbreak-news";

export * from "./africa-cdc";
export * from "./create-seeded-connector";
export * from "./gdelt-media";
export * from "./reliefweb";
export * from "./types";
export * from "./who-disease-outbreak-news";

export const epiIntelSourceConnectors: SourceConnector[] = [
  whoDiseaseOutbreakNewsConnector,
  reliefWebConnector,
  africaCdcConnector,
  gdeltMediaConnector
];

export function getSourceConnector(connectorId: SourceConnectorId) {
  return epiIntelSourceConnectors.find((connector) => connector.id === connectorId);
}
