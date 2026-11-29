import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import {
  verifyDocumentFieldsSchema,
  rejectDocumentSchema,
  documentQuerySchema,
} from '@bharatsahay/validation';
import {
  CitizenDocumentStatus,
  CitizenDocumentType,
  AuditAction,
} from '@bharatsahay/shared';
import { DocumentRecordModel } from '../models/DocumentRecord.model';
import { documentStorageService } from '../services/documentStorage.service';
import { documentProcessingService } from '../services/documentProcessing.service';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { eligibilityEngine } from '../services/eligibilityEngine.service';
import { logger } from '../utils/logger';
import { NotFoundError, ValidationError, AuthenticationError, AppError } from '../errors/AppError';

export class DocumentController {
  /**
   * Uploads a citizen document with strict validation, magic-byte check, and duplicate detection.
   */
  async handleUpload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      if (!user || !user.id) {
        throw new AuthenticationError('Authentication required to upload documents');
      }

      const file = req.file;
      if (!file) {
        throw new ValidationError('No document file was uploaded');
      }

      // 1. Validate and Store
      const validation = await documentStorageService.validateAndStore(
        file.buffer,
        file.originalname,
        file.mimetype
      );

      // 2. Check Duplicate for this user
      const existingDoc = await DocumentRecordModel.findOne({
        ownerUserId: new Types.ObjectId(user.id),
        fileHash: validation.fileHash,
        status: { $ne: CitizenDocumentStatus.DELETED },
      });

      if (existingDoc) {
        logger.info(
          `Duplicate document detected for user ${user.id}: id=${existingDoc._id}, hash=${validation.fileHash}`
        );
        // Clean up newly written duplicate file
        await documentStorageService.deleteFile(validation.storageReference);

        res.status(200).json({
          success: true,
          message: 'Document already uploaded and processed previously (duplicate detected).',
          data: existingDoc,
        });
        return;
      }

      // 3. Create Document Record
      const doc = await DocumentRecordModel.create({
        ownerUserId: new Types.ObjectId(user.id),
        documentType: CitizenDocumentType.OTHER,
        status: CitizenDocumentStatus.UPLOADED,
        originalFileName: validation.sanitizedFileName,
        mimeType: validation.mimeType,
        fileSize: validation.fileSize,
        fileHash: validation.fileHash,
        storageReference: validation.storageReference,
      });

      logger.info(`Document uploaded: id=${doc._id}, user=${user.id}, size=${doc.fileSize}`);

