import { createSeededConnector } from "./create-seeded-connector";

export const gdeltMediaConnector = createSeededConnector({
  id: "gdelt-media",
  label: "GDELT-style media events",
  matchesSignal(signal) {
    return (
      signal.sourceName === "GDELT-style media monitor" ||
      signal.tags.includes("gdelt")
    );
  }
});
