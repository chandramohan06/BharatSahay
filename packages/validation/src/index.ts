import { z } from 'zod';
import {
  UserRole,
  SourceType,
  SourceStatus,
  SchemeLevel,
  SchemeStatus,
  SchemeVersionStatus,
  IngestionJobType,
  BenefitType,
  SchemeActivityStatus,
  VerificationStatus,
  FeedbackCategory,
  FeedbackReviewStatus,
} from '@bharatsahay/shared';

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters long').max(100),
  email: z.string().email('Please provide a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  role: z.enum([UserRole.CITIZEN]).optional().default(UserRole.CITIZEN),
});

export const loginSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.string().transform(Number).default('5000'),
    API_BASE_URL: z.string().url().default('http://localhost:5000'),
    AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters long'),
    JWT_EXPIRES_IN: z.string().default('7d'),
    ALLOWED_ORIGINS: z.string().default('http://localhost:3000,http://localhost:5173'),
    ADMIN_EMAIL: z.string().email().optional().default('admin@example.com'),
    ADMIN_PASSWORD: z.string().min(8).optional(),
    LLM_PROVIDER: z.string().optional().default('mock'),
    LLM_API_KEY: z.string().optional().default(''),
    LLM_MODEL: z.string().optional().default('gemini-1.5-flash'),
    EMBEDDING_MODEL: z.string().optional().default('sentence-transformers/all-MiniLM-L6-v2'),
    VECTOR_STORE: z.string().optional().default('memory'),
    AI_REQUEST_TIMEOUT_MS: z.string().transform(Number).optional().default('15000'),
    DOCUMENT_MAX_SIZE_MB: z.string().transform(Number).optional().default('10'),
    DOCUMENT_RETENTION_DAYS: z.string().transform(Number).optional().default('7'),
    OCR_PROVIDER: z.string().optional().default('mock'),
    OCR_LOW_CONFIDENCE_THRESHOLD: z.string().transform(Number).optional().default('0.70'),
    DOCUMENT_UPLOAD_RATE_LIMIT: z.string().transform(Number).optional().default('20'),
    DOCUMENT_PROCESS_RATE_LIMIT: z.string().transform(Number).optional().default('30'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      const insecureSecrets = [
        'dev_jwt_secret_key_must_be_at_least_32_characters_long',
        'your_jwt_secret_key_must_be_at_least_32_characters_long',
        'dev_jwt_secret_change_in_production_32_chars',
      ];
      if (data.JWT_SECRET.length < 32 || insecureSecrets.includes(data.JWT_SECRET)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_SECRET'],
          message: 'In production, JWT_SECRET must be a strong secret of at least 32 characters',
        });
      }
      if (/^mongodb(\+srv)?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(data.MONGODB_URI)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MONGODB_URI'],
          message: 'In production, MONGODB_URI must not point to localhost or 127.0.0.1',
        });
      }
    }
  });

// Source Validation Schemas
export const createSourceSchema = z.object({
  name: z.string().min(2, 'Source name must be at least 2 characters').max(150),
  organization: z.string().min(2, 'Organization is required').max(150),
  department: z.string().max(150).optional(),
  state: z.string().max(100).optional(),
  sourceType: z.nativeEnum(SourceType),
  officialUrl: z.string().url('Must be a valid URL'),
  description: z.string().max(1000).optional(),
  language: z.string().default('en'),
  status: z.nativeEnum(SourceStatus).optional().default(SourceStatus.DRAFT),
});

export const updateSourceSchema = createSourceSchema.partial();

// Eligibility Rule & Structure Schemas
export const eligibilityConditionRuleSchema = z.object({
  field: z.string().min(1),
  operator: z.enum(['EQUAL', 'NOT_EQUAL', 'GREATER_THAN', 'GREATER_THAN_OR_EQUAL', 'LESS_THAN', 'LESS_THAN_OR_EQUAL', 'IN', 'CONTAINS']),
  value: z.unknown(),
  unit: z.string().optional(),
});

