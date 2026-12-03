import mongoose from 'mongoose';
import { env } from '../../config/env';
import { SourceModel } from '../../models/Source.model';
import { SchemeModel } from '../../models/Scheme.model';
import { SchemeVersionModel } from '../../models/SchemeVersion.model';
import { IngestionJobModel } from '../../models/IngestionJob.model';
import { AuditLogModel } from '../../models/AuditLog.model';
import {
  AuditAction,
  IngestionJobStatus,
  IngestionJobType,
  SchemeStatus,
  SchemeVersionStatus,
  UserRole,
} from '@bharatsahay/shared';
import { Phase2SchemeInput, Phase2SourceInput } from './types';
import { validatePhase2Dataset } from './qualityChecker';

export interface SafeIngestionOptions {
  targetUri: string;
  dryRun: boolean;
  confirmProduction?: boolean;
  batchLabel: string;
}

export interface SafeIngestionReport {
  batchLabel: string;
  dryRun: boolean;
  targetHost: string;
  targetDatabase: string;
  isAtlas: boolean;
  existingCounts: {
    users: number;
    schemes: number;
    versions: number;
    sources: number;
  };
  validation: ReturnType<typeof validatePhase2Dataset>;
  results: {
    sourcesCreated: number;
    sourcesSkipped: number;
    schemesCreated: number;
    schemesSkippedDuplicate: number;
    versionsCreated: number;
    failedCount: number;
  };
  finalCounts?: {
    users: number;
    schemes: number;
    publishedSchemes: number;
    versions: number;
    sources: number;
  };
}

