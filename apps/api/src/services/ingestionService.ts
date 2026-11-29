import crypto from 'crypto';
import { SourceModel } from '../models/Source.model';
import { SchemeDocumentModel, ISchemeDocumentDocument } from '../models/SchemeDocument.model';
import { IngestionJobModel, IIngestionJobDocument } from '../models/IngestionJob.model';
import {
  IngestDocumentInput,
  CreateIngestionJobInput,
} from '@bharatsahay/validation';
import {
  SourceStatus,
  ProcessingStatus,
  IngestionJobStatus,
  IngestionJobType,
  DocumentType,
} from '@bharatsahay/shared';
import { NotFoundError, ValidationError } from '../errors/AppError';
import logger from '../utils/logger';

export class IngestionService {
  /**
   * Computes SHA-256 hash of a string content
   */
  public static computeContentHash(content: string): string {
    return crypto.createHash('sha256').update(content.trim()).digest('hex');
  }

  /**
   * Process and store a document snapshot idempotently
   */
  public static async ingestDocument(input: IngestDocumentInput): Promise<{
    document: ISchemeDocumentDocument;
    isDuplicate: boolean;
  }> {
    const source = await SourceModel.findOne({ sourceId: input.sourceId });
    if (!source) {
      throw new NotFoundError(`Source with ID '${input.sourceId}' was not found`);
    }

    if (source.status !== SourceStatus.VERIFIED_OFFICIAL) {
      throw new ValidationError(
        `Cannot ingest document from source '${source.name}' because source status is '${source.status}'. Only VERIFIED_OFFICIAL sources can be ingested.`
      );
    }

    const contentHash = this.computeContentHash(input.rawContent);

    // Check duplicate document for same source and hash
    const existingDoc = await SchemeDocumentModel.findOne({
      sourceId: input.sourceId,
      contentHash,
    });

    if (existingDoc) {
      logger.info(`Duplicate document detected for source '${input.sourceId}' with hash '${contentHash}'. Skipping.`);
      return { document: existingDoc, isDuplicate: true };
    }

    // Determine DocumentType enum
    let docType: DocumentType = DocumentType.TXT;
    if (input.mimeType?.includes('pdf') || input.officialUrl.endsWith('.pdf')) {
      docType = DocumentType.PDF;
    } else if (input.mimeType?.includes('html') || input.officialUrl.endsWith('.html')) {
      docType = DocumentType.HTML;
    }

    const newDoc = await SchemeDocumentModel.create({
      schemeId: input.schemeId,
      sourceId: input.sourceId,
      title: input.title,
      documentType: docType,
      officialUrl: input.officialUrl,
      mimeType: input.mimeType || 'text/plain',
      fileSize: Buffer.byteLength(input.rawContent, 'utf-8'),
      contentHash,
      publicationDate: input.publicationDate ? new Date(input.publicationDate) : undefined,
      retrievedAt: new Date(),
      language: input.language || 'en',
      extractedText: input.rawContent,
      extractionStatus: 'SUCCESS',
      processingStatus: ProcessingStatus.PROCESSED,
    });

    // Update source fetch stats
    source.lastCheckedAt = new Date();
    source.lastSuccessfulFetchAt = new Date();
    await source.save();

    return { document: newDoc, isDuplicate: false };
  }

  /**
   * Create an ingestion job record
   */
  public static async createJob(input: CreateIngestionJobInput): Promise<IIngestionJobDocument> {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    return IngestionJobModel.create({
      jobId,
      sourceId: input.sourceId,
      type: input.type,
      status: IngestionJobStatus.RUNNING,
      startedAt: new Date(),
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
    });
  }

  /**
   * Mark job completed or failed
   */
  public static async finishJob(
    jobId: string,
    status: IngestionJobStatus,
    stats: { processed: number; created: number; updated: number; skipped: number },
    errors: { itemIndex?: number; sourceId?: string; code: string; message: string }[] = []
  ): Promise<IIngestionJobDocument | null> {
    return IngestionJobModel.findOneAndUpdate(
      { jobId },
      {
        status,
        completedAt: new Date(),
        recordsProcessed: stats.processed,
        recordsCreated: stats.created,
        recordsUpdated: stats.updated,
        recordsSkipped: stats.skipped,
        errors,
      },
      { new: true }
    );
  }
}
