import { Types } from 'mongoose';
import {
  CitizenDocumentStatus,
  CitizenDocumentType,
  IDocumentConflict,
  IExtractedField,
  IUserEligibilityProfile,
} from '@bharatsahay/shared';
import { DocumentRecordModel, IDocumentRecordDocument } from '../models/DocumentRecord.model';
import { documentStorageService } from './documentStorage.service';
import { getOcrProvider } from './ocr/ocrProvider';
import { documentClassifierService } from './documentClassifier.service';
import { fieldExtractionService } from './fieldExtraction.service';
import { logger } from '../utils/logger';
import { AppError, NotFoundError, ValidationError } from '../errors/AppError';
import { env } from '../config/env';

export class DocumentProcessingService {
  /**
   * Processes a document: OCR -> Classification -> Field Extraction -> Quality Check.
   * State: UPLOADED -> PROCESSING -> OCR_COMPLETED -> FIELDS_EXTRACTED -> AWAITING_USER_VERIFICATION.
   */
  public async processDocument(
    documentId: string,
    ownerUserId: string
  ): Promise<IDocumentRecordDocument> {
    const doc = await DocumentRecordModel.findOne({
      _id: new Types.ObjectId(documentId),
      ownerUserId: new Types.ObjectId(ownerUserId),
    });

    if (!doc) {
      throw new NotFoundError(`Document not found or access denied`);
    }

    if (doc.status === CitizenDocumentStatus.DELETED || doc.status === CitizenDocumentStatus.EXPIRED) {
      throw new ValidationError(`Cannot process document in ${doc.status} state`);
    }

    // 1. Update State to PROCESSING
    doc.status = CitizenDocumentStatus.PROCESSING;
    await doc.save();

    try {
      // 2. Fetch File Buffer
      if (!doc.storageReference) {
        throw new AppError('Storage reference missing for document', 500, 'STORAGE_ERROR');
      }
      const buffer = await documentStorageService.getFileBuffer(doc.storageReference);

      // 3. OCR Text Extraction
      const ocrProvider = getOcrProvider();
      const ocrResult = await ocrProvider.extractText(buffer, doc.mimeType, doc.originalFileName);

      doc.ocrConfidence = ocrResult.confidence;
      doc.ocrProvider = ocrResult.provider;
      doc.language = ocrResult.language;
      doc.pageCount = ocrResult.pages.length || 1;

      // Handle OCR Quality
      const lowConfidenceThreshold = env.OCR_LOW_CONFIDENCE_THRESHOLD || 0.7;
      if (ocrResult.confidence === 0 || !ocrResult.text.trim()) {
        doc.status = CitizenDocumentStatus.FAILED;
        doc.failureReason = 'OCR failed to detect or extract readable text from document.';
        await doc.save();
        return doc;
      }

      doc.status = CitizenDocumentStatus.OCR_COMPLETED;

      // 4. Document Classification
      const classification = documentClassifierService.classifyDocument(ocrResult.text, {
        originalFileName: doc.originalFileName,
      });

      doc.documentType = classification.documentType;
      doc.classificationConfidence = classification.confidence;

      // 5. Structured Field Extraction
      const extracted = fieldExtractionService.extractFields(
        ocrResult.text,
        doc.documentType,
        doc._id.toString()
      );

      // 6. Check Expiry
      if (extracted['expiryDate'] && extracted['expiryDate'].value) {
        const expDate = new Date(String(extracted['expiryDate'].value));
        if (!isNaN(expDate.getTime()) && expDate < new Date()) {
          // Document has passed stated validity
          doc.failureReason = 'Document appears to have passed its stated official expiry date.';
        }
      }

      // Convert extracted record to Map for Mongoose
      const fieldMap = new Map<string, IExtractedField>();
      for (const [k, v] of Object.entries(extracted)) {
        fieldMap.set(k, v);
      }
      doc.extractedFields = fieldMap as any;

      // 7. Transition to AWAITING_USER_VERIFICATION
      doc.status = CitizenDocumentStatus.AWAITING_USER_VERIFICATION;
      doc.processedAt = new Date();

      // Schedule retention expiry
      const retentionDays = env.DOCUMENT_RETENTION_DAYS || 7;
      doc.expiresAt = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000);

      await doc.save();

      logger.info(
        `Document processing completed: id=${doc._id}, type=${doc.documentType}, fieldsCount=${fieldMap.size}, ocrConf=${doc.ocrConfidence}`
      );

      return doc;
    } catch (err: any) {
      doc.status = CitizenDocumentStatus.FAILED;
      doc.failureReason = err.message || 'Unexpected processing error';
      await doc.save();
      logger.error(`Document processing failed for id=${doc._id}:`, err);
      throw err;
    }
  }

  /**
   * User confirms or edits extracted fields.
   * Safety rule: Only confirmed / edited fields enter the trusted profile.
   */
  public async verifyDocumentFields(
    documentId: string,
    ownerUserId: string,
    userVerifications: Record<string, { confirmed: boolean; userEditedValue?: unknown }>
  ): Promise<{ document: IDocumentRecordDocument; verifiedProfile: IUserEligibilityProfile }> {
    const doc = await DocumentRecordModel.findOne({
      _id: new Types.ObjectId(documentId),
      ownerUserId: new Types.ObjectId(ownerUserId),
    });

    if (!doc) {
      throw new NotFoundError('Document not found or access denied');
    }

    if (doc.status !== CitizenDocumentStatus.AWAITING_USER_VERIFICATION) {
      throw new ValidationError(`Document is not awaiting verification (current status: ${doc.status})`);
    }

    const verifiedProfile: IUserEligibilityProfile = {};
    const extractedFieldsMap = (doc.extractedFields as unknown as Map<string, IExtractedField>) || new Map();

    for (const [field, item] of Object.entries(userVerifications)) {
      if (!item.confirmed) continue;

      const extracted = extractedFieldsMap instanceof Map ? extractedFieldsMap.get(field) : (extractedFieldsMap as any)[field];

      if (item.userEditedValue !== undefined && item.userEditedValue !== null && item.userEditedValue !== '') {
        // User manually corrected the OCR output
        verifiedProfile[field] = {
          value: item.userEditedValue as any,
          provenance: 'USER_STATED',
          raw: String(item.userEditedValue),
        };
        if (extracted) {
          extracted.verifiedByUser = true;
          extracted.userEditedValue = item.userEditedValue;
        }
      } else if (extracted && extracted.value !== null && extracted.value !== undefined) {
        // User confirmed the document-extracted value as-is
        verifiedProfile[field] = {
          value: extracted.value as any,
          provenance: 'DOCUMENT_EXTRACTED',
          raw: extracted.rawValue,
        };
        extracted.verifiedByUser = true;
      }
    }

    doc.verifiedProfile = verifiedProfile;
    doc.status = CitizenDocumentStatus.VERIFIED;
    doc.verifiedAt = new Date();
    await doc.save();

    logger.info(`Document verified by user: id=${doc._id}, verifiedFields=${Object.keys(verifiedProfile).join(', ')}`);

    return { document: doc, verifiedProfile };
  }

  /**
   * User rejects document extraction.
   */
  public async rejectDocument(
    documentId: string,
    ownerUserId: string,
    reason?: string
  ): Promise<IDocumentRecordDocument> {
    const doc = await DocumentRecordModel.findOne({
      _id: new Types.ObjectId(documentId),
      ownerUserId: new Types.ObjectId(ownerUserId),
    });

    if (!doc) {
      throw new NotFoundError('Document not found or access denied');
    }

    doc.status = CitizenDocumentStatus.REJECTED;
    doc.failureReason = reason || 'Rejected by citizen during verification';
    await doc.save();

    logger.info(`Document rejected by user: id=${doc._id}, reason=${reason || 'None'}`);
    return doc;
  }

  /**
   * Detects conflict between a user-stated profile value and a document-extracted value.
   */
  public detectProfileConflict(
    userProfile: Record<string, unknown>,
    extractedFields: Record<string, IExtractedField>
  ): IDocumentConflict[] {
    const conflicts: IDocumentConflict[] = [];

    for (const [key, ext] of Object.entries(extractedFields)) {
      if (ext.value === undefined || ext.value === null) continue;
      const userVal = userProfile[key];
      if (userVal === undefined || userVal === null) continue;

      // Extract raw value if userVal is in IProvenanceAttribute format
      const actualUserVal = typeof userVal === 'object' && userVal !== null && 'value' in userVal
        ? (userVal as { value: unknown }).value
        : userVal;

      if (actualUserVal === undefined || actualUserVal === null) continue;

      // Compare
      let isDifferent = false;
      if (typeof actualUserVal === 'number' && typeof ext.value === 'number') {
        isDifferent = actualUserVal !== ext.value;
      } else if (typeof actualUserVal === 'string' && typeof ext.value === 'string') {
        isDifferent = actualUserVal.trim().toLowerCase() !== ext.value.trim().toLowerCase();
      }

      if (isDifferent) {
        conflicts.push({
          conflictType: 'PROFILE_CONFLICT',
          field: key,
          userValue: actualUserVal,
          documentValue: ext.value,
          message: `Discrepancy detected for "${key}": User stated ${actualUserVal}, but document states ${ext.value}.`,
          resolved: false,
        });
      }
    }

    return conflicts;
  }

  /**
   * Cleans up expired documents according to retention policy.
   * Runs as a maintenance task or cron.
   */
  public async cleanupExpiredDocuments(): Promise<number> {
    const now = new Date();
    const expiredDocs = await DocumentRecordModel.find({
      expiresAt: { $lte: now },
      status: { $ne: CitizenDocumentStatus.DELETED },
    });

    let cleaned = 0;
    for (const doc of expiredDocs) {
      if (doc.storageReference) {
        await documentStorageService.deleteFile(doc.storageReference);
      }
      doc.status = CitizenDocumentStatus.DELETED;
      doc.deletedAt = now;
      await doc.save();
      cleaned++;
    }

    if (cleaned > 0) {
      logger.info(`Retention cleanup: deleted ${cleaned} expired documents.`);
    }
    return cleaned;
  }
}

export const documentProcessingService = new DocumentProcessingService();
