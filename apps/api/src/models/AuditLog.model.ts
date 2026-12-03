import { Schema, model, Document, Types } from 'mongoose';
import { UserRole, AuditAction } from '@bharatsahay/shared';

export interface IAuditLogDocument extends Document {
  userId: Types.ObjectId | string;
  userEmail?: string;
  role: UserRole;
  action: AuditAction;
  entityType: 'SCHEME' | 'SCHEME_VERSION' | 'SOURCE' | 'DOCUMENT' | 'INGESTION_JOB' | 'SCHEME_FEEDBACK';
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  timestamp: Date;
  ipAddress?: string;
  requestId?: string;
}

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    userId: {
      type: Schema.Types.Mixed,
      required: true,
      index: true,
    },
    userEmail: {
      type: String,
      index: true,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: true,
    },
    action: {
      type: String,
      enum: Object.values(AuditAction),
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ['SCHEME', 'SCHEME_VERSION', 'SOURCE', 'DOCUMENT', 'INGESTION_JOB', 'SCHEME_FEEDBACK'],
      required: true,
      index: true,
    },
    entityId: {
      type: String,
      required: true,
      index: true,
    },
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    ipAddress: String,
    requestId: String,
  },
  {
    timestamps: false,
  }
);

AuditLogSchema.index({ timestamp: -1 });

export const AuditLogModel = model<IAuditLogDocument>('AuditLog', AuditLogSchema, 'audit_logs');
