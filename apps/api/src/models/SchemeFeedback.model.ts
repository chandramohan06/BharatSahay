import { Schema, model, Document, Types } from 'mongoose';
import { FeedbackCategory, FeedbackReviewStatus } from '@bharatsahay/shared';

export interface ISchemeFeedbackDocument extends Document {
  schemeId: Types.ObjectId;
  schemeCode: string;
  userId: Types.ObjectId | string;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  reviewStatus: FeedbackReviewStatus;
  adminNotes?: string;
  reviewedBy?: Types.ObjectId | string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SchemeFeedbackSchema = new Schema<ISchemeFeedbackDocument>(
  {
    schemeId: {
      type: Schema.Types.ObjectId,
      ref: 'Scheme',
      required: true,
      index: true,
    },
    schemeCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    userId: {
      type: Schema.Types.Mixed,
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    category: {
      type: String,
      enum: Object.values(FeedbackCategory),
      required: true,
      index: true,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 2000,
    },
    reviewStatus: {
      type: String,
      enum: Object.values(FeedbackReviewStatus),
      default: FeedbackReviewStatus.PENDING,
      index: true,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    reviewedBy: {
      type: Schema.Types.Mixed,
    },
    reviewedAt: Date,
  },
  {
    timestamps: true,
  }
);

SchemeFeedbackSchema.index({ schemeId: 1, createdAt: -1 });
SchemeFeedbackSchema.index({ reviewStatus: 1, createdAt: -1 });

export const SchemeFeedbackModel = model<ISchemeFeedbackDocument>(
  'SchemeFeedback',
  SchemeFeedbackSchema,
  'scheme_feedback'
);
