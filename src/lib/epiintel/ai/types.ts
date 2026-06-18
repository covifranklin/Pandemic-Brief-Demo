import type {
  AudienceFrame,
  BriefEdition,
  Claim,
  Outbreak,
  Signal
} from "../types";

export type AIWorkflowKind = "extract" | "draft" | "critic" | "frame";
export type AIProvider = "fixture" | "anthropic";

export interface ExtractionRequest {
  workflow: "extract";
  outbreak: Outbreak;
  signal: Signal;
}

export interface DraftRequest {
  workflow: "draft";
  outbreak: Outbreak;
  claims: Claim[];
  previousApprovedEdition?: BriefEdition | null;
}

export interface CriticRequest {
  workflow: "critic";
  outbreak: Outbreak;
  claims: Claim[];
  draftEdition: BriefEdition;
}

export interface AudienceFrameRequest {
  workflow: "frame";
  outbreak: Outbreak;
  approvedEdition: BriefEdition;
  audience: string;
  existingFrames?: AudienceFrame[];
}

export type AIRequest =
  | ExtractionRequest
  | DraftRequest
  | CriticRequest
  | AudienceFrameRequest;

export interface PromptTemplate {
  workflow: AIWorkflowKind;
  system: string;
  user: string;
  responseFormat: string;
  temperature: number;
}

export interface AIExecutionResult {
  provider: AIProvider;
  workflow: AIWorkflowKind;
  usedLiveModel: boolean;
  model: string | null;
  prompt: PromptTemplate;
  rawText: string | null;
  fallbackReason?: string;
}

export interface AIService {
  provider: AIProvider;
  model: string | null;
  canCallLiveModel: boolean;
  preparePrompt(request: AIRequest): PromptTemplate;
  execute(request: AIRequest): Promise<AIExecutionResult>;
}

export interface AIServiceResolution {
  provider: AIProvider;
  reason: string;
  service: AIService;
}
