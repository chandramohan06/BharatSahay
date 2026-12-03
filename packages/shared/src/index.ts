/**
 * @bharatsahay/shared
 * Core shared TypeScript interfaces and types across apps
 */

export const UserRole = {
  CITIZEN: 'CITIZEN',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const SourceType = {
  OFFICIAL_PORTAL: 'OFFICIAL_PORTAL',
  OFFICIAL_PDF: 'OFFICIAL_PDF',
  OFFICIAL_NOTIFICATION: 'OFFICIAL_NOTIFICATION',
  OFFICIAL_DATASET: 'OFFICIAL_DATASET',
  OFFICIAL_DOCUMENT: 'OFFICIAL_DOCUMENT',
} as const;

export type SourceType = (typeof SourceType)[keyof typeof SourceType];

export const SourceStatus = {
  DRAFT: 'DRAFT',
  VERIFIED_OFFICIAL: 'VERIFIED_OFFICIAL',
  DISABLED: 'DISABLED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type SourceStatus = (typeof SourceStatus)[keyof typeof SourceStatus];

export const SchemeLevel = {
  CENTRAL: 'CENTRAL',
  STATE: 'STATE',
} as const;

export type SchemeLevel = (typeof SchemeLevel)[keyof typeof SchemeLevel];

export const SchemeStatus = {
  DRAFT: 'DRAFT',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
  SUSPENDED: 'SUSPENDED',
} as const;

export type SchemeStatus = (typeof SchemeStatus)[keyof typeof SchemeStatus];

export const SchemeVersionStatus = {
  DRAFT: 'DRAFT',
  REVIEW: 'REVIEW',
  APPROVED: 'APPROVED',
  SUPERSEDED: 'SUPERSEDED',
} as const;

export type SchemeVersionStatus = (typeof SchemeVersionStatus)[keyof typeof SchemeVersionStatus];

export const DocumentType = {
  PDF: 'PDF',
  TXT: 'TXT',
  HTML: 'HTML',
} as const;

export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];

export const ProcessingStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  PROCESSED: 'PROCESSED',
  FAILED: 'FAILED',
  REVIEW_REQUIRED: 'REVIEW_REQUIRED',
} as const;

export type ProcessingStatus = (typeof ProcessingStatus)[keyof typeof ProcessingStatus];

export const IngestionJobType = {
  MANUAL: 'MANUAL',
  DOCUMENT_INGESTION: 'DOCUMENT_INGESTION',
  BOOTSTRAP: 'BOOTSTRAP',
} as const;

export type IngestionJobType = (typeof IngestionJobType)[keyof typeof IngestionJobType];

