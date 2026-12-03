import { Schema, model, Document, Types } from 'mongoose';
import {
  SchemeLevel,
  SchemeStatus,
  SchemeActivityStatus,
  VerificationStatus,
  ISchemeTranslation,
} from '@bharatsahay/shared';

export interface ISchemeDocument extends Document {
  schemeCode: string;
  name: string;
  shortName?: string;
  description: string;
  ministry: string;
  department?: string;
  level: SchemeLevel;
  state?: string;
  applicableGeography?: string;
  category: string;
  subCategory?: string;
  benefitSummary: string;
  status: SchemeStatus;
  schemeActivityStatus?: SchemeActivityStatus;
  verificationStatus?: VerificationStatus;
  lastVerifiedAt?: Date;
  languages: string[];
  translations?: {
    hi?: ISchemeTranslation;
  };
  officialSourceIds: string[];
  currentVersionId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
}

const SchemeSchema = new Schema<ISchemeDocument>(
  {
    schemeCode: {
      type: String,
      required: [true, 'Scheme code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Scheme name is required'],
      trim: true,
      index: true,
    },
    shortName: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Scheme description is required'],
      trim: true,
    },
    ministry: {
      type: String,
      required: [true, 'Ministry is required'],
      trim: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
    },
    level: {
      type: String,
      enum: Object.values(SchemeLevel),
      required: true,
      index: true,
    },
    state: {
      type: String,
      trim: true,
      index: true,
    },
    applicableGeography: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    subCategory: {
      type: String,
      trim: true,
    },
    benefitSummary: {
      type: String,
      required: [true, 'Benefit summary is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(SchemeStatus),
      default: SchemeStatus.DRAFT,
      index: true,
    },
    schemeActivityStatus: {
      type: String,
      enum: Object.values(SchemeActivityStatus),
      default: SchemeActivityStatus.ACTIVE,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(VerificationStatus),
      default: VerificationStatus.PENDING_VERIFICATION,
      index: true,
    },
    lastVerifiedAt: Date,
    languages: {
      type: [String],
      default: ['en'],
    },
    translations: {
      type: Schema.Types.Mixed,
    },
    officialSourceIds: [
      {
        type: String,
        ref: 'Source',
      },
    ],
    currentVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'SchemeVersion',
    },
    publishedAt: Date,
  },
  {
    timestamps: true,
  }
);

SchemeSchema.index({ status: 1, state: 1, category: 1, level: 1 });

export const SchemeModel = model<ISchemeDocument>('Scheme', SchemeSchema, 'schemes');
