import "server-only";

import { createAnthropicAIService } from "./anthropic-service";
import { createFixtureAIService } from "./fixture-service";
import type { AIServiceResolution } from "./types";

type ProviderPreference = "fixture" | "anthropic";

export function resolveAIService(): AIServiceResolution {
  const requestedProvider = normalizeProviderPreference(
    process.env.EPIINTEL_AI_PROVIDER
  );
  const anthropicEnabled = normalizeBoolean(
    process.env.EPIINTEL_ENABLE_ANTHROPIC
  );
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-sonnet-latest";
  const baseUrl = process.env.ANTHROPIC_BASE_URL?.trim();
  const version = process.env.ANTHROPIC_VERSION?.trim();

  if (requestedProvider === "anthropic" && anthropicEnabled && apiKey) {
    return {
      provider: "anthropic",
      reason: "Anthropic was explicitly enabled via environment flags.",
      service: createAnthropicAIService({
        apiKey,
        baseUrl,
        model,
        version
      })
    };
  }

  return {
    provider: "fixture",
    reason: getFixtureFallbackReason({
      anthropicEnabled,
      apiKeyPresent: Boolean(apiKey),
      requestedProvider
    }),
    service: createFixtureAIService()
  };
}

function normalizeProviderPreference(
  value: string | undefined
): ProviderPreference {
  return value?.trim().toLowerCase() === "anthropic" ? "anthropic" : "fixture";
}

function normalizeBoolean(value: string | undefined) {
  return value?.trim().toLowerCase() === "true";
}

function getFixtureFallbackReason({
  anthropicEnabled,
  apiKeyPresent,
  requestedProvider
}: {
  anthropicEnabled: boolean;
  apiKeyPresent: boolean;
  requestedProvider: ProviderPreference;
}) {
  if (requestedProvider === "fixture") {
    return "Fixture mode is selected, which keeps the demo deterministic by default.";
  }

  if (!anthropicEnabled) {
    return "Anthropic provider was requested, but EPIINTEL_ENABLE_ANTHROPIC is not true.";
  }

  if (!apiKeyPresent) {
    return "Anthropic provider was requested, but ANTHROPIC_API_KEY is missing.";
  }

  return "Falling back to fixture mode.";
}
