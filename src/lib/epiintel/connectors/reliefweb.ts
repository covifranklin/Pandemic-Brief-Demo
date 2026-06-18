import { createSeededConnector } from "./create-seeded-connector";

export const reliefWebConnector = createSeededConnector({
  id: "reliefweb",
  label: "ReliefWeb",
  matchesSignal(signal) {
    return (
      signal.sourceName.startsWith("ReliefWeb /") ||
      signal.tags.includes("reliefweb")
    );
  }
});
