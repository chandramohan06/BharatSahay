import { Schema, model, Document } from 'mongoose';
import { SourceType, SourceStatus, VerificationStatus } from '@bharatsahay/shared';

export interface ISourceDocument extends Document {
  sourceId: string;
  name: string;
  organization: string;
  department?: string;
  state?: string;
  sourceType: SourceType;
  officialUrl: string;
  description?: string;
  language: string;
  status: SourceStatus;
  sourceAuthority?: string;
  verificationStatus?: VerificationStatus;
  lastVerifiedAt?: Date;
  officialNotificationRef?: string;
  lastCheckedAt?: Date;
  lastSuccessfulFetchAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SourceSchema = new Schema<ISourceDocument>(
  {
    sourceId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Source name is required'],
      trim: true,
      index: true,
    },
    organization: {
      type: String,
      required: [true, 'Organization is required'],
      trim: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
      index: true,
    },
    sourceType: {
      type: String,
      enum: Object.values(SourceType),
      required: true,
    },
    officialUrl: {
      type: String,
      required: [true, 'Official URL is required'],
      trim: true,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
    },
    language: {
      type: String,
      default: 'en',
    },
    status: {
      type: String,
      enum: Object.values(SourceStatus),
      default: SourceStatus.DRAFT,
      index: true,
    },
    sourceAuthority: {
      type: String,
      trim: true,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(VerificationStatus),
      default: VerificationStatus.PENDING_VERIFICATION,
    },
    lastVerifiedAt: Date,
    officialNotificationRef: {
      type: String,
      trim: true,
    },
    lastCheckedAt: Date,
    lastSuccessfulFetchAt: Date,
  },
  {
    timestamps: true,
  }
);

export const SourceModel = model<ISourceDocument>('Source', SourceSchema, 'sources');