export const IngestionJobStatus = {
  QUEUED: 'QUEUED',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  PARTIAL: 'PARTIAL',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const;

export type IngestionJobStatus = (typeof IngestionJobStatus)[keyof typeof IngestionJobStatus];

export const AuditAction = {
  SCHEME_CREATED: 'SCHEME_CREATED',
  SCHEME_UPDATED: 'SCHEME_UPDATED',
  SCHEME_SUBMITTED_FOR_REVIEW: 'SCHEME_SUBMITTED_FOR_REVIEW',
  SCHEME_APPROVED: 'SCHEME_APPROVED',
  SCHEME_PUBLISHED: 'SCHEME_PUBLISHED',
  SCHEME_ARCHIVED: 'SCHEME_ARCHIVED',
  SOURCE_CREATED: 'SOURCE_CREATED',
  SOURCE_UPDATED: 'SOURCE_UPDATED',
  SOURCE_VERIFIED: 'SOURCE_VERIFIED',
  DOCUMENT_INGESTED: 'DOCUMENT_INGESTED',
  DOCUMENT_REJECTED: 'DOCUMENT_REJECTED',
  DOCUMENT_UPLOADED: 'DOCUMENT_UPLOADED',
  DOCUMENT_PROCESSING_STARTED: 'DOCUMENT_PROCESSING_STARTED',
  DOCUMENT_PROCESSING_COMPLETED: 'DOCUMENT_PROCESSING_COMPLETED',
  OCR_FAILED: 'OCR_FAILED',
  FIELDS_EXTRACTED: 'FIELDS_EXTRACTED',
  USER_VERIFICATION_COMPLETED: 'USER_VERIFICATION_COMPLETED',
  USER_REJECTED_EXTRACTION: 'USER_REJECTED_EXTRACTION',
  DOCUMENT_DELETED: 'DOCUMENT_DELETED',
  DOCUMENT_EXPIRED: 'DOCUMENT_EXPIRED',
  DOCUMENT_CONFLICT_DETECTED: 'DOCUMENT_CONFLICT_DETECTED',
  FEEDBACK_SUBMITTED: 'FEEDBACK_SUBMITTED',
  FEEDBACK_REVIEWED: 'FEEDBACK_REVIEWED',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const BenefitType = {
  FINANCIAL_ASSISTANCE: 'FINANCIAL_ASSISTANCE',
  SUBSIDY: 'SUBSIDY',
  INSURANCE: 'INSURANCE',
  PENSION: 'PENSION',
  CREDIT_LOAN: 'CREDIT_LOAN',
  SCHOLARSHIP: 'SCHOLARSHIP',
  OTHER: 'OTHER',
} as const;

export type BenefitType = (typeof BenefitType)[keyof typeof BenefitType];

export interface IUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface IAuthResponse {
  user: IUser;
  token: string;
}

export const SchemeActivityStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  CLOSED: 'CLOSED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type SchemeActivityStatus = (typeof SchemeActivityStatus)[keyof typeof SchemeActivityStatus];

export const VerificationStatus = {
  VERIFIED: 'VERIFIED',
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  UNVERIFIED: 'UNVERIFIED',
} as const;

export type VerificationStatus = (typeof VerificationStatus)[keyof typeof VerificationStatus];

export const FeedbackCategory = {
  ACCURACY: 'ACCURACY',
  ELIGIBILITY: 'ELIGIBILITY',
  DOCUMENTS: 'DOCUMENTS',
  APPLICATION: 'APPLICATION',
  BENEFITS: 'BENEFITS',
  OTHER: 'OTHER',
} as const;

export type FeedbackCategory = (typeof FeedbackCategory)[keyof typeof FeedbackCategory];

export const FeedbackReviewStatus = {
  PENDING: 'PENDING',
  REVIEWED: 'REVIEWED',
  RESOLVED: 'RESOLVED',
  DISMISSED: 'DISMISSED',
} as const;

export type FeedbackReviewStatus = (typeof FeedbackReviewStatus)[keyof typeof FeedbackReviewStatus];

export interface ISource {
  id: string;
  sourceId: string;
  name: string;
  organization: string;
  department?: string;
  state?: string;
  sourceType: SourceType;
  officialUrl: string;
  description?: string;
  language?: string;
  status: SourceStatus;
  sourceAuthority?: string;
  verificationStatus?: VerificationStatus;
  lastVerifiedAt?: string;
  officialNotificationRef?: string;
  lastCheckedAt?: string;
  lastSuccessfulFetchAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISourceProvenance {
  sourceId: string;
  sourceUrl: string;
  sourceName?: string;
  department?: string;
  notificationOrGuideline?: string;
  verificationStatus?: VerificationStatus;
  verifiedAt?: string;
  documentId?: string;
  documentTitle?: string;
  pageNumber?: number;
  section?: string;
  publicationDate?: string;
  effectiveDate?: string;
  retrievedAt: string;
  contentHash?: string;
}

export type RuleOperator =
  | 'EQUALS'
  | 'EQUAL'
  | 'NOT_EQUALS'
  | 'NOT_EQUAL'
  | 'LESS_THAN'
  | 'LESS_THAN_OR_EQUAL'
  | 'GREATER_THAN'
  | 'GREATER_THAN_OR_EQUAL'
  | 'IN'
  | 'NOT_IN'
  | 'BETWEEN'
  | 'NOT_BETWEEN'
  | 'EXISTS'
  | 'NOT_EXISTS'
  | 'CONTAINS'
  | 'NOT_CONTAINS'
  | 'MATCHES';

export type RuleLogicalOperator = 'ALL' | 'ANY' | 'NOT';

export type RuleEvaluationResult = 'PASS' | 'FAIL' | 'UNKNOWN' | 'CONFLICT';

export type EligibilityDecision =
  | 'ELIGIBLE'
  | 'NOT_ELIGIBLE'
  | 'NEEDS_MORE_INFORMATION'
  | 'INSUFFICIENT_VERIFIED_RULES'
  | 'RULE_CONFLICT';

export interface IEligibilityRuleSource {
  sourceId?: string;
  section?: string;
  pageNumber?: number;
  sourceUrl?: string;
}

export interface IEligibilityRule {
  ruleId: string;
  field: string;
  operator: RuleOperator;
  value: unknown;
  unit?: string;
  sourceReference?: string;
  explanation?: string;
  source?: IEligibilityRuleSource;
}

export interface IEligibilityRuleGroup {
  groupId: string;
  logicalOperator: RuleLogicalOperator;
  rules: (IEligibilityRule | IEligibilityRuleGroup)[];
  explanation?: string;
}

export interface IEligibilityConditionRule {
  field: string;
  operator: RuleOperator;
  value: unknown;
  unit?: string;
  ruleId?: string;
  sourceReference?: string;
  explanation?: string;
  source?: IEligibilityRuleSource;
}

export interface IStructuredEligibility {
  minAge?: number;
  maxAge?: number;
  gender?: string[];
  state?: string[];
  district?: string[];
  occupation?: string[];
  maxIncome?: number;
  landHoldingMax?: number;
  education?: string[];
  employmentStatus?: string[];
  businessType?: string[];
  farmerStatus?: boolean;
  socialCategory?: string[];
  residency?: string[];
  specialConditions?: string[];
  rules?: IEligibilityConditionRule[];
  ruleGroups?: IEligibilityRuleGroup[];
}

export interface IRuleEvaluationOutput {
  ruleId: string;
  field: string;
  operator: RuleOperator;
  expected: unknown;
  actual: unknown;
  unit?: string;
  result: RuleEvaluationResult;
  reason: string;
  missingField?: string;
  source?: IEligibilityRuleSource;
}

export interface IUserEligibilityProfile {
  state?: IProvenanceAttribute<string>;
  district?: IProvenanceAttribute<string>;
  occupation?: IProvenanceAttribute<string>;
  age?: IProvenanceAttribute<number>;
  gender?: IProvenanceAttribute<string>;
  annualIncome?: IProvenanceAttribute<number>;
  landHolding?: IProvenanceAttribute<{ value: number; unit: string }>;
  socialCategory?: IProvenanceAttribute<string>;
  employmentStatus?: IProvenanceAttribute<string>;
  farmerStatus?: IProvenanceAttribute<boolean>;
  disabilityStatus?: IProvenanceAttribute<boolean>;
  residency?: IProvenanceAttribute<string>;
  [key: string]: IProvenanceAttribute<unknown> | undefined;
}

export interface IEligibilityEvaluationResponse {
  evaluationId: string;
  status: EligibilityDecision;
  schemeId: string;
  schemeCode: string;
  schemeName: string;
  schemeVersionId: string;
  versionNumber: number;
  engineVersion: string;
  evaluatedAt: string;
  ruleResults: IRuleEvaluationOutput[];
  passedRules: string[];
  failedRules: string[];
  unknownRules: string[];
  missingInformation: string[];
  reasons: string[];
  citations: ICitation[];
  explanation?: string;
  disclaimer: string;
}

export interface IBenefitItem {
  benefitType: BenefitType;
  amount?: number;
  frequency?: string;
  unit?: string;
  description: string;
  conditions?: string[];
  sourceReference?: string;
}

export interface IRequiredDocumentItem {
  documentName: string;
  documentType?: string;
  mandatory: boolean;
  description?: string;
  acceptedFormats?: string[];
  issuingAuthority?: string;
  verificationNotes?: string;
  sourceReference?: string;
}

export interface ISchemeDetailsSection {
  introduction: string;
  whyIntroduced: string;
  objectives: string[];
  background: string;
  launchDate?: string | null;
  implementingMinistry: string;
  implementingDepartment?: string;
  classification: SchemeLevel;
  applicableGeography: string;
  targetBeneficiaries: string[];
  importantConditions: string[];
}

export interface ISchemeBenefitsDetail {
  financialBenefits?: string[];
  nonFinancialBenefits?: string[];
  paymentMethod?: string;
  duration?: string;
  limitsAndExceptions?: string[];
}

export interface ISchemeEligibilityCondition {
  criterion: string;
  requirement: string;
  notes?: string;
}

export interface ISchemeApplicationDetail {
  officialPortalUrl?: string;
  registrationProcess?: string[];
  onlineSteps?: string[];
  offlineSteps?: string[];
  verificationProcedure?: string;
  applicationTracking?: string;
  renewalInstructions?: string;
  supportChannels?: {
    helpline?: string;
    email?: string;
    grievanceUrl?: string;
  };
}

export interface ISchemeFaqItem {
  question: string;
  answer: string;
  questionHi?: string;
  answerHi?: string;
  sourceReference?: string;
}

export interface ISchemeTranslation {
  name: string;
  shortName?: string;
  description: string;
  benefitSummary: string;
  details?: Partial<ISchemeDetailsSection>;
  benefitsSummary?: string[];
  eligibilitySummary?: string[];
  applicationSteps?: string[];
  requiredDocumentsSummary?: string[];
  faqs?: { question: string; answer: string }[];
}

export interface ISchemeVersion {
  id: string;
  schemeId: string;
  versionNumber: number;
  effectiveFrom?: string;
  effectiveTo?: string;
  changeSummary?: string;
  details?: ISchemeDetailsSection;
  eligibility: IStructuredEligibility;
  eligibilityConditions?: ISchemeEligibilityCondition[];
  benefits: IBenefitItem[];
  benefitsDetail?: ISchemeBenefitsDetail;
  requiredDocuments: IRequiredDocumentItem[];
  applicationProcess: string[];
  applicationProcessDetail?: ISchemeApplicationDetail;
  faqs?: ISchemeFaqItem[];
  officialSources: ISourceProvenance[];
  lastVerifiedAt?: string;
  verificationStatus?: VerificationStatus;
  sourceSnapshot?: string;
  createdBy?: string;
  approvedBy?: string;
  createdAt: string;
  approvedAt?: string;
  status: SchemeVersionStatus;
}

export interface IScheme {
  id: string;
  schemeCode: string;
  name: string;
  shortName?: string;
  description: string;
  ministry: string;
  department?: string;
  level: SchemeLevel;
  state?: string;
  applicableGeography?: string;
  category: string;
  subCategory?: string;
  benefitSummary: string;
  status: SchemeStatus;
  schemeActivityStatus?: SchemeActivityStatus;
  verificationStatus?: VerificationStatus;
  lastVerifiedAt?: string;
  languages: string[];
  translations?: {
    hi?: ISchemeTranslation;
  };
  officialSourceIds: string[];
  currentVersionId?: string;
  currentVersion?: ISchemeVersion;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface ISchemeFeedback {
  id: string;
  schemeId: string;
  schemeCode: string;
  userId: string;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  reviewStatus: FeedbackReviewStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISchemeDocument {
  id: string;
  schemeId?: string;
  sourceId: string;
  title: string;
  documentType: DocumentType;
  officialUrl: string;
  localReference?: string;
  mimeType: string;
  fileSize: number;
  contentHash: string;
  publicationDate?: string;
  retrievedAt: string;
  language: string;
  extractedText: string;
  extractionStatus: string;
  processingStatus: ProcessingStatus;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IIngestionJobError {
  itemIndex?: number;
  sourceId?: string;
  code: string;
  message: string;
}

export interface IIngestionJob {
  id: string;
  jobId: string;
  sourceId?: string;
  type: IngestionJobType;
  status: IngestionJobStatus;
  startedAt: string;
  completedAt?: string;
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsSkipped: number;
  errors: IIngestionJobError[];
  createdAt: string;
  updatedAt: string;
}

export interface IAuditLog {
  id: string;
  userId: string;
  userEmail?: string;
  role: UserRole;
  action: AuditAction;
  entityType: 'SCHEME' | 'SCHEME_VERSION' | 'SOURCE' | 'DOCUMENT' | 'INGESTION_JOB' | 'CITIZEN_DOCUMENT' | 'SCHEME_FEEDBACK';
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  timestamp: string;
  ipAddress?: string;
  requestId?: string;
}

export interface IApiResponse<T = unknown> {
  success: boolean;
  service?: string;
  status?: string;
  data?: T;
  error?: IApiErrorDetails;
  message?: string;
}

export interface IApiErrorDetails {
  code: string;
  message: string;
  details?: unknown[];
}

export interface IHealthStatus {
  success: boolean;
  service: string;
  status: string;
  timestamp?: string;
  uptime?: number;
}

// ============================================================
// Phase 3 — AI Search, Citations & RAG Intelligence Layer Types
// ============================================================

export type AttributeProvenance = 'USER_STATED' | 'SYSTEM_DERIVED' | 'UNKNOWN' | 'DOCUMENT_EXTRACTED';

export interface IProvenanceAttribute<T> {
  value: T | null;
  provenance: AttributeProvenance;
  raw?: string;
}

export interface IExtractedProfile {
  state?: IProvenanceAttribute<string>;
  district?: IProvenanceAttribute<string>;
  occupation?: IProvenanceAttribute<string>;
  age?: IProvenanceAttribute<number>;
  gender?: IProvenanceAttribute<string>;
  annualIncome?: IProvenanceAttribute<number>;
  landHolding?: IProvenanceAttribute<{ value: number; unit: string }>;
  socialCategory?: IProvenanceAttribute<string>;
  employmentStatus?: IProvenanceAttribute<string>;
  farmerStatus?: IProvenanceAttribute<boolean>;
  disabilityStatus?: IProvenanceAttribute<boolean>;
}

export interface IQueryUnderstanding {
  intent: string;
  language: string;
  normalizedQuery: string;
  profile: IExtractedProfile;
  missingInformation: string[];
  confidence: Record<string, number>;
}

export interface ICitation {
  citationId: string;
  schemeId: string;
  schemeName: string;
  sourceId: string;
  sourceUrl: string;
  section: string;
  pageNumber?: number;
  evidenceText: string;
}

export interface ISchemeSearchResult {
  schemeId: string;
  schemeCode: string;
  schemeName: string;
  shortName?: string;
  ministry: string;
  category: string;
  level: SchemeLevel;
  state?: string;
  summary: string;
  relevanceScore: number;
  matchedCriteria?: string[];
  officialUrl: string;
  citations: ICitation[];
}

export interface IGroundingInfo {
  grounded: boolean;
  level: 'grounded' | 'partially_grounded' | 'insufficient_evidence';
  evidenceCount: number;
  confidenceNotes?: string;
}

export interface IAIQueryResponse {
  answer: string;
  queryUnderstanding: IQueryUnderstanding;
  matchedSchemes: ISchemeSearchResult[];
  citations: ICitation[];
  missingInformation: string[];
  grounding: IGroundingInfo;
  disclaimer: string;
}

export interface IAISearchResponse {
  query: string;
  queryUnderstanding: IQueryUnderstanding;
  results: ISchemeSearchResult[];
  totalResults: number;
}

// ============================================================
// Phase 5 — Document Intelligence, OCR & Extraction Types
// ============================================================

export const CitizenDocumentType = {
  IDENTITY_DOCUMENT: 'IDENTITY_DOCUMENT',
  INCOME_CERTIFICATE: 'INCOME_CERTIFICATE',
  LAND_RECORD: 'LAND_RECORD',
  FARMER_CERTIFICATE: 'FARMER_CERTIFICATE',
  CASTE_CERTIFICATE: 'CASTE_CERTIFICATE',
  RESIDENCE_CERTIFICATE: 'RESIDENCE_CERTIFICATE',
  AGE_PROOF: 'AGE_PROOF',
  BANK_DOCUMENT: 'BANK_DOCUMENT',
  OTHER: 'OTHER',
} as const;

export type CitizenDocumentType = (typeof CitizenDocumentType)[keyof typeof CitizenDocumentType];

export const CitizenDocumentStatus = {
  UPLOADED: 'UPLOADED',
  VALIDATING: 'VALIDATING',
  PROCESSING: 'PROCESSING',
  OCR_COMPLETED: 'OCR_COMPLETED',
  FIELDS_EXTRACTED: 'FIELDS_EXTRACTED',
  AWAITING_USER_VERIFICATION: 'AWAITING_USER_VERIFICATION',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
  FAILED: 'FAILED',
  EXPIRED: 'EXPIRED',
  DELETED: 'DELETED',
} as const;

export type CitizenDocumentStatus = (typeof CitizenDocumentStatus)[keyof typeof CitizenDocumentStatus];

export type ExtractedFieldProvenance = 'USER_STATED' | 'DOCUMENT_EXTRACTED' | 'SYSTEM_DERIVED' | 'UNKNOWN';

export interface IExtractedField {
  field: string;
  value: unknown;
  rawValue?: string;
  unit?: string;
  confidence: number;
  provenance: ExtractedFieldProvenance;
  source?: string;
  verifiedByUser: boolean;
  userEditedValue?: unknown;
  isAmbiguous?: boolean;
}

export interface IOcrPage {
  pageNumber: number;
  text: string;
  confidence: number;
}

export interface IOcrResult {
  text: string;
  pages: IOcrPage[];
  confidence: number;
  language: string;
  provider: string;
  processingTimeMs: number;
}

export interface IDocumentClassification {
  documentType: CitizenDocumentType;
  confidence: number;
  detectedLanguage: string;
  reason?: string;
  extractedTextAvailability: boolean;
}

export interface IDocumentRecord {
  id: string;
  ownerUserId: string;
  documentType: CitizenDocumentType;
  status: CitizenDocumentStatus;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  fileHash: string;
  storageReference?: string;
  language?: string;
  pageCount?: number;
  ocrProvider?: string;
  ocrConfidence?: number;
  classificationConfidence?: number;
  extractedFields?: Record<string, IExtractedField>;
  verifiedProfile?: Record<string, unknown>;
  failureReason?: string;
  createdAt: string;
  processedAt?: string;
  verifiedAt?: string;
  expiresAt?: string;
  deletedAt?: string;
}

export interface IDocumentConflict {
  conflictType: 'PROFILE_CONFLICT' | 'DOCUMENT_CONFLICT';
  field: string;
  userValue?: unknown;
  documentValue?: unknown;
  documentAValue?: unknown;
  documentBValue?: unknown;
  message: string;
  resolved: boolean;
}

// ==========================================
// Phase 3: ML Recommendations, Semantic Search & Ranking Architecture
// ==========================================

export type RecommendationRelevanceStatus =
  | 'Likely Relevant'
  | 'Requires More Information'
  | 'Eligibility Not Established';

export type AuthoritativeEligibilitySummaryStatus =
  | 'Eligible'
  | 'Potentially Eligible'
  | 'Not Eligible'
  | 'Insufficient Information';

export interface IRecommendationProfileInput {
  age?: number;
  state?: string;
  district?: string;
  annualIncome?: number;
  occupation?: string;
  education?: string;
  gender?: string;
  socialCategory?: string;
  familyInfo?: string;
  farmerStatus?: boolean;
  disabilityStatus?: boolean;
  bplStatus?: boolean;
  needs?: string;
  categoryFilter?: string;
  consentSensitiveFields?: boolean;
  minScoreThreshold?: number;
  limit?: number;
}

export interface IMatchedSchemeRecommendation {
  schemeId: string;
  schemeCode: string;
  schemeName: string;
  ministry: string;
  category: string;
  level: SchemeLevel | string;
  state?: string;
  relevanceScore: number;
  relevanceStatus: RecommendationRelevanceStatus;
  explanation: string;
  matchedConditions: string[];
  unmatchedConditions: string[];
  missingProfileFields: string[];
  officialUrl: string;
  citations: ICitation[];
  authoritativeEligibility?: {
    status: AuthoritativeEligibilitySummaryStatus;
    rawDecision: EligibilityDecision;
    reasons: string[];
    missingFields: string[];
  };
}

export interface IRecommendationResponse {
  modelVersion: string;
  modelBackend: string;
  thresholdApplied: number;
  totalEvaluated: number;
  recommendations: IMatchedSchemeRecommendation[];
  disclaimer: string;
  fallbackUsed: boolean;
}

export interface ISemanticSearchResult {
  schemeId: string;
  schemeCode: string;
  schemeName: string;
  ministry: string;
  category: string;
  level: SchemeLevel | string;
  state?: string;
  summary: string;
  similarityScore: number;
  officialUrl: string;
  matchedSnippet?: string;
  citations: ICitation[];
}

export interface ISemanticSearchResponse {
  query: string;
  detectedLanguage: 'en' | 'hi' | 'hinglish';
  expandedQuery?: string;
  modelName: string;
  indexBackend: string;
  fallbackUsed: boolean;
  totalResults: number;
  results: ISemanticSearchResult[];
  latencyMs?: number;
}

export const InteractionEventType = {
  CLICK: 'CLICK',
  BOOKMARK: 'BOOKMARK',
  SEARCH_IMPRESSION: 'SEARCH_IMPRESSION',
  HELPFUL_VOTE: 'HELPFUL_VOTE',
  NOT_HELPFUL_VOTE: 'NOT_HELPFUL_VOTE',
  APPLICATION_INTENT: 'APPLICATION_INTENT',
} as const;

export type InteractionEventType = (typeof InteractionEventType)[keyof typeof InteractionEventType];

export interface IInteractionEventInput {
  schemeCode: string;
  eventType: InteractionEventType;
  consentGranted: boolean;
  language?: 'en' | 'hi' | 'hinglish';
  queryContext?: string;
  rankPosition?: number;
}

export interface IFeedbackRankingStatus {
  modelName: string;
  modelVersion: string;
  isTrained: boolean;
  fallbackActive: boolean;
  fallbackTarget: string;
  retentionDays: number;
  piiExcluded: boolean;
  consentRequired: boolean;
  offlineMetricsSpec: string[];
  notes: string;
}


