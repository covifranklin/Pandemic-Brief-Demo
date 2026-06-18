import test from "node:test";
import assert from "node:assert/strict";
import {
  loadDemoFixtures,
  runCriticChecks,
  validateAudienceFrameFacts,
  validateFixtureBundle
} from "./index";

test("seeded fixtures keep claim provenance attached to real signals", () => {
  const bundle = loadDemoFixtures();
  const signalById = new Map(bundle.signals.map((signal) => [signal.id, signal]));

  for (const claim of bundle.claims) {
    const signal = signalById.get(claim.signalId);

    assert.ok(signal, `Missing signal for claim ${claim.id}`);
    const knownSignal = signal;
    assert.ok(
      claim.sourceSentence.trim().length > 0,
      `Claim ${claim.id} is missing its source sentence`
    );
    assert.ok(
      knownSignal.url.trim().length > 0,
      `Signal ${knownSignal.id} is missing its URL`
    );
    assert.ok(
      knownSignal.geography.country.trim().length > 0,
      `Signal ${knownSignal.id} is missing a source country`
    );
  }
});

test("brief lines only reference existing evidence claims when evidence is present", () => {
  const bundle = loadDemoFixtures();
  const claimIds = new Set(bundle.claims.map((claim) => claim.id));
  const lines = bundle.briefEditions.flatMap((edition) =>
    edition.sections.flatMap((section) => section.lines)
  );

  for (const line of lines) {
    for (const claimId of line.evidenceClaimIds) {
      assert.ok(claimIds.has(claimId), `Line ${line.id} references unknown claim ${claimId}`);
    }
  }
});

test("fixture validation only flags the deliberate seeded missing-evidence line", () => {
  const bundle = loadDemoFixtures();
  const issues = validateFixtureBundle(bundle);

  assert.equal(issues.length, 1);
  assert.deepEqual(
    issues.map((issue) => issue.code),
    ["missing-line-evidence"]
  );
  assert.match(issues[0]?.path ?? "", /curr-ai-critic-drama|sections\[4\]\.lines\[1\]\.evidenceClaimIds/);
});

test("critic checks catch the seeded unsupported forecast issue", () => {
  const bundle = loadDemoFixtures();
  const draftEdition =
    bundle.briefEditions.find((edition) => edition.status === "draft") ??
    bundle.briefEditions[0];
  const criticResults = runCriticChecks({
    audienceFrames: bundle.audienceFrames,
    claims: bundle.claims,
    editions: bundle.briefEditions,
    targetEditionId: draftEdition.id
  });
  const dramaFindings = criticResults.filter(
    (result) => result.affectedLineId === "curr-ai-critic-drama" && result.status === "fail"
  );

  assert.deepEqual(
    dramaFindings.map((result) => result.rule).sort(),
    [
      "banned-predictive-phrasing",
      "missing-evidence",
      "unsupported-numbers"
    ]
  );
});

test("approved audience frames pass fact-preservation checks", () => {
  const bundle = loadDemoFixtures();
  const approvedEdition =
    bundle.briefEditions.find((edition) => edition.status === "approved") ??
    bundle.briefEditions[0];

  for (const frame of bundle.audienceFrames.filter(
    (item) => item.editionId === approvedEdition.id
  )) {
    const checks = validateAudienceFrameFacts(frame, approvedEdition);

    assert.equal(
      checks.filter((check) => check.status === "fail").length,
      0,
      `Audience frame ${frame.id} should preserve approved facts`
    );
  }
});
