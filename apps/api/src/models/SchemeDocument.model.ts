import { Schema, model, Document, Types } from 'mongoose';
import { DocumentType, ProcessingStatus } from '@bharatsahay/shared';

export interface ISchemeDocumentDocument extends Document {
  schemeId?: Types.ObjectId;
  sourceId: string;
  title: string;
  documentType: DocumentType;
  officialUrl: string;
  localReference?: string;
  mimeType: string;
  fileSize: number;
  contentHash: string;
  publicationDate?: Date;
  retrievedAt: Date;
  language: string;
  extractedText: string;
  extractionStatus: string;
  processingStatus: ProcessingStatus;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SchemeDocumentSchema = new Schema<ISchemeDocumentDocument>(
  {
    schemeId: {
      type: Schema.Types.ObjectId,
      ref: 'Scheme',
      index: true,
    },
    sourceId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    documentType: {
      type: String,
      enum: Object.values(DocumentType),
      default: DocumentType.TXT,
    },
    officialUrl: {
      type: String,
      required: true,
      trim: true,
    },
    localReference: String,
    mimeType: {
      type: String,
      default: 'text/plain',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    contentHash: {
      type: String,
      required: true,
      index: true,
    },
    publicationDate: Date,
    retrievedAt: {
      type: Date,
      default: Date.now,
    },
    language: {
      type: String,
      default: 'en',
    },
    extractedText: {
      type: String,
      required: true,
    },
    extractionStatus: {
      type: String,
      default: 'SUCCESS',
    },
    processingStatus: {
      type: String,
      enum: Object.values(ProcessingStatus),
      default: ProcessingStatus.PROCESSED,
      index: true,
    },
    errorMessage: String,
  },
  {
    timestamps: true,
  }
);

SchemeDocumentSchema.index({ sourceId: 1, contentHash: 1 }, { unique: true });

export const SchemeDocumentModel = model<ISchemeDocumentDocument>('SchemeDocument', SchemeDocumentSchema, 'scheme_documents');