      res.status(201).json({
        success: true,
        message: 'Document uploaded successfully and queued for processing.',
        data: doc,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Lists citizen's own documents. IDOR protected.
   */
  async handleGetDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      if (!user || !user.id) {
        throw new AuthenticationError('Authentication required');
      }

      const queryParse = documentQuerySchema.safeParse(req.query);
      const { status, documentType, limit = 20, page = 1 } = queryParse.success ? queryParse.data : {};

      const filter: Record<string, unknown> = {
        ownerUserId: new Types.ObjectId(user.id),
        status: { $ne: CitizenDocumentStatus.DELETED },
      };

      if (status) filter.status = status;
      if (documentType) filter.documentType = documentType;

      const skip = (page - 1) * limit;
      const [docs, total] = await Promise.all([
        DocumentRecordModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        DocumentRecordModel.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        data: docs,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Retrieves single document by ID. IDOR protected: Citizen A cannot view Citizen B document.
   */
  async handleGetDocumentById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const docId = req.params.id;

      if (!Types.ObjectId.isValid(docId)) {
        throw new ValidationError('Invalid document ID format');
      }

      const doc = await DocumentRecordModel.findOne({
        _id: new Types.ObjectId(docId),
        ownerUserId: new Types.ObjectId(user.id),
      });

      if (!doc) {
        throw new NotFoundError('Document not found or access denied');
      }

      res.status(200).json({
        success: true,
        data: doc,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Processes document: triggers OCR, classification, and field extraction.
   */
  async handleProcess(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const docId = req.params.id;

      if (!Types.ObjectId.isValid(docId)) {
        throw new ValidationError('Invalid document ID format');
      }

      const processed = await documentProcessingService.processDocument(docId, user.id);

      res.status(200).json({
        success: true,
        message: 'Document processing and field extraction completed.',
        data: processed,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Retrieves extracted candidate fields for verification.
   */
  async handleGetExtraction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const docId = req.params.id;

      if (!Types.ObjectId.isValid(docId)) {
        throw new ValidationError('Invalid document ID format');
      }

      const doc = await DocumentRecordModel.findOne({
        _id: new Types.ObjectId(docId),
        ownerUserId: new Types.ObjectId(user.id),
      });

      if (!doc) {
        throw new NotFoundError('Document not found or access denied');
      }

      res.status(200).json({
        success: true,
        data: {
          documentId: doc._id,
          documentType: doc.documentType,
          status: doc.status,
          ocrConfidence: doc.ocrConfidence,
          classificationConfidence: doc.classificationConfidence,
          language: doc.language,
          extractedFields: doc.extractedFields || {},
          failureReason: doc.failureReason,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * User confirms or edits extracted fields.
   */
  async handleVerify(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const docId = req.params.id;

      if (!Types.ObjectId.isValid(docId)) {
        throw new ValidationError('Invalid document ID format');
      }

      const parseResult = verifyDocumentFieldsSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid verification payload', parseResult.error.errors);
      }

      const { document, verifiedProfile } = await documentProcessingService.verifyDocumentFields(
        docId,
        user.id,
        parseResult.data.fields
      );

      res.status(200).json({
        success: true,
        message: 'Document information verified and saved to citizen profile.',
        data: {
          document,
          verifiedProfile,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * User rejects document extraction.
   */
  async handleReject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const docId = req.params.id;

      if (!Types.ObjectId.isValid(docId)) {
        throw new ValidationError('Invalid document ID format');
      }

      const parseResult = rejectDocumentSchema.safeParse(req.body);
      const reason = parseResult.success ? parseResult.data.reason : undefined;

      const doc = await documentProcessingService.rejectDocument(docId, user.id, reason);

      res.status(200).json({
        success: true,
        message: 'Document extraction rejected by user.',
        data: doc,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Deletes citizen document securely.
   */
  async handleDelete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const docId = req.params.id;

      if (!Types.ObjectId.isValid(docId)) {
        throw new ValidationError('Invalid document ID format');
      }

      const doc = await DocumentRecordModel.findOne({
        _id: new Types.ObjectId(docId),
        ownerUserId: new Types.ObjectId(user.id),
      });

      if (!doc) {
        throw new NotFoundError('Document not found or access denied');
      }

      if (doc.storageReference) {
        await documentStorageService.deleteFile(doc.storageReference);
      }

      doc.status = CitizenDocumentStatus.DELETED;
      doc.deletedAt = new Date();
      await doc.save();

      logger.info(`Document deleted: id=${doc._id}, user=${user.id}`);

      res.status(200).json({
        success: true,
        message: 'Document deleted successfully.',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Evaluates eligibility against a scheme using the verified profile extracted from this document.
   * Direct bridge to Phase 4 Deterministic Eligibility Engine.
   */
  async handleEvaluateEligibility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const docId = req.params.id;
      const { schemeId } = req.body;

      if (!schemeId) {
        throw new ValidationError('schemeId is required for eligibility check');
      }

      const doc = await DocumentRecordModel.findOne({
        _id: new Types.ObjectId(docId),
        ownerUserId: new Types.ObjectId(user.id),
      });

      if (!doc) {
        throw new NotFoundError('Document not found or access denied');
      }

      if (doc.status !== CitizenDocumentStatus.VERIFIED || !doc.verifiedProfile) {
        throw new ValidationError('Document must be verified by user before evaluating eligibility');
      }

      // Locate scheme and published version
      const scheme = await SchemeModel.findOne({
        $or: [
          { schemeCode: schemeId.toUpperCase() },
          ...(Types.ObjectId.isValid(schemeId) ? [{ _id: new Types.ObjectId(schemeId) }] : []),
        ],
      });

      if (!scheme) {
        throw new NotFoundError(`Scheme not found: "${schemeId}"`);
      }

      const version = scheme.currentVersionId
        ? await SchemeVersionModel.findById(scheme.currentVersionId)
        : await SchemeVersionModel.findOne({ schemeId: scheme._id, status: 'PUBLISHED' }).sort({ versionNumber: -1 });

      if (!version) {
        throw new NotFoundError(`No published version found for scheme "${scheme.schemeCode}"`);
      }

      // Evaluate through Phase 4 Deterministic Engine
      const evaluation = eligibilityEngine.evaluate(doc.verifiedProfile, scheme, version);

      res.status(200).json({
        success: true,
        data: evaluation,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const documentController = new DocumentController();
