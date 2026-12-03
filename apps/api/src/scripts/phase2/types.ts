import {
  BenefitType,
  IBenefitItem,
  IRequiredDocumentItem,
  ISchemeApplicationDetail,
  ISchemeBenefitsDetail,
  ISchemeDetailsSection,
  ISchemeEligibilityCondition,
  ISchemeFaqItem,
  ISchemeTranslation,
  IStructuredEligibility,
  SchemeActivityStatus,
  SchemeLevel,
  SourceStatus,
  SourceType,
  VerificationStatus,
} from '@bharatsahay/shared';

export interface Phase2SourceInput {
  sourceId: string;
  name: string;
  organization: string;
  department?: string;
  state?: string;
  sourceType: SourceType;
  officialUrl: string;
  description: string;
  language?: string;
  status: SourceStatus;
  sourceAuthority: string;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string;
  officialNotificationRef?: string;
}

export interface Phase2SchemeInput {
  schemeCode: string;
  name: string;
  shortName?: string;
  sectorBucket:
    | 'AGRICULTURE'
    | 'HEALTHCARE'
    | 'EDUCATION'
    | 'WOMEN_CHILD'
    | 'ENTERPRISE_SKILLS'
    | 'HOUSING_UTILITIES'
    | 'SOCIAL_SECURITY'
    | 'STATE_BIHAR'
    | 'STATE_UP'
    | 'STATE_OTHER';
  description: string;
  ministry: string;
  department?: string;
  level: SchemeLevel;
  state?: string;
  applicableGeography: string;
  category: string;
  subCategory?: string;
  benefitSummary: string;
  schemeActivityStatus: SchemeActivityStatus;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string;
  languages: string[];
  sourceId: string;
  sourceUrl: string;
  sourceName: string;
  sourceAuthority: string;
  notificationOrGuideline?: string;
  effectiveFrom?: string;
  details: ISchemeDetailsSection;
  eligibility: IStructuredEligibility;
  eligibilityConditions: ISchemeEligibilityCondition[];
  benefits: IBenefitItem[];
  benefitsDetail: ISchemeBenefitsDetail;
  requiredDocuments: IRequiredDocumentItem[];
  applicationProcess: string[];
  applicationProcessDetail: ISchemeApplicationDetail;
  faqs: ISchemeFaqItem[];
  translations: {
    hi: ISchemeTranslation;
  };
}

export {
  BenefitType,
  IBenefitItem,
  IRequiredDocumentItem,
  ISchemeEligibilityCondition,
  ISchemeFaqItem,
  IStructuredEligibility,
  SchemeActivityStatus,
  SchemeLevel,
  SourceStatus,
  SourceType,
  VerificationStatus,
};
