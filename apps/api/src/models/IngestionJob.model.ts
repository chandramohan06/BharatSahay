import { Schema, model, Document } from 'mongoose';
import { IngestionJobType, IngestionJobStatus } from '@bharatsahay/shared';

export interface IIngestionJobDocument extends Omit<Document, 'errors'> {
  jobId: string;
  sourceId?: string;
  type: IngestionJobType;
  status: IngestionJobStatus;
  startedAt: Date;
  completedAt?: Date;
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsSkipped: number;
  errors: { itemIndex?: number; sourceId?: string; code: string; message: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const IngestionJobSchema = new Schema<IIngestionJobDocument>(
  {
    jobId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    sourceId: String,
    type: {
      type: String,
      enum: Object.values(IngestionJobType),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(IngestionJobStatus),
      default: IngestionJobStatus.QUEUED,
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    recordsProcessed: {
      type: Number,
      default: 0,
    },
    recordsCreated: {
      type: Number,
      default: 0,
    },
    recordsUpdated: {
      type: Number,
      default: 0,
    },
    recordsSkipped: {
      type: Number,
      default: 0,
    },
    errors: [
      {
        itemIndex: Number,
        sourceId: String,
        code: String,
        message: String,
      },
    ],
  },
  {
    timestamps: true,
    suppressReservedKeysWarning: true,
  }
);

export const IngestionJobModel = model<IIngestionJobDocument>('IngestionJob', IngestionJobSchema, 'ingestion_jobs');
