import audienceFrames from "../../../../data/demo/audience-frames.json";
import briefEditions from "../../../../data/demo/brief-editions.json";
import claims from "../../../../data/demo/claims.json";
import outbreaks from "../../../../data/demo/outbreaks.json";
import reviewEvents from "../../../../data/demo/review-events.json";
import signals from "../../../../data/demo/signals.json";
import type {
  AudienceFrame,
  BriefEdition,
  Claim,
  FixtureBundle,
  Outbreak,
  ReviewEvent,
  Signal
} from "../types";

const jsonFixtures: FixtureBundle = {
  outbreaks: outbreaks as Outbreak[],
  signals: signals as Signal[],
  claims: claims as Claim[],
  briefEditions: briefEditions as BriefEdition[],
  audienceFrames: audienceFrames as AudienceFrame[],
  reviewEvents: reviewEvents as ReviewEvent[]
};

export function defineFixtureBundle(bundle: FixtureBundle): FixtureBundle {
  return bundle;
}

export function loadDemoFixtures(): FixtureBundle {
  return structuredClone(jsonFixtures);
}

export function loadFixtureBundle(
  override?: Partial<FixtureBundle>
): FixtureBundle {
  const base = loadDemoFixtures();

  return {
    outbreaks: override?.outbreaks ?? base.outbreaks,
    signals: override?.signals ?? base.signals,
    claims: override?.claims ?? base.claims,
    briefEditions: override?.briefEditions ?? base.briefEditions,
    audienceFrames: override?.audienceFrames ?? base.audienceFrames,
    reviewEvents: override?.reviewEvents ?? base.reviewEvents
  };
}

export const demoFixtureModule = {
  outbreaks: jsonFixtures.outbreaks,
  signals: jsonFixtures.signals,
  claims: jsonFixtures.claims,
  briefEditions: jsonFixtures.briefEditions,
  audienceFrames: jsonFixtures.audienceFrames,
  reviewEvents: jsonFixtures.reviewEvents
};
