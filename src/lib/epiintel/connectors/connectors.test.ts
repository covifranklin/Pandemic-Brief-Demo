import test from "node:test";
import assert from "node:assert/strict";
import {
  createSeededConnector,
  epiIntelSourceConnectors
} from "../index";

test("connector registry exposes the four seeded source stubs", () => {
  assert.deepEqual(
    epiIntelSourceConnectors.map((connector) => connector.id),
    [
      "who-disease-outbreak-news",
      "reliefweb",
      "africa-cdc",
      "gdelt-media"
    ]
  );
});

test("seeded source connectors return local fixture data by default", async () => {
  for (const connector of epiIntelSourceConnectors) {
    const result = await connector.fetchSignals();

    assert.equal(result.mode, "seeded");
    assert.equal(result.requestMode, "seeded");
    assert.equal(result.error, null);
    assert.equal(result.usedSeededFallback, false);
    assert.ok(result.signals.length > 0, `${connector.id} returned no seeded signals`);
  }
});

test("seeded connector supports focused filtering via since and limit", async () => {
  const [connector] = epiIntelSourceConnectors;
  const result = await connector.fetchSignals({
    limit: 1,
    since: "2026-06-09T00:00:00.000Z"
  });

  assert.equal(result.signals.length, 1);
  assert.equal(result.signals[0]?.id, "sig-who-don-2026-06-09");
});

test("live fetch failures fall back gracefully to seeded demo data", async () => {
  const failingConnector = createSeededConnector({
    async fetchLiveSignals() {
      throw new Error("503 upstream timeout");
    },
    id: "gdelt-media",
    label: "GDELT-style media events",
    matchesSignal(signal) {
      return signal.tags.includes("gdelt");
    }
  });
  const result = await failingConnector.fetchSignals({
    mode: "live-preferred"
  });

  assert.equal(result.mode, "seeded");
  assert.equal(result.usedSeededFallback, true);
  assert.equal(result.error?.code, "live-fetch-failed");
  assert.equal(result.error?.retryable, true);
  assert.match(result.error?.details ?? "", /503 upstream timeout/);
  assert.ok(result.signals.length > 0);
});

test("live-preferred on a pure stub reports not-implemented and still returns seeded data", async () => {
  const [connector] = epiIntelSourceConnectors;
  const result = await connector.fetchSignals({
    mode: "live-preferred"
  });

  assert.equal(result.mode, "seeded");
  assert.equal(result.usedSeededFallback, true);
  assert.equal(result.error?.code, "live-fetch-not-implemented");
  assert.equal(result.error?.fallbackUsed, true);
  assert.ok(result.signals.length > 0);
});
