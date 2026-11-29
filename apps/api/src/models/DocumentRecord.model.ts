import { Schema, model, Document, Types } from 'mongoose';
import {
  CitizenDocumentType,
  CitizenDocumentStatus,
  IExtractedField,
} from '@bharatsahay/shared';

export interface IDocumentRecordDocument extends Document {
  ownerUserId: Types.ObjectId;
  documentType: CitizenDocumentType;
  status: CitizenDocumentStatus;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  fileHash: string;
  storageReference?: string;
  language?: string;
  pageCount?: number;
  ocrProvider?: string;
  ocrConfidence?: number;
  classificationConfidence?: number;
  extractedFields?: Record<string, IExtractedField>;
  verifiedProfile?: Record<string, unknown>;
  failureReason?: string;
  createdAt: Date;
  processedAt?: Date;
  verifiedAt?: Date;
  expiresAt?: Date;
  deletedAt?: Date;
}

const ExtractedFieldSchema = new Schema(
  {
    field: { type: String, required: true },
    value: { type: Schema.Types.Mixed, default: null },
    rawValue: { type: String },
    unit: { type: String },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    provenance: {
      type: String,
      enum: ['USER_STATED', 'DOCUMENT_EXTRACTED', 'SYSTEM_DERIVED', 'UNKNOWN'],
      default: 'DOCUMENT_EXTRACTED',
    },
    source: { type: String },
    verifiedByUser: { type: Boolean, default: false },
    userEditedValue: { type: Schema.Types.Mixed },
    isAmbiguous: { type: Boolean, default: false },
  },
  { _id: false }
);

const DocumentRecordSchema = new Schema<IDocumentRecordDocument>(
  {
    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    documentType: {
      type: String,
      enum: Object.values(CitizenDocumentType),
      default: CitizenDocumentType.OTHER,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(CitizenDocumentStatus),
      default: CitizenDocumentStatus.UPLOADED,
      index: true,
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    fileHash: {
      type: String,
      required: true,
      index: true,
    },
    storageReference: {
      type: String,
    },
    language: {
      type: String,
      default: 'en',
    },
    pageCount: {
      type: Number,
      default: 1,
    },
    ocrProvider: {
      type: String,
      default: 'mock',
    },
    ocrConfidence: {
      type: Number,
      min: 0,
      max: 1,
    },
    classificationConfidence: {
      type: Number,
      min: 0,
      max: 1,
    },
    extractedFields: {
      type: Map,
      of: ExtractedFieldSchema,
      default: {},
    },
    verifiedProfile: {
      type: Schema.Types.Mixed,
    },
    failureReason: {
      type: String,
    },
    processedAt: {
      type: Date,
    },
    verifiedAt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for owner-based duplicate lookups and listing
DocumentRecordSchema.index({ ownerUserId: 1, fileHash: 1 });
DocumentRecordSchema.index({ ownerUserId: 1, status: 1, createdAt: -1 });

export const DocumentRecordModel = model<IDocumentRecordDocument>(
  'DocumentRecord',
  DocumentRecordSchema
);
