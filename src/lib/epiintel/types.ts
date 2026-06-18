export type IsoDateString = string;

export type SourceTier =
  | "official"
  | "regional"
  | "field"
  | "media"
  | "science"
  | "unreviewed";

export type ClaimType =
  | "count"
  | "declaration"
  | "capability"
  | "narrative"
  | "risk"
  | "response";

export type ConfidenceLevel = "high" | "medium" | "low";

export type BriefSectionKind = "know" | "unknown" | "changed" | "decide" | "ai";

export type BriefEditionStatus = "draft" | "in-review" | "approved";

export type ReviewAction =
  | "create-draft"
  | "approve"
  | "request-revision"
  | "mark-needs-evidence"
  | "add-note";

export type CriticSeverity = "error" | "warning" | "info";

export interface GeographyRef {
  country: string;
  admin1?: string;
  admin2?: string;
  locality?: string;
}

export interface Outbreak {
  id: string;
  disease: string;
  pathogen: string;
  strain?: string;
  status: string;
  geographies: GeographyRef[];
  firstReported: IsoDateString;
  summary: string;
}

export interface Signal {
  id: string;
  sourceName: string;
  sourceTier: SourceTier;
  url: string;
  retrievedAt: IsoDateString;
  publishedAt: IsoDateString;
  title: string;
  rawContent: string;
  geography: GeographyRef;
  tags: string[];
}

export interface Claim {
  id: string;
  signalId: string;
  type: ClaimType;
  value?: number | string | null;
  unit?: string | null;
  asOfDate: IsoDateString;
  sourceSentence: string;
  confidence: ConfidenceLevel;
  corroboratingClaimIds: string[];
}

export interface CriticFinding {
  id: string;
  severity: CriticSeverity;
  rule: string;
  summary: string;
  affectedLineId?: string;
  evidenceClaimIds: string[];
  recommendation?: string;
}

export interface BriefLine {
  id: string;
  sectionKind: BriefSectionKind;
  text: string;
  confidence: ConfidenceLevel;
  evidenceClaimIds: string[];
  uncertaintyNote?: string;
}

export interface BriefSection {
  kind: BriefSectionKind;
  title: string;
  lines: BriefLine[];
}

export interface BriefEdition {
  id: string;
  outbreakId: string;
  status: BriefEditionStatus;
  editionNumber: number;
  createdAt: IsoDateString;
  approvedAt?: IsoDateString | null;
  sections: BriefSection[];
  criticFindings: CriticFinding[];
}

export interface AudienceFrame {
  id: string;
  editionId: string;
  audience: string;
  bottomLine: string;
  talkingPoints: string[];
  ask: string;
  factSourceLineIds: string[];
}

export interface ReviewEvent {
  id: string;
  editionId: string;
  actor: string;
  action: ReviewAction;
  before?: string | null;
  after?: string | null;
  createdAt: IsoDateString;
}

export interface FixtureBundle {
  outbreaks: Outbreak[];
  signals: Signal[];
  claims: Claim[];
  briefEditions: BriefEdition[];
  audienceFrames: AudienceFrame[];
  reviewEvents: ReviewEvent[];
}
