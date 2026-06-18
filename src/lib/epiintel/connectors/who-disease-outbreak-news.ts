import { createSeededConnector } from "./create-seeded-connector";

export const whoDiseaseOutbreakNewsConnector = createSeededConnector({
  id: "who-disease-outbreak-news",
  label: "WHO Disease Outbreak News",
  matchesSignal(signal) {
    return signal.sourceName === "WHO Disease Outbreak News";
  }
});
