import type { BriefEdition, ReviewEvent } from "./types";

const storageKey = "epiintel-demo-review-state";

export interface PersistedReviewState {
  currentEdition: BriefEdition;
  flaggedLineIds: string[];
  reviewEvents: ReviewEvent[];
}

export function loadPersistedReviewState(): PersistedReviewState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(storageKey);

    if (!rawValue) {
      return null;
    }

    return JSON.parse(rawValue) as PersistedReviewState;
  } catch {
    return null;
  }
}

export function savePersistedReviewState(state: PersistedReviewState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(state));
}

export function clearPersistedReviewState() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(storageKey);
}