export const structuredEligibilitySchema = z.object({
  minAge: z.number().min(0).max(120).optional(),
  maxAge: z.number().min(0).max(120).optional(),
  gender: z.array(z.string()).optional(),
  state: z.array(z.string()).optional(),
  district: z.array(z.string()).optional(),
  occupation: z.array(z.string()).optional(),
  maxIncome: z.number().min(0).optional(),
  landHoldingMax: z.number().min(0).optional(),
  education: z.array(z.string()).optional(),
  employmentStatus: z.array(z.string()).optional(),
  businessType: z.array(z.string()).optional(),
  farmerStatus: z.boolean().optional(),
  socialCategory: z.array(z.string()).optional(),
  residency: z.array(z.string()).optional(),
  specialConditions: z.array(z.string()).optional(),
  rules: z.array(eligibilityConditionRuleSchema).optional(),
}).default({});

// Benefit Item Schema
export const benefitItemSchema = z.object({
  benefitType: z.nativeEnum(BenefitType),
  amount: z.number().optional(),
  frequency: z.string().optional(),
  unit: z.string().optional(),
  description: z.string().min(2, 'Benefit description is required'),
  conditions: z.array(z.string()).optional(),
  sourceReference: z.string().optional(),
});

// Required Document Schema
export const requiredDocumentItemSchema = z.object({
  documentName: z.string().min(2, 'Document name is required'),
  documentType: z.string().optional(),
  mandatory: z.boolean().default(true),
  description: z.string().optional(),
  acceptedFormats: z.array(z.string()).optional(),
  issuingAuthority: z.string().optional(),
  verificationNotes: z.string().optional(),
  sourceReference: z.string().optional(),
});

// Source Provenance Schema
export const sourceProvenanceSchema = z.object({
  sourceId: z.string().min(1, 'Source ID is required'),
  sourceUrl: z.string().url('Source URL must be valid'),
  sourceName: z.string().optional(),
  department: z.string().optional(),
  notificationOrGuideline: z.string().optional(),
  verificationStatus: z.nativeEnum(VerificationStatus).optional(),
  verifiedAt: z.string().optional(),
  documentId: z.string().optional(),
  documentTitle: z.string().optional(),
  pageNumber: z.number().optional(),
  section: z.string().optional(),
  publicationDate: z.string().optional(),
  effectiveDate: z.string().optional(),
  retrievedAt: z.string().optional().default(() => new Date().toISOString()),
  contentHash: z.string().optional(),
});

// Phase 2 Structured Content Schemas
export const schemeDetailsSectionSchema = z.object({
  introduction: z.string().min(20),
  whyIntroduced: z.string().min(10),
  objectives: z.array(z.string()).min(1),
  background: z.string().min(10),
  launchDate: z.string().nullable().optional(),
  implementingMinistry: z.string().min(2),
  implementingDepartment: z.string().optional(),
  classification: z.nativeEnum(SchemeLevel),
  applicableGeography: z.string().min(2),
  targetBeneficiaries: z.array(z.string()).min(1),
  importantConditions: z.array(z.string()).default([]),
});

export const schemeBenefitsDetailSchema = z.object({
  financialBenefits: z.array(z.string()).optional(),
  nonFinancialBenefits: z.array(z.string()).optional(),
  paymentMethod: z.string().optional(),
  duration: z.string().optional(),
  limitsAndExceptions: z.array(z.string()).optional(),
});

export const schemeEligibilityConditionSchema = z.object({
  criterion: z.string().min(2),
  requirement: z.string().min(2),
  notes: z.string().optional(),
});

export const schemeApplicationDetailSchema = z.object({
  officialPortalUrl: z.string().url().optional(),
  registrationProcess: z.array(z.string()).optional(),
  onlineSteps: z.array(z.string()).optional(),
  offlineSteps: z.array(z.string()).optional(),
  verificationProcedure: z.string().optional(),
  applicationTracking: z.string().optional(),
  renewalInstructions: z.string().optional(),
  supportChannels: z
    .object({
      helpline: z.string().optional(),
      email: z.string().optional(),
      grievanceUrl: z.string().optional(),
    })
    .optional(),
});

