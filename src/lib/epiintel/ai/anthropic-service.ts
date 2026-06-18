import { buildPrompt } from "./prompts";
import type { AIExecutionResult, AIRequest, AIService } from "./types";

interface AnthropicServiceOptions {
  apiKey: string;
  baseUrl?: string;
  model: string;
  version?: string;
}

interface AnthropicResponse {
  content?: Array<{
    text?: string;
    type: string;
  }>;
  model?: string;
}

const defaultAnthropicVersion = "2023-06-01";
const defaultBaseUrl = "https://api.anthropic.com/v1/messages";

export function createAnthropicAIService({
  apiKey,
  baseUrl = defaultBaseUrl,
  model,
  version = defaultAnthropicVersion
}: AnthropicServiceOptions): AIService {
  return {
    canCallLiveModel: true,
    async execute(request: AIRequest): Promise<AIExecutionResult> {
      const prompt = buildPrompt(request);
      const response = await fetch(baseUrl, {
        body: JSON.stringify({
          max_tokens: 1600,
          messages: [
            {
              content: prompt.user,
              role: "user"
            }
          ],
          model,
          system: prompt.system,
          temperature: prompt.temperature
        }),
        headers: {
          "anthropic-version": version,
          "content-type": "application/json",
          "x-api-key": apiKey
        },
        method: "POST"
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Anthropic request failed with ${response.status}: ${errorText}`
        );
      }

      const payload = (await response.json()) as AnthropicResponse;

      return {
        model: payload.model ?? model,
        prompt,
        provider: "anthropic",
        rawText: (payload.content ?? [])
          .filter((block) => block.type === "text" && Boolean(block.text))
          .map((block) => block.text?.trim())
          .filter((text): text is string => Boolean(text))
          .join("\n\n"),
        usedLiveModel: true,
        workflow: request.workflow
      };
    },
    model,
    preparePrompt: buildPrompt,
    provider: "anthropic"
  };
}
