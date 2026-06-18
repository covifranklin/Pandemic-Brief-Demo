import { createSeededConnector } from "./create-seeded-connector";

export const africaCdcConnector = createSeededConnector({
  id: "africa-cdc",
  label: "Africa CDC",
  matchesSignal(signal) {
    return signal.sourceName.startsWith("Africa CDC") || signal.tags.includes("africa-cdc");
  }
});
