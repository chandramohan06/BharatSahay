import mongoose from 'mongoose';
import { env } from '../config/env';
import { SourceModel } from '../models/Source.model';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { SchemeDocumentModel } from '../models/SchemeDocument.model';
import { SchemeFeedbackModel } from '../models/SchemeFeedback.model';
import { SchemeStatus, SchemeVersionStatus, SourceStatus, SchemeLevel, SchemeActivityStatus } from '@bharatsahay/shared';
import { isOfficialGovUrl } from './phase2/qualityChecker';
import logger from '../utils/logger';

export interface DataValidationError {
  rule: string;
  entityType: string;
  entityId: string;
  details: string;
}

export const validateData = async (): Promise<{
  totalErrors: number;
  errors: DataValidationError[];
  summary: Record<string, number>;
}> => {
  const errors: DataValidationError[] = [];

  // 1. Validate Sources
  const sources = await SourceModel.find().lean();
  const sourceIdMap = new Set(sources.map((s) => s.sourceId));

  for (const src of sources) {
    if (!src.officialUrl || (!src.officialUrl.startsWith('http://') && !src.officialUrl.startsWith('https://'))) {
      errors.push({
        rule: 'INVALID_OFFICIAL_URL',
        entityType: 'SOURCE',
        entityId: src.sourceId,
        details: `Source '${src.name}' has invalid URL: '${src.officialUrl}'`,
      });
    }
  }

  // 2. Validate Schemes
  const schemes = await SchemeModel.find().lean();
  const schemeCodeSet = new Set<string>();
  const schemeNameSet = new Set<string>();
  let fullEightSectionCount = 0;
  let bilingualHindiCount = 0;
  const missingBySection = {
    details: 0,
    benefits: 0,
    eligibility: 0,
    applicationProcess: 0,
    requiredDocuments: 0,
    faqs: 0,
    sourcesAndReferences: 0,
    hindiTranslation: 0,
  };

  for (const scheme of schemes) {
    // Duplicate Scheme Code Check
    if (schemeCodeSet.has(scheme.schemeCode)) {
      errors.push({
        rule: 'DUPLICATE_SCHEME_CODE',
        entityType: 'SCHEME',
        entityId: scheme.schemeCode,
        details: `Duplicate schemeCode detected: '${scheme.schemeCode}'`,
      });
    }
    schemeCodeSet.add(scheme.schemeCode);

    // Duplicate Scheme Name Cross-Category Check
    const normName = scheme.name
      .toLowerCase()
      .replace(/\(.*?\)/g, '')
      .replace(/[^a-z0-9]/g, '');
    if (schemeNameSet.has(normName)) {
      errors.push({
        rule: 'DUPLICATE_SCHEME_NAME',
        entityType: 'SCHEME',
        entityId: scheme.schemeCode,
        details: `Duplicate scheme name detected across categories: '${scheme.name}'`,
      });
    }
    schemeNameSet.add(normName);

    // State applicability consistency
    if (scheme.level === SchemeLevel.STATE && (!scheme.state || scheme.state.trim().length < 2)) {
      errors.push({
        rule: 'MISSING_STATE_APPLICABILITY',
        entityType: 'SCHEME',
        entityId: scheme.schemeCode,
        details: `STATE-level scheme '${scheme.name}' missing 'state' field`,
      });
    }

    if (scheme.translations?.hi?.name && scheme.translations?.hi?.description) {
      bilingualHindiCount++;
    } else {
      missingBySection.hindiTranslation++;
    }

    // Check Source References
    for (const srcId of scheme.officialSourceIds || []) {
      if (!sourceIdMap.has(srcId)) {
        errors.push({
          rule: 'BROKEN_SOURCE_REFERENCE',
          entityType: 'SCHEME',
          entityId: scheme.schemeCode,
          details: `Scheme references non-existent sourceId: '${srcId}'`,
        });
      }
    }

    // Published Scheme Integrity Checks
    if (scheme.status === SchemeStatus.PUBLISHED) {
      if (!scheme.currentVersionId) {
        errors.push({
          rule: 'PUBLISHED_WITHOUT_VERSION',
          entityType: 'SCHEME',
          entityId: scheme.schemeCode,
          details: `Published scheme '${scheme.name}' has no active currentVersionId`,
        });
      } else {
        const activeVersion = await SchemeVersionModel.findById(scheme.currentVersionId).lean();
        if (!activeVersion) {
          errors.push({
            rule: 'BROKEN_VERSION_REFERENCE',
            entityType: 'SCHEME',
            entityId: scheme.schemeCode,
            details: `Scheme currentVersionId '${scheme.currentVersionId}' does not exist`,
          });
        } else {
          if (activeVersion.status !== SchemeVersionStatus.APPROVED) {
            errors.push({
              rule: 'PUBLISHED_WITHOUT_APPROVED_VERSION',
              entityType: 'SCHEME',
              entityId: scheme.schemeCode,
              details: `Published scheme '${scheme.name}' has current version in status '${activeVersion.status}' instead of APPROVED`,
            });
          }

          if (!activeVersion.officialSources || activeVersion.officialSources.length === 0) {
            errors.push({
              rule: 'MISSING_SOURCE_PROVENANCE',
              entityType: 'SCHEME_VERSION',
              entityId: String(activeVersion._id),
              details: `Version for scheme '${scheme.name}' has zero official source references`,
            });
          } else {
            // Check that at least one source is VERIFIED_OFFICIAL
            const refSourceIds = activeVersion.officialSources.map((s) => s.sourceId);
            const verifiedRefSources = sources.filter(
              (s) => refSourceIds.includes(s.sourceId) && s.status === SourceStatus.VERIFIED_OFFICIAL
            );
            if (verifiedRefSources.length === 0) {
              errors.push({
                rule: 'PUBLISHED_WITHOUT_VERIFIED_SOURCE',
                entityType: 'SCHEME',
                entityId: scheme.schemeCode,
                details: `Published scheme '${scheme.name}' does not reference any VERIFIED_OFFICIAL source`,
              });
            }

            // Verify official URL safety on referenced sources
            for (const refSrc of activeVersion.officialSources) {
              const check = isOfficialGovUrl(refSrc.sourceUrl);
              if (!check.valid && !scheme.schemeCode.startsWith('SCHEME_E2E_')) {
                errors.push({
                  rule: 'UNTRUSTED_SOURCE_URL',
                  entityType: 'SCHEME',
                  entityId: scheme.schemeCode,
                  details: `Source URL '${refSrc.sourceUrl}' failed verification: ${check.reason}`,
                });
              }
            }
          }

          // Check 8-section readiness and per-section missing metrics
          const hasDetails = Boolean(activeVersion.details?.introduction);
          const hasBenefits = Boolean(activeVersion.benefits?.length > 0 && activeVersion.benefitsDetail?.financialBenefits?.length);
          const hasEligibility = Boolean(activeVersion.eligibility && (activeVersion.eligibilityConditions?.length ?? 0) > 0);
          const hasAppProcess = Boolean(activeVersion.applicationProcess?.length > 0);
          const hasDocuments = Boolean(activeVersion.requiredDocuments?.length > 0);
          const hasFaqs = Boolean(activeVersion.faqs && activeVersion.faqs.length > 0);
          const hasSources = Boolean(activeVersion.officialSources && activeVersion.officialSources.length > 0);

          if (!hasDetails) missingBySection.details++;
          if (!hasBenefits) missingBySection.benefits++;
          if (!hasEligibility) missingBySection.eligibility++;
          if (!hasAppProcess) missingBySection.applicationProcess++;
          if (!hasDocuments) missingBySection.requiredDocuments++;
          if (!hasFaqs) missingBySection.faqs++;
          if (!hasSources) missingBySection.sourcesAndReferences++;

          if (
            hasDetails &&
            hasBenefits &&
            hasEligibility &&
            hasAppProcess &&
            hasDocuments &&
            hasFaqs &&
            hasSources
          ) {
            fullEightSectionCount++;
          }
        }
      }
    }
  }

  // 3. Validate Scheme Documents & Content Hashes
  const documents = await SchemeDocumentModel.find().lean();
  const hashSet = new Set<string>();

  for (const doc of documents) {
    const compositeKey = `${doc.sourceId}_${doc.contentHash}`;
    if (hashSet.has(compositeKey)) {
      errors.push({
        rule: 'DUPLICATE_CONTENT_HASH',
        entityType: 'DOCUMENT',
        entityId: String(doc._id),
        details: `Duplicate document contentHash detected for source '${doc.sourceId}': '${doc.contentHash}'`,
      });
    }
    hashSet.add(compositeKey);

    if (!sourceIdMap.has(doc.sourceId)) {
      errors.push({
        rule: 'ORPHANED_DOCUMENT_SOURCE',
        entityType: 'DOCUMENT',
        entityId: String(doc._id),
        details: `Document references non-existent sourceId: '${doc.sourceId}'`,
      });
    }
  }

  const feedbackCollectionName = SchemeFeedbackModel.collection.collectionName;
  const feedbackStoredSeparately = feedbackCollectionName !== SchemeModel.collection.collectionName && feedbackCollectionName === 'scheme_feedback';
  if (!feedbackStoredSeparately) {
    errors.push({
      rule: 'FEEDBACK_STORAGE_NOT_SEPARATED',
      entityType: 'SCHEMA',
      entityId: feedbackCollectionName,
      details: `Feedback must live in isolated 'scheme_feedback' collection, found '${feedbackCollectionName}'`,
    });
  }

  const activePublishedSchemes = schemes.filter(
    (s) =>
      s.status === SchemeStatus.PUBLISHED &&
      (s.schemeActivityStatus === undefined || s.schemeActivityStatus === SchemeActivityStatus.ACTIVE) &&
      !s.schemeCode.startsWith('SCHEME_E2E_')
  ).length;

  const summary = {
    totalSources: sources.length,
    verifiedOfficialSources: sources.filter((s) => s.status === SourceStatus.VERIFIED_OFFICIAL).length,
    totalSchemes: schemes.length,
    publishedSchemes: schemes.filter((s) => s.status === SchemeStatus.PUBLISHED).length,
    activeVerifiedPublishedSchemes: activePublishedSchemes,
    fullEightSectionSchemes: fullEightSectionCount,
    bilingualHindiSchemes: bilingualHindiCount,
    feedbackCollectionIsolated: feedbackStoredSeparately ? 1 : 0,
    totalDocuments: documents.length,
    totalErrors: errors.length,
    missingDetails: missingBySection.details,
    missingBenefits: missingBySection.benefits,
    missingEligibility: missingBySection.eligibility,
    missingApplicationProcess: missingBySection.applicationProcess,
    missingRequiredDocuments: missingBySection.requiredDocuments,
    missingFaqs: missingBySection.faqs,
    missingSourcesAndReferences: missingBySection.sourcesAndReferences,
    missingHindiTranslation: missingBySection.hindiTranslation,
  };

  return { totalErrors: errors.length, errors, summary };
};