export const schemeFaqItemSchema = z.object({
  question: z.string().min(5),
  answer: z.string().min(10),
  questionHi: z.string().optional(),
  answerHi: z.string().optional(),
  sourceReference: z.string().optional(),
});

export const schemeTranslationSchema = z.object({
  name: z.string().min(2),
  shortName: z.string().optional(),
  description: z.string().min(10),
  benefitSummary: z.string().min(5),
  details: schemeDetailsSectionSchema.partial().optional(),
  benefitsSummary: z.array(z.string()).optional(),
  eligibilitySummary: z.array(z.string()).optional(),
  applicationSteps: z.array(z.string()).optional(),
  requiredDocumentsSummary: z.array(z.string()).optional(),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
});

// Scheme Version Schemas
export const createSchemeVersionSchema = z.object({
  schemeId: z.string().min(1, 'Scheme ID is required'),
  versionNumber: z.number().int().min(1).optional(),
  effectiveFrom: z.string().optional(),
  effectiveTo: z.string().optional(),
  changeSummary: z.string().optional(),
  details: schemeDetailsSectionSchema.optional(),
  eligibility: structuredEligibilitySchema,
  eligibilityConditions: z.array(schemeEligibilityConditionSchema).optional(),
  benefits: z.array(benefitItemSchema).default([]),
  benefitsDetail: schemeBenefitsDetailSchema.optional(),
  requiredDocuments: z.array(requiredDocumentItemSchema).default([]),
  applicationProcess: z.array(z.string()).default([]),
  applicationProcessDetail: schemeApplicationDetailSchema.optional(),
  faqs: z.array(schemeFaqItemSchema).optional(),
  officialSources: z.array(sourceProvenanceSchema).min(1, 'At least one official source reference is required'),
  lastVerifiedAt: z.string().optional(),
  verificationStatus: z.nativeEnum(VerificationStatus).optional(),
  sourceSnapshot: z.string().optional(),
});

export const updateSchemeVersionSchema = createSchemeVersionSchema.partial();

// Scheme Validation Schemas
export const createSchemeSchema = z.object({
  schemeCode: z
    .string()
    .min(3, 'Scheme code must be at least 3 characters')
    .max(64)
    .regex(/^[A-Z0-9_-]+$/, 'Scheme code must contain uppercase letters, numbers, hyphens, or underscores'),
  name: z.string().min(3, 'Scheme name is required').max(200),
  shortName: z.string().max(80).optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(4000),
  ministry: z.string().min(2, 'Ministry is required').max(200),
  department: z.string().max(200).optional(),
  level: z.nativeEnum(SchemeLevel),
  state: z.string().max(100).optional(),
  applicableGeography: z.string().max(200).optional(),
  category: z.string().min(2, 'Category is required').max(100),
  subCategory: z.string().max(100).optional(),
  benefitSummary: z.string().min(5, 'Benefit summary is required').max(1000),
  status: z.nativeEnum(SchemeStatus).optional().default(SchemeStatus.DRAFT),
  schemeActivityStatus: z.nativeEnum(SchemeActivityStatus).optional().default(SchemeActivityStatus.ACTIVE),
  verificationStatus: z.nativeEnum(VerificationStatus).optional().default(VerificationStatus.VERIFIED),
  lastVerifiedAt: z.string().optional(),
  languages: z.array(z.string()).default(['en']),
  translations: z.object({ hi: schemeTranslationSchema.optional() }).optional(),
  officialSourceIds: z.array(z.string()).default([]),
});

export const updateSchemeSchema = createSchemeSchema.partial();

// Ingestion Payload Schema
export const ingestDocumentSchema = z.object({
  sourceId: z.string().min(1, 'Source ID is required'),
  schemeId: z.string().optional(),
  title: z.string().min(2, 'Document title is required'),
  officialUrl: z.string().url('Must be a valid official URL'),
  rawContent: z.string().min(1, 'Document raw text content is required'),
  mimeType: z.string().optional().default('text/plain'),
  language: z.string().optional().default('en'),
  publicationDate: z.string().optional(),
});

