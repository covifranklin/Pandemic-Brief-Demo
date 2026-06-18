import { buildPrompt } from "./prompts";
import type { AIExecutionResult, AIRequest, AIService } from "./types";

export function createFixtureAIService(): AIService {
  return {
    canCallLiveModel: false,
    execute(request: AIRequest): Promise<AIExecutionResult> {
      const prompt = buildPrompt(request);

      return Promise.resolve({
        fallbackReason:
          "Fixture mode is the default EpiIntel demo path, so no live model call was attempted.",
        model: null,
        prompt,
        provider: "fixture",
        rawText: null,
        usedLiveModel: false,
        workflow: request.workflow
      });
    },
    model: null,
    preparePrompt: buildPrompt,
    provider: "fixture"
  };
}
