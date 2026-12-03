import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { schemeQuerySchema } from '@bharatsahay/validation';
import { SchemeService } from '../services/schemeService';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { SourceModel } from '../models/Source.model';
import { SchemeStatus, SchemeVersionStatus, SourceStatus } from '@bharatsahay/shared';
import { NotFoundError, ValidationError } from '../errors/AppError';

export const getPublicSchemes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseQuery = schemeQuerySchema.safeParse(req.query);
    if (!parseQuery.success) {
      throw new ValidationError('Invalid query parameters', parseQuery.error.errors);
    }

    // strictly query PUBLISHED schemes
    const result = await SchemeService.querySchemes(parseQuery.data, true);
    res.status(200).json({
      success: true,
      data: result.schemes,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const getPublicSchemeById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    // strictly find PUBLISHED scheme
    const filter = Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { schemeCode: id.toUpperCase() }], status: SchemeStatus.PUBLISHED }
      : { schemeCode: id.toUpperCase(), status: SchemeStatus.PUBLISHED };

    const scheme = await SchemeModel.findOne(filter).populate('currentVersionId').lean();

    if (!scheme) {
      throw new NotFoundError(`Published scheme '${id}' not found`);
    }

    // Fetch approved version details
    let currentVersion = null;
    if (scheme.currentVersionId) {
      currentVersion = await SchemeVersionModel.findOne({
        _id: scheme.currentVersionId,
        status: SchemeVersionStatus.APPROVED,
      }).lean();
    }

    res.status(200).json({
      success: true,
      data: {
        ...scheme,
        currentVersion,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCategories = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const categories = await SchemeModel.distinct('category', { status: SchemeStatus.PUBLISHED });
    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

export const getStates = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const states = await SchemeModel.distinct('state', {
      status: SchemeStatus.PUBLISHED,
      state: { $ne: null },
    });
    res.status(200).json({
      success: true,
      data: states.filter(Boolean),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Unified 8-section payload for the Scheme Details Page (/schemes/:id).
 * Strictly enforces APPROVED version + VERIFIED_OFFICIAL sources and NEVER exposes private citizen feedback.
 */
export const getPublicSchemeDetails = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const filter = Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { schemeCode: id.toUpperCase() }], status: SchemeStatus.PUBLISHED }
      : { schemeCode: id.toUpperCase(), status: SchemeStatus.PUBLISHED };

    const scheme = await SchemeModel.findOne(filter).lean();
    if (!scheme) {
      throw new NotFoundError(`Published scheme '${id}' not found`);
    }

    let currentVersion: any = null;
    if (scheme.currentVersionId) {
      currentVersion = await SchemeVersionModel.findOne({
        _id: scheme.currentVersionId,
        status: SchemeVersionStatus.APPROVED,
      }).lean();
    }

    if (!currentVersion) {
      currentVersion = await SchemeVersionModel.findOne({
        schemeId: scheme._id,
        status: SchemeVersionStatus.APPROVED,
      })
        .sort({ versionNumber: -1 })
        .lean();
    }

    const versionSourceIds: string[] = Array.isArray(currentVersion?.officialSources)
      ? currentVersion.officialSources.map((s: any) => s.sourceId).filter(Boolean)
      : [];
    const allSourceIds = Array.from(new Set([...(scheme.officialSourceIds || []), ...versionSourceIds]));

    const verifiedSources =
      allSourceIds.length > 0
        ? await SourceModel.find({
            sourceId: { $in: allSourceIds },
            status: SourceStatus.VERIFIED_OFFICIAL,
          })
            .select('sourceId name organization department state sourceType officialUrl description sourceAuthority lastVerifiedAt')
            .lean()
        : [];

    res.status(200).json({
      success: true,
      data: {
        scheme: {
          ...scheme,
          currentVersion,
        },
        currentVersion,
        sources: verifiedSources,
        feedbackPolicy: {
          canSubmit: true,
          privateFeedbackAdminOnly: true,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