export const createIngestionJobSchema = z.object({
  sourceId: z.string().optional(),
  type: z.nativeEnum(IngestionJobType),
});

// Query Filtering Schema
export const schemeQuerySchema = z.object({
  state: z.string().optional(),
  category: z.string().optional(),
  level: z.nativeEnum(SchemeLevel).optional(),
  status: z.nativeEnum(SchemeStatus).optional(),
  language: z.string().optional(),
  search: z.string().optional(),
  page: z.string().transform(Number).pipe(z.number().int().min(1)).optional().default('1'),
  limit: z.string().transform(Number).pipe(z.number().int().min(1).max(100)).optional().default('20'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type EnvInput = z.infer<typeof envSchema>;
export type CreateSourceInput = z.infer<typeof createSourceSchema>;
export type UpdateSourceInput = z.infer<typeof updateSourceSchema>;
export type CreateSchemeInput = z.infer<typeof createSchemeSchema>;
export type UpdateSchemeInput = z.infer<typeof updateSchemeSchema>;
export type CreateSchemeVersionInput = z.infer<typeof createSchemeVersionSchema>;
export type IngestDocumentInput = z.infer<typeof ingestDocumentSchema>;
export type CreateIngestionJobInput = z.infer<typeof createIngestionJobSchema>;
export type SchemeQueryInput = z.infer<typeof schemeQuerySchema>;

// Phase 3 AI Search & Query Validation Schemas
export const aiSearchSchema = z.object({
  query: z.string().min(2, 'Search query must be at least 2 characters').max(500),
  state: z.string().optional(),
  category: z.string().optional(),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

export const aiQuerySchema = z.object({
  query: z.string().min(3, 'Query must be at least 3 characters long').max(1000, 'Query exceeds maximum limit of 1000 characters'),
  language: z.enum(['en', 'hi', 'hinglish', 'auto']).optional().default('auto'),
  conversationId: z.string().optional(),
});

export type AISearchInput = z.infer<typeof aiSearchSchema>;
export type AIQueryInput = z.infer<typeof aiQuerySchema>;

// Phase 4 Eligibility Engine Validation Schemas
export const evaluateEligibilitySchema = z.object({
  schemeId: z.string().min(1, 'schemeId is required'),
  schemeVersionId: z.string().optional(),
  profile: z.record(z.any()).refine((p) => p && typeof p === 'object' && Object.keys(p).length > 0, {
    message: 'Profile attributes must contain at least one attribute',
  }),
});

export const checkEligibilityNaturalLanguageSchema = z.object({
  query: z.string().min(3, 'Query must be at least 3 characters long').max(1000, 'Query exceeds maximum limit of 1000 characters'),
  schemeId: z.string().optional(),
  language: z.enum(['en', 'hi', 'hinglish', 'auto']).optional().default('auto'),
  conversationId: z.string().optional(),
});

export const createEligibilityRuleSchema = z.object({
  ruleId: z.string().optional(),
  field: z.string().min(1, 'field is required'),
  operator: z.enum([
    'EQUALS',
    'EQUAL',
    'NOT_EQUALS',
    'NOT_EQUAL',
    'LESS_THAN',
    'LESS_THAN_OR_EQUAL',
    'GREATER_THAN',
    'GREATER_THAN_OR_EQUAL',
    'IN',
    'NOT_IN',
    'BETWEEN',
    'NOT_BETWEEN',
    'EXISTS',
    'NOT_EXISTS',
    'CONTAINS',
    'NOT_CONTAINS',
    'MATCHES',
  ]),
  value: z.any(),
  unit: z.string().optional(),
  sourceReference: z.string().optional(),
  explanation: z.string().optional(),
});

export type EvaluateEligibilityInput = z.infer<typeof evaluateEligibilitySchema>;
export type CheckEligibilityNaturalLanguageInput = z.infer<typeof checkEligibilityNaturalLanguageSchema>;
export type CreateEligibilityRuleInput = z.infer<typeof createEligibilityRuleSchema>;

// Phase 5 Document Intelligence Validation Schemas
export const verifyDocumentFieldsSchema = z.object({
  fields: z
    .record(
      z.object({
        confirmed: z.boolean(),
        userEditedValue: z.any().optional(),
      })
    )
    .refine((f) => f && Object.keys(f).length > 0, {
      message: 'At least one field must be provided for verification',
    }),
});

export const rejectDocumentSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const documentQuerySchema = z.object({
  status: z.string().optional(),
  documentType: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional().default(20),
  page: z.number().int().min(1).optional().default(1),
});

export const classifyDocumentSchema = z.object({
  text: z.string().min(1, 'Text is required for classification'),
});

export type VerifyDocumentFieldsInput = z.infer<typeof verifyDocumentFieldsSchema>;
export type RejectDocumentInput = z.infer<typeof rejectDocumentSchema>;
export type DocumentQueryInput = z.infer<typeof documentQuerySchema>;
export type ClassifyDocumentInput = z.infer<typeof classifyDocumentSchema>;

// Phase 2 Scheme Feedback Validation Schemas
export const createSchemeFeedbackSchema = z.object({
  rating: z.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  category: z.nativeEnum(FeedbackCategory),
  comment: z.string().trim().min(5, 'Please provide at least 5 characters of feedback').max(2000),
});

export const updateFeedbackReviewSchema = z.object({
  reviewStatus: z.nativeEnum(FeedbackReviewStatus),
  adminNotes: z.string().trim().max(1000).optional(),
});

export type CreateSchemeFeedbackInput = z.infer<typeof createSchemeFeedbackSchema>;
export type UpdateFeedbackReviewInput = z.infer<typeof updateFeedbackReviewSchema>;

// Phase 3 ML Recommendations, Multilingual Semantic Search & Interaction Event Schemas
export const recommendationRequestSchema = z.object({
  age: z.number().int().min(0).max(120).optional(),
  state: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  annualIncome: z.number().min(0).max(100000000).optional(),
  occupation: z.string().trim().max(120).optional(),
  education: z.string().trim().max(120).optional(),
  gender: z.string().trim().max(40).optional(),
  socialCategory: z.string().trim().max(40).optional(),
  familyInfo: z.string().trim().max(300).optional(),
  farmerStatus: z.boolean().optional(),
  disabilityStatus: z.boolean().optional(),
  bplStatus: z.boolean().optional(),
  needs: z.string().trim().max(500).optional(),
  categoryFilter: z.string().trim().max(100).optional(),
  consentSensitiveFields: z.boolean().optional().default(false),
  minScoreThreshold: z.number().min(0).max(1).optional().default(0.15),
  limit: z.number().int().min(1).max(30).optional().default(10),
});

export const semanticSearchSchema = z.object({
  query: z.string().trim().min(2, 'Search query must be at least 2 characters').max(500),
  state: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  minSimilarity: z.number().min(0).max(1).optional().default(0.08),
  limit: z.number().int().min(1).max(30).optional().default(12),
});

export const interactionEventSchema = z.object({
  schemeCode: z.string().trim().min(3).max(64),
  eventType: z.enum([
    'CLICK',
    'BOOKMARK',
    'SEARCH_IMPRESSION',
    'HELPFUL_VOTE',
    'NOT_HELPFUL_VOTE',
    'APPLICATION_INTENT',
  ]),
  consentGranted: z.boolean().refine((v) => v === true, {
    message: 'Explicit user consent is required to log interaction signals',
  }),
  language: z.enum(['en', 'hi', 'hinglish']).optional().default('en'),
  queryContext: z.string().trim().max(160).optional(),
  rankPosition: z.number().int().min(1).max(100).optional(),
});

export type RecommendationRequestInput = z.infer<typeof recommendationRequestSchema>;
export type SemanticSearchInput = z.infer<typeof semanticSearchSchema>;
export type InteractionEventInput = z.infer<typeof interactionEventSchema>;