if (require.main === module) {
  const uriArg = process.argv.find((a) => a.startsWith('--uri='))?.split('=')[1];
  const minTargetArg = process.argv.find((a) => a.startsWith('--min-schemes='))?.split('=')[1];
  const targetUri = uriArg || env.MONGODB_URI;
  const minTarget = minTargetArg ? Number(minTargetArg) : 0;

  mongoose
    .connect(targetUri)
    .then(async () => {
      logger.info('Running Data Quality & Source Provenance Validation...');
      const report = await validateData();

      console.log('\n==================================================');
      console.log('       BHARATSAHAY DATA QUALITY REPORT           ');
      console.log('==================================================');
      console.log(`Total Sources Analyzed:          ${report.summary.totalSources} (Verified Official: ${report.summary.verifiedOfficialSources})`);
      console.log(`Total Schemes Analyzed:          ${report.summary.totalSchemes}`);
      console.log(`Published Schemes (All):         ${report.summary.publishedSchemes}`);
      console.log(`Active Genuine Published:        ${report.summary.activeVerifiedPublishedSchemes}`);
      console.log(`Full 8-Section Schemes:          ${report.summary.fullEightSectionSchemes}`);
      console.log(`Bilingual (EN + HI) Schemes:     ${report.summary.bilingualHindiSchemes}`);
      console.log(`Feedback Isolated Collection:    ${report.summary.feedbackCollectionIsolated ? 'YES (scheme_feedback)' : 'NO'}`);
      console.log(`Missing Info By Section:`);
      console.log(`  - Details:                     ${report.summary.missingDetails}`);
      console.log(`  - Benefits (Structured):       ${report.summary.missingBenefits}`);
      console.log(`  - Eligibility (Conditions):    ${report.summary.missingEligibility}`);
      console.log(`  - Application Process:         ${report.summary.missingApplicationProcess}`);
      console.log(`  - Documents Required:          ${report.summary.missingRequiredDocuments}`);
      console.log(`  - FAQs:                        ${report.summary.missingFaqs}`);
      console.log(`  - Sources & References:        ${report.summary.missingSourcesAndReferences}`);
      console.log(`  - Hindi Translations:          ${report.summary.missingHindiTranslation}`);
      console.log(`Documents Ingested:              ${report.summary.totalDocuments}`);
      console.log(`Data Quality Errors Found:       ${report.totalErrors}`);
      console.log('==================================================\n');

      if (minTarget > 0 && report.summary.activeVerifiedPublishedSchemes < minTarget) {
        console.error(
          `FAILED TARGET CHECK: Expected at least ${minTarget} active genuine published schemes, found ${report.summary.activeVerifiedPublishedSchemes}`
        );
        await mongoose.disconnect();
        process.exit(1);
      }

      if (report.totalErrors > 0) {
        console.error('FAILED DATA QUALITY VALIDATION:\n');
        report.errors.forEach((err, idx) => {
          console.error(`${idx + 1}. [${err.rule}] (${err.entityType}: ${err.entityId}) -> ${err.details}`);
        });
        await mongoose.disconnect();
        process.exit(1);
      } else {
        console.log('✅ ALL DATA QUALITY CHECKS PASSED PERFECTLY!\n');
        await mongoose.disconnect();
        process.exit(0);
      }
    })
    .catch((err) => {
      logger.error('MongoDB connection error in validateData:', err);
      process.exit(1);
    });
}
