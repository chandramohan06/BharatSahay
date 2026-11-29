import { Request, Response, NextFunction } from 'express';
import { ingestDocumentSchema } from '@bharatsahay/validation';
import { IngestionService } from '../services/ingestionService';
import { SchemeDocumentModel } from '../models/SchemeDocument.model';
import { AuditAction } from '@bharatsahay/shared';
import { ValidationError, NotFoundError } from '../errors/AppError';
import { logAuditAction } from '../utils/auditLogger';

export const ingestDocument = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseResult = ingestDocumentSchema.safeParse(req.body);
    if (!parseResult.success) {
      throw new ValidationError('Validation failed for document ingestion payload', parseResult.error.errors);
    }

    const { document, isDuplicate } = await IngestionService.ingestDocument(parseResult.data);

    await logAuditAction({
      req,
      action: AuditAction.DOCUMENT_INGESTED,
      entityType: 'DOCUMENT',
      entityId: String(document._id),
      after: {
        documentId: document._id,
        sourceId: document.sourceId,
        contentHash: document.contentHash,
        isDuplicate,
      },
    });

    res.status(isDuplicate ? 200 : 201).json({
      success: true,
      data: {
        document,
        isDuplicate,
      },
      message: isDuplicate
        ? 'Identical document version already ingested (duplicate content hash skipped)'
        : 'Document ingested and snapshot created successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getDocuments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { sourceId, schemeId, processingStatus, search } = req.query;
    const filter: Record<string, unknown> = {};

    if (sourceId) filter.sourceId = String(sourceId);
    if (schemeId) filter.schemeId = String(schemeId);
    if (processingStatus) filter.processingStatus = String(processingStatus);
    if (search) filter.title = { $regex: String(search), $options: 'i' };

    const documents = await SchemeDocumentModel.find(filter).sort({ retrievedAt: -1 }).lean();
    res.status(200).json({
      success: true,
      data: documents,
    });
  } catch (error) {
    next(error);
  }
};

export const getDocumentById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const document = await SchemeDocumentModel.findById(id).lean();
    if (!document) {
      throw new NotFoundError(`Document '${id}' not found`);
    }

    res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    next(error);
  }
};
