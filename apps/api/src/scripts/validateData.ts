import mongoose from 'mongoose';
import { env } from '../config/env';
import { SourceModel } from '../models/Source.model';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { SchemeDocumentModel } from '../models/SchemeDocument.model';
import { SchemeStatus, SchemeVersionStatus, SourceStatus } from '@bharatsahay/shared';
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

  const summary = {
    totalSources: sources.length,
    totalSchemes: schemes.length,
    publishedSchemes: schemes.filter((s) => s.status === SchemeStatus.PUBLISHED).length,
    totalDocuments: documents.length,
    totalErrors: errors.length,
  };

  return { totalErrors: errors.length, errors, summary };
};

if (require.main === module) {
  mongoose
    .connect(env.MONGODB_URI)
    .then(async () => {
      logger.info('Running Data Quality & Source Provenance Validation...');
      const report = await validateData();

      console.log('\n==================================================');
      console.log('       BHARATSAHAY DATA QUALITY REPORT           ');
      console.log('==================================================');
      console.log(`Total Sources Analyzed:    ${report.summary.totalSources}`);
      console.log(`Total Schemes Analyzed:    ${report.summary.totalSchemes}`);
      console.log(`Published Schemes:         ${report.summary.publishedSchemes}`);
      console.log(`Documents Ingested:        ${report.summary.totalDocuments}`);
      console.log(`Data Quality Errors Found: ${report.totalErrors}`);
      console.log('==================================================\n');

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
