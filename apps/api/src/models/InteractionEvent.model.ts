import { Schema, model, Document } from 'mongoose';
import { InteractionEventType } from '@bharatsahay/shared';

/**
 * Model 3 Architecture — Privacy-Conscious Citizen Interaction Signal Schema
 *
 * Safeguards:
 * - Strictly isolated from Scheme/SchemeVersion knowledge base collections.
 * - Requires explicit consentGranted === true before persistence.
 * - Zero PII stored (no name, email, phone, caste, gender, income, or Aadhaar).
 * - Uses non-reversible SHA-256 sessionHash and dedupHash to limit gaming/manipulation.
 * - Automatic 90-day TTL expiration on createdAt.
 */
export interface IInteractionEventDocument extends Document {
  schemeCode: string;
  eventType: InteractionEventType;
  consentGranted: boolean;
  sessionHash: string;
  dedupHash: string;
  language: 'en' | 'hi' | 'hinglish';
  queryContext?: string;
  rankPosition?: number;
  createdAt: Date;
}

const InteractionEventSchema = new Schema<IInteractionEventDocument>(
  {
    schemeCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: Object.values(InteractionEventType),
      required: true,
      index: true,
    },
    consentGranted: {
      type: Boolean,
      required: true,
      validate: {
        validator: (v: boolean) => v === true,
        message: 'Explicit user consent is required for interaction storage.',
      },
    },
    sessionHash: {
      type: String,
      required: true,
      index: true,
    },
    dedupHash: {
      type: String,
      required: true,
      index: true,
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'hinglish'],
      default: 'en',
    },
    queryContext: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    rankPosition: {
      type: Number,
      min: 1,
      max: 100,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 60 * 60 * 24 * 90, // 90-day TTL auto-purge
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

InteractionEventSchema.index({ schemeCode: 1, eventType: 1, createdAt: -1 });

export const InteractionEventModel = model<IInteractionEventDocument>(
  'InteractionEvent',
  InteractionEventSchema,
  'interaction_events'
);