function parseDbIdentity(uri: string) {
  const normalized = uri.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://');
  const parsed = new URL(normalized);
  return {
    host: parsed.hostname,
    database: parsed.pathname.replace(/^\//, '').split('?')[0] || 'bharatsahay',
    isAtlas: uri.includes('mongodb+srv://'),
  };
}

export async function runSafePhase2Ingestion(
  sources: Phase2SourceInput[],
  schemes: Phase2SchemeInput[],
  options: SafeIngestionOptions
): Promise<SafeIngestionReport> {
  const identity = parseDbIdentity(options.targetUri);

  // HARD SAFETY GATE: Refuse production/Atlas writes unless explicitly confirmed
  if (
    !options.dryRun &&
    (identity.isAtlas || process.env.NODE_ENV === 'production' || identity.database === 'bharatsahay') &&
    !options.confirmProduction
  ) {
    throw new Error(
      `SAFETY GATE BLOCKED WRITE: Target '${identity.host}/${identity.database}' (isAtlas=${identity.isAtlas}) requires explicit --confirm-production flag. Use --dry-run or a staging database (e.g. bharatsahay_staging) first.`
    );
  }

  await mongoose.connect(options.targetUri);

  try {
    // 1. Inspect Existing DB Baseline
    const [existingUsersCount, existingSchemes, existingVersionsCount, existingSourcesCount] =
      await Promise.all([
        mongoose.connection.db!.collection('users').countDocuments(),
        SchemeModel.find({}, { schemeCode: 1, name: 1 }).lean(),
        SchemeVersionModel.countDocuments(),
        SourceModel.countDocuments(),
      ]);

    const existingCodes = new Set(existingSchemes.map((s) => s.schemeCode));
    const existingNames = new Set(
      existingSchemes.map((s) =>
        s.name
          .toLowerCase()
          .replace(/\(.*?\)/g, '')
          .replace(/[^a-z0-9]/g, '')
      )
    );

    // 2. Run Pre-Ingestion Automated Validation Gate
    const validation = validatePhase2Dataset(sources, schemes, existingCodes, existingNames);

    const report: SafeIngestionReport = {
      batchLabel: options.batchLabel,
      dryRun: options.dryRun,
      targetHost: identity.host,
      targetDatabase: identity.database,
      isAtlas: identity.isAtlas,
      existingCounts: {
        users: existingUsersCount,
        schemes: existingSchemes.length,
        versions: existingVersionsCount,
        sources: existingSourcesCount,
      },
      validation,
      results: {
        sourcesCreated: 0,
        sourcesSkipped: 0,
        schemesCreated: 0,
        schemesSkippedDuplicate: 0,
        versionsCreated: 0,
        failedCount: 0,
      },
    };

    if (!validation.passed) {
      return report;
    }

    if (options.dryRun) {
      // Simulate exact insert vs skip counts without mutating DB
      for (const src of sources) {
        const exists = await SourceModel.exists({
          $or: [{ sourceId: src.sourceId }, { officialUrl: src.officialUrl }],
        });
        if (exists) report.results.sourcesSkipped++;
        else report.results.sourcesCreated++;
      }

      for (const sch of schemes) {
        if (existingCodes.has(sch.schemeCode)) {
          report.results.schemesSkippedDuplicate++;
        } else {
          report.results.schemesCreated++;
          report.results.versionsCreated++;
        }
      }
      return report;
    }

    // 3. Controlled Database Write Mode (Staging or Approved Target)
    const job = await IngestionJobModel.create({
      jobId: `job_phase2_${options.batchLabel}_${Date.now()}`,
      type: IngestionJobType.MANUAL,
      status: IngestionJobStatus.RUNNING,
      startedAt: new Date(),
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
    });

    const jobErrors: { itemIndex?: number; sourceId?: string; code: string; message: string }[] = [];

    // 3a. Non-destructive $setOnInsert for Sources (never overwrite existing sources)
    for (const src of sources) {
      const existingByUrlOrId = await SourceModel.findOne({
        $or: [{ sourceId: src.sourceId }, { officialUrl: src.officialUrl }],
      }).lean();

      if (existingByUrlOrId) {
        report.results.sourcesSkipped++;
        continue;
      }

      const upsertRes = await SourceModel.updateOne(
        { sourceId: src.sourceId },
        {
          $setOnInsert: {
            sourceId: src.sourceId,
            name: src.name,
            organization: src.organization,
            department: src.department,
            state: src.state,
            sourceType: src.sourceType,
            officialUrl: src.officialUrl,
            description: src.description,
            language: src.language || 'en',
            status: src.status,
            sourceAuthority: src.sourceAuthority,
            verificationStatus: src.verificationStatus,
            lastVerifiedAt: new Date(src.lastVerifiedAt),
            officialNotificationRef: src.officialNotificationRef,
          },
        },
        { upsert: true }
      );

      if (upsertRes.upsertedCount > 0) {
        report.results.sourcesCreated++;
      } else {
        report.results.sourcesSkipped++;
      }
    }

    // 3b. Non-destructive $setOnInsert for Schemes + Version 1 Creation
    for (let i = 0; i < schemes.length; i++) {
      const item = schemes[i];

      try {
        // Explicit existing record guard
        const existingScheme = await SchemeModel.findOne({ schemeCode: item.schemeCode }).lean();
        if (existingScheme) {
          report.results.schemesSkippedDuplicate++;
          continue;
        }

        // Resolve sourceId (in case an existing source already owns the exact officialUrl)
        let resolvedSource = await SourceModel.findOne({ sourceId: item.sourceId }).lean();
        if (!resolvedSource) {
          resolvedSource = await SourceModel.findOne({ officialUrl: item.sourceUrl }).lean();
        }
        if (!resolvedSource) {
          throw new Error(`Resolved source missing for ${item.schemeCode} (${item.sourceId})`);
        }

        // Atomic insert via $setOnInsert
        const now = new Date();
        const insertSchemeRes = await SchemeModel.updateOne(
          { schemeCode: item.schemeCode },
          {
            $setOnInsert: {
              schemeCode: item.schemeCode,
              name: item.name,
              shortName: item.shortName,
              description: item.description,
              ministry: item.ministry,
              department: item.department,
              level: item.level,
              state: item.state,
              applicableGeography: item.applicableGeography,
              category: item.category,
              subCategory: item.subCategory,
              benefitSummary: item.benefitSummary,
              status: SchemeStatus.DRAFT,
              schemeActivityStatus: item.schemeActivityStatus,
              verificationStatus: item.verificationStatus,
              lastVerifiedAt: new Date(item.lastVerifiedAt),
              languages: item.languages,
              translations: item.translations,
              officialSourceIds: [resolvedSource.sourceId],
            },
          },
          { upsert: true }
        );

        if (insertSchemeRes.upsertedCount === 0) {
          report.results.schemesSkippedDuplicate++;
          continue;
        }

        const schemeDoc = await SchemeModel.findOne({ schemeCode: item.schemeCode });
        if (!schemeDoc) {
          throw new Error(`Failed to fetch newly inserted scheme ${item.schemeCode}`);
        }

        // Create Version 1 via $setOnInsert
        await SchemeVersionModel.updateOne(
          { schemeId: schemeDoc._id, versionNumber: 1 },
          {
            $setOnInsert: {
              schemeId: schemeDoc._id,
              versionNumber: 1,
              effectiveFrom: item.effectiveFrom ? new Date(item.effectiveFrom) : undefined,
              changeSummary: 'Phase 2 verified official government release',
              details: item.details,
              eligibility: item.eligibility,
              eligibilityConditions: item.eligibilityConditions,
              benefits: item.benefits,
              benefitsDetail: item.benefitsDetail,
              requiredDocuments: item.requiredDocuments,
              applicationProcess: item.applicationProcess,
              applicationProcessDetail: item.applicationProcessDetail,
              faqs: item.faqs,
              officialSources: [
                {
                  sourceId: resolvedSource.sourceId,
                  sourceUrl: resolvedSource.officialUrl,
                  sourceName: item.sourceName,
                  department: item.department || item.ministry,
                  notificationOrGuideline: item.notificationOrGuideline,
                  verificationStatus: item.verificationStatus,
                  verifiedAt: item.lastVerifiedAt,
                  retrievedAt: now.toISOString(),
                },
              ],
              lastVerifiedAt: new Date(item.lastVerifiedAt),
              verificationStatus: item.verificationStatus,
              status: SchemeVersionStatus.APPROVED,
              approvedAt: now,
            },
          },
          { upsert: true }
        );

        const versionDoc = await SchemeVersionModel.findOne({ schemeId: schemeDoc._id, versionNumber: 1 });
        if (!versionDoc) {
          throw new Error(`Failed to fetch Version 1 for ${item.schemeCode}`);
        }

        schemeDoc.currentVersionId = versionDoc._id as mongoose.Types.ObjectId;
        schemeDoc.status = SchemeStatus.PUBLISHED;
        schemeDoc.publishedAt = now;
        await schemeDoc.save();

        await AuditLogModel.create({
          userId: 'system_phase2_ingestion',
          userEmail: 'system@bharatsahay.internal',
          role: UserRole.ADMIN,
          action: AuditAction.SCHEME_PUBLISHED,
          entityType: 'SCHEME',
          entityId: schemeDoc.schemeCode,
          after: {
            schemeCode: schemeDoc.schemeCode,
            sourceId: resolvedSource.sourceId,
            batchLabel: options.batchLabel,
          },
        });

        report.results.schemesCreated++;
        report.results.versionsCreated++;
      } catch (err: any) {
        report.results.failedCount++;
        jobErrors.push({
          itemIndex: i,
          sourceId: item.sourceId,
          code: item.schemeCode,
          message: err.message || 'Unknown ingestion error',
        });
      }
    }

    await IngestionJobModel.updateOne(
      { _id: job._id },
      {
        $set: {
          status:
            report.results.failedCount > 0 ? IngestionJobStatus.PARTIAL : IngestionJobStatus.COMPLETED,
          completedAt: new Date(),
          recordsProcessed: schemes.length,
          recordsCreated: report.results.schemesCreated,
          recordsSkipped: report.results.schemesSkippedDuplicate,
          errors: jobErrors,
        },
      }
    );

    const [finalUsers, finalSchemes, finalPublished, finalVersions, finalSources] = await Promise.all([
      mongoose.connection.db!.collection('users').countDocuments(),
      SchemeModel.countDocuments(),
      SchemeModel.countDocuments({ status: SchemeStatus.PUBLISHED }),
      SchemeVersionModel.countDocuments(),
      SourceModel.countDocuments(),
    ]);

    report.finalCounts = {
      users: finalUsers,
      schemes: finalSchemes,
      publishedSchemes: finalPublished,
      versions: finalVersions,
      sources: finalSources,
    };

    return report;
  } finally {
    await mongoose.disconnect();
  }
}

export function getDefaultStagingUri(): string {
  return process.env.MONGODB_STAGING_URI || 'mongodb://localhost:27017/bharatsahay_staging';
}

export { env };
