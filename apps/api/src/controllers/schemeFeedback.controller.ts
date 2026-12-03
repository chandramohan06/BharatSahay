import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import {
  createSchemeFeedbackSchema,
  updateFeedbackReviewSchema,
} from '@bharatsahay/validation';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeFeedbackModel } from '../models/SchemeFeedback.model';
import { AuditLogModel } from '../models/AuditLog.model';
import {
  AuditAction,
  FeedbackReviewStatus,
  SchemeStatus,
  UserRole,
} from '@bharatsahay/shared';
import {
  AuthenticationError,
  NotFoundError,
  ValidationError,
} from '../errors/AppError';
import { HTTP_STATUS } from '@bharatsahay/config';

const findPublishedSchemeByIdentifier = async (id: string) => {
  const query = Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { schemeCode: id.toUpperCase() }], status: SchemeStatus.PUBLISHED }
    : { schemeCode: id.toUpperCase(), status: SchemeStatus.PUBLISHED };

  return SchemeModel.findOne(query).lean();
};

export const submitSchemeFeedback = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AuthenticationError('Authentication required to submit feedback');
    }

    const { id } = req.params;
    const scheme = await findPublishedSchemeByIdentifier(id);
    if (!scheme) {
      throw new NotFoundError(`Published scheme '${id}' not found`);
    }

    const parsed = createSchemeFeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid feedback payload', parsed.error.errors);
    }

    const feedback = await SchemeFeedbackModel.create({
      schemeId: scheme._id,
      schemeCode: scheme.schemeCode,
      userId: req.user.id,
      rating: parsed.data.rating,
      category: parsed.data.category,
      comment: parsed.data.comment,
      reviewStatus: FeedbackReviewStatus.PENDING,
    });

    await AuditLogModel.create({
      userId: req.user.id,
      userEmail: req.user.email,
      role: req.user.role,
      action: AuditAction.FEEDBACK_SUBMITTED,
      entityType: 'SCHEME_FEEDBACK',
      entityId: String(feedback._id),
      after: {
        schemeCode: scheme.schemeCode,
        category: feedback.category,
        rating: feedback.rating,
      },
      ipAddress: req.ip,
    });

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: 'Thank you. Your feedback has been submitted for administrative review.',
      data: {
        id: String(feedback._id),
        schemeCode: feedback.schemeCode,
        rating: feedback.rating,
        category: feedback.category,
        reviewStatus: feedback.reviewStatus,
        createdAt: feedback.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminSchemeFeedback = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { schemeCode, reviewStatus, limit = 50, page = 1 } = req.query;
    const filter: Record<string, unknown> = {};

    if (req.params.id) {
      const scheme = await SchemeModel.findOne(
        Types.ObjectId.isValid(req.params.id)
          ? { $or: [{ _id: req.params.id }, { schemeCode: req.params.id.toUpperCase() }] }
          : { schemeCode: req.params.id.toUpperCase() }
      ).lean();
      if (!scheme) {
        throw new NotFoundError(`Scheme '${req.params.id}' not found`);
      }
      filter.schemeId = scheme._id;
    } else if (schemeCode) {
      filter.schemeCode = String(schemeCode).toUpperCase();
    }

    if (reviewStatus) {
      filter.reviewStatus = String(reviewStatus).toUpperCase();
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));

    const [total, items] = await Promise.all([
      SchemeFeedbackModel.countDocuments(filter),
      SchemeFeedbackModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
    ]);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: items,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateFeedbackReview = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      throw new AuthenticationError('Administrator privileges required');
    }

    const { feedbackId } = req.params;
    if (!Types.ObjectId.isValid(feedbackId)) {
      throw new ValidationError('Invalid feedback ID');
    }

    const parsed = updateFeedbackReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid feedback review update', parsed.error.errors);
    }

    const existing = await SchemeFeedbackModel.findById(feedbackId);
    if (!existing) {
      throw new NotFoundError(`Feedback record '${feedbackId}' not found`);
    }

    const beforeStatus = existing.reviewStatus;
    existing.reviewStatus = parsed.data.reviewStatus;
    if (parsed.data.adminNotes !== undefined) {
      existing.adminNotes = parsed.data.adminNotes;
    }
    existing.reviewedBy = req.user.id;
    existing.reviewedAt = new Date();
    await existing.save();

    await AuditLogModel.create({
      userId: req.user.id,
      userEmail: req.user.email,
      role: req.user.role,
      action: AuditAction.FEEDBACK_REVIEWED,
      entityType: 'SCHEME_FEEDBACK',
      entityId: String(existing._id),
      before: { reviewStatus: beforeStatus },
      after: { reviewStatus: existing.reviewStatus },
      ipAddress: req.ip,
    });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: existing,
    });
  } catch (error) {
    next(error);
  }
};
