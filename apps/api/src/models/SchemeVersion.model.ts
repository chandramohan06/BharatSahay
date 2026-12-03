import { Schema, model, Document, Types } from 'mongoose';
import {
  SchemeVersionStatus,
  SchemeLevel,
  VerificationStatus,
  IStructuredEligibility,
  IBenefitItem,
  IRequiredDocumentItem,
  ISourceProvenance,
  ISchemeDetailsSection,
  ISchemeBenefitsDetail,
  ISchemeEligibilityCondition,
  ISchemeApplicationDetail,
  ISchemeFaqItem,
} from '@bharatsahay/shared';

export interface ISchemeVersionDocument extends Document {
  schemeId: Types.ObjectId;
  versionNumber: number;
  effectiveFrom?: Date;
  effectiveTo?: Date;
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
  lastVerifiedAt?: Date;
  verificationStatus?: VerificationStatus;
  sourceSnapshot?: string;
  createdBy?: Types.ObjectId;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  status: SchemeVersionStatus;
  createdAt: Date;
  updatedAt: Date;
}

const EligibilityRuleSourceSchema = new Schema(
  {
    sourceId: String,
    section: String,
    pageNumber: Number,
    sourceUrl: String,
  },
  { _id: false }
);

const EligibilityConditionRuleSchema = new Schema(
  {
    ruleId: String,
    field: { type: String, required: true },
    operator: {
      type: String,
      enum: [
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
      ],
      required: true,
    },
    value: { type: Schema.Types.Mixed, required: true },
    unit: String,
    sourceReference: String,
    explanation: String,
    source: EligibilityRuleSourceSchema,
  },
  { _id: false }
);

const EligibilityRuleGroupSchema = new Schema(
  {
    groupId: { type: String, required: true },
    logicalOperator: { type: String, enum: ['ALL', 'ANY', 'NOT'], required: true },
    rules: [Schema.Types.Mixed],
    explanation: String,
  },
  { _id: false }
);

const StructuredEligibilitySchema = new Schema(
  {
    minAge: Number,
    maxAge: Number,
    gender: [String],
    state: [String],
    district: [String],
    occupation: [String],
    maxIncome: Number,
    landHoldingMax: Number,
    education: [String],
    employmentStatus: [String],
    businessType: [String],
    farmerStatus: Boolean,
    socialCategory: [String],
    residency: [String],
    specialConditions: [String],
    rules: [EligibilityConditionRuleSchema],
    ruleGroups: [EligibilityRuleGroupSchema],
  },
  { _id: false }
);

const BenefitItemSchema = new Schema(
  {
    benefitType: { type: String, required: true },
    amount: Number,
    frequency: String,
    unit: String,
    description: { type: String, required: true },
    conditions: [String],
    sourceReference: String,
  },
  { _id: false }
);

const RequiredDocumentItemSchema = new Schema(
  {
    documentName: { type: String, required: true },
    documentType: String,
    mandatory: { type: Boolean, default: true },
    description: String,
    acceptedFormats: [String],
    issuingAuthority: String,
    verificationNotes: String,
    sourceReference: String,
  },
  { _id: false }
);

const SourceProvenanceSchema = new Schema(
  {
    sourceId: { type: String, required: true },
    sourceUrl: { type: String, required: true },
    sourceName: String,
    department: String,
    notificationOrGuideline: String,
    verificationStatus: {
      type: String,
      enum: Object.values(VerificationStatus),
    },
    verifiedAt: String,
    documentId: String,
    documentTitle: String,
    pageNumber: Number,
    section: String,
    publicationDate: String,
    effectiveDate: String,
    retrievedAt: { type: String, required: true },
    contentHash: String,
  },
  { _id: false }
);

const SchemeDetailsSectionSchema = new Schema(
  {
    introduction: String,
    whyIntroduced: String,
    objectives: [String],
    background: String,
    launchDate: String,
    implementingMinistry: String,
    implementingDepartment: String,
    classification: {
      type: String,
      enum: Object.values(SchemeLevel),
    },
    applicableGeography: String,
    targetBeneficiaries: [String],
    importantConditions: [String],
  },
  { _id: false }
);

const SchemeBenefitsDetailSchema = new Schema(
  {
    financialBenefits: [String],
    nonFinancialBenefits: [String],
    paymentMethod: String,
    duration: String,
    limitsAndExceptions: [String],
  },
  { _id: false }
);

const SchemeEligibilityConditionSchema = new Schema(
  {
    criterion: String,
    requirement: String,
    notes: String,
  },
  { _id: false }
);

const SchemeApplicationDetailSchema = new Schema(
  {
    officialPortalUrl: String,
    registrationProcess: [String],
    onlineSteps: [String],
    offlineSteps: [String],
    verificationProcedure: String,
    applicationTracking: String,
    renewalInstructions: String,
    supportChannels: {
      helpline: String,
      email: String,
      grievanceUrl: String,
    },
  },
  { _id: false }
);

const SchemeFaqItemSchema = new Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    questionHi: String,
    answerHi: String,
    sourceReference: String,
  },
  { _id: false }
);

const SchemeVersionSchema = new Schema<ISchemeVersionDocument>(
  {
    schemeId: {
      type: Schema.Types.ObjectId,
      ref: 'Scheme',
      required: true,
      index: true,
    },
    versionNumber: {
      type: Number,
      required: true,
    },
    effectiveFrom: Date,
    effectiveTo: Date,
    changeSummary: String,
    details: SchemeDetailsSectionSchema,
    eligibility: {
      type: StructuredEligibilitySchema,
      default: {},
    },
    eligibilityConditions: [SchemeEligibilityConditionSchema],
    benefits: [BenefitItemSchema],
    benefitsDetail: SchemeBenefitsDetailSchema,
    requiredDocuments: [RequiredDocumentItemSchema],
    applicationProcess: [String],
    applicationProcessDetail: SchemeApplicationDetailSchema,
    faqs: [SchemeFaqItemSchema],
    officialSources: {
      type: [SourceProvenanceSchema],
      validate: [
        (val: unknown[]) => val.length > 0,
        'Scheme version must have at least one verified official source provenance',
      ],
    },
    lastVerifiedAt: Date,
    verificationStatus: {
      type: String,
      enum: Object.values(VerificationStatus),
    },
    sourceSnapshot: String,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    status: {
      type: String,
      enum: Object.values(SchemeVersionStatus),
      default: SchemeVersionStatus.DRAFT,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

SchemeVersionSchema.index({ schemeId: 1, versionNumber: 1 }, { unique: true });

export const SchemeVersionModel = model<ISchemeVersionDocument>('SchemeVersion', SchemeVersionSchema, 'scheme_versions');
