import {
  BenefitType,
  IBenefitItem,
  IRequiredDocumentItem,
  ISchemeEligibilityCondition,
  ISchemeFaqItem,
  IStructuredEligibility,
  Phase2SchemeInput,
  SchemeActivityStatus,
  SchemeLevel,
  VerificationStatus,
} from '../types';

export interface CompactSchemeSeed {
  schemeCode: string;
  name: string;
  shortName?: string;
  sectorBucket: Phase2SchemeInput['sectorBucket'];
  ministry: string;
  department?: string;
  level: SchemeLevel;
  state?: string;
  applicableGeography?: string;
  category: string;
  subCategory?: string;
  launchDate?: string | null;
  sourceId: string;
  sourceUrl: string;
  sourceName: string;
  sourceAuthority: string;
  notificationOrGuideline?: string;
  description: string;
  introduction: string;
  whyIntroduced: string;
  objectives: string[];
  background: string;
  targetBeneficiaries: string[];
  importantConditions: string[];
  benefitSummary: string;
  benefits: IBenefitItem[];
  financialBenefits: string[];
  nonFinancialBenefits?: string[];
  paymentMethod: string;
  duration: string;
  limitsAndExceptions?: string[];
  eligibility: IStructuredEligibility;
  eligibilityConditions: ISchemeEligibilityCondition[];
  requiredDocuments: IRequiredDocumentItem[];
  applicationProcess: string[];
  offlineSteps?: string[];
  verificationProcedure?: string;
  applicationTracking?: string;
  helpline?: string;
  faqs: ISchemeFaqItem[];
  hi: {
    name: string;
    shortName?: string;
    description: string;
    benefitSummary: string;
  };
  schemeActivityStatus?: SchemeActivityStatus;
  verificationStatus?: VerificationStatus;
}

export const VERIFIED_DATE = '2026-12-03';

export function buildVerifiedScheme(input: CompactSchemeSeed): Phase2SchemeInput {
  const geography =
    input.applicableGeography ||
    (input.level === SchemeLevel.CENTRAL ? 'Pan-India (All States and Union Territories)' : input.state || 'Statewide');

  return {
    schemeCode: input.schemeCode,
    name: input.name,
    shortName: input.shortName || input.name,
    sectorBucket: input.sectorBucket,
    description: input.description,
    ministry: input.ministry,
    department: input.department || input.ministry,
    level: input.level,
    state: input.state,
    applicableGeography: geography,
    category: input.category,
    subCategory: input.subCategory,
    benefitSummary: input.benefitSummary,
    schemeActivityStatus: input.schemeActivityStatus || SchemeActivityStatus.ACTIVE,
    verificationStatus: input.verificationStatus || VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: input.sourceId,
    sourceUrl: input.sourceUrl,
    sourceName: input.sourceName,
    sourceAuthority: input.sourceAuthority,
    notificationOrGuideline: input.notificationOrGuideline,
    effectiveFrom: input.launchDate || undefined,
    details: {
      introduction: input.introduction,
      whyIntroduced: input.whyIntroduced,
      objectives: input.objectives,
      background: input.background,
      launchDate: input.launchDate ?? null,
      implementingMinistry: input.ministry,
      implementingDepartment: input.department || input.ministry,
      classification: input.level,
      applicableGeography: geography,
      targetBeneficiaries: input.targetBeneficiaries,
      importantConditions: input.importantConditions,
    },
    eligibility: input.eligibility,
    eligibilityConditions: input.eligibilityConditions,
    benefits: input.benefits,
    benefitsDetail: {
      financialBenefits: input.financialBenefits,
      nonFinancialBenefits: input.nonFinancialBenefits,
      paymentMethod: input.paymentMethod,
      duration: input.duration,
      limitsAndExceptions: input.limitsAndExceptions,
    },
    requiredDocuments: input.requiredDocuments,
    applicationProcess: input.applicationProcess,
    applicationProcessDetail: {
      officialPortalUrl: input.sourceUrl,
      onlineSteps: input.applicationProcess.slice(0, 3),
      offlineSteps: input.offlineSteps,
      verificationProcedure: input.verificationProcedure,
      applicationTracking: input.applicationTracking,
      supportChannels: input.helpline ? { helpline: input.helpline } : undefined,
    },
    faqs: input.faqs,
    translations: {
      hi: {
        name: input.hi.name,
        shortName: input.hi.shortName || input.hi.name,
        description: input.hi.description,
        benefitSummary: input.hi.benefitSummary,
      },
    },
  };
}

export { BenefitType, SchemeLevel, SchemeActivityStatus, VerificationStatus };
