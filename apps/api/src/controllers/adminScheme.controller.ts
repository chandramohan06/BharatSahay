import { Request, Response, NextFunction } from 'express';
import {
  createSchemeSchema,
  updateSchemeSchema,
  createSchemeVersionSchema,
  schemeQuerySchema,
} from '@bharatsahay/validation';
import { SchemeService } from '../services/schemeService';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { AuditAction, IApiResponse } from '@bharatsahay/shared';
import { ValidationError, NotFoundError } from '../errors/AppError';
import { logAuditAction } from '../utils/auditLogger';

export const createScheme = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseResult = createSchemeSchema.safeParse(req.body);
    if (!parseResult.success) {
      throw new ValidationError('Validation failed for scheme data', parseResult.error.errors);
    }

    const scheme = await SchemeService.createScheme(parseResult.data);

    await logAuditAction({
      req,
      action: AuditAction.SCHEME_CREATED,
      entityType: 'SCHEME',
      entityId: scheme.schemeCode,
      after: scheme.toObject(),
    });

    const response: IApiResponse = {
      success: true,
      data: scheme,
      message: 'Scheme draft created successfully',
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

export const getSchemes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseQuery = schemeQuerySchema.safeParse(req.query);
    if (!parseQuery.success) {
      throw new ValidationError('Invalid query parameters', parseQuery.error.errors);
    }

    const result = await SchemeService.querySchemes(parseQuery.data, false);
    res.status(200).json({
      success: true,
      data: result.schemes,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const getSchemeById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const scheme = await SchemeModel.findById(id).populate('currentVersionId').lean();
    if (!scheme) {
      throw new NotFoundError(`Scheme '${id}' not found`);
    }

    const versions = await SchemeVersionModel.find({ schemeId: scheme._id }).sort({ versionNumber: -1 }).lean();

    res.status(200).json({
      success: true,
      data: {
        ...scheme,
        versions,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateScheme = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const parseResult = updateSchemeSchema.safeParse(req.body);
    if (!parseResult.success) {
      throw new ValidationError('Validation failed for scheme update', parseResult.error.errors);
    }

    const beforeDoc = await SchemeModel.findById(id).lean();
    const scheme = await SchemeService.updateScheme(id, parseResult.data);

    await logAuditAction({
      req,
      action: AuditAction.SCHEME_UPDATED,
      entityType: 'SCHEME',
      entityId: scheme.schemeCode,
      before: beforeDoc || undefined,
      after: scheme.toObject(),
    });

    res.status(200).json({
      success: true,
      data: scheme,
      message: 'Scheme updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const createSchemeVersion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const parseResult = createSchemeVersionSchema.safeParse({
      ...req.body,
      schemeId: id,
    });

    if (!parseResult.success) {
      throw new ValidationError('Validation failed for scheme version data', parseResult.error.errors);
    }

    const version = await SchemeService.createSchemeVersion(id, parseResult.data, req.user?.id);

    await logAuditAction({
      req,
      action: AuditAction.SCHEME_UPDATED,
      entityType: 'SCHEME_VERSION',
      entityId: String(version._id),
      after: version.toObject(),
    });

    res.status(201).json({
      success: true,
      data: version,
      message: 'Scheme version created successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const submitVersionForReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, versionId } = req.params;
    const version = await SchemeService.submitVersionForReview(id, versionId);

    await logAuditAction({
      req,
      action: AuditAction.SCHEME_SUBMITTED_FOR_REVIEW,
      entityType: 'SCHEME_VERSION',
      entityId: String(version._id),
      after: version.toObject(),
    });

    res.status(200).json({
      success: true,
      data: version,
      message: 'Scheme version submitted for review',
    });
  } catch (error) {
    next(error);
  }
};

export const approveVersion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, versionId } = req.params;
    const version = await SchemeService.approveVersion(id, versionId, req.user?.id);

    await logAuditAction({
      req,
      action: AuditAction.SCHEME_APPROVED,
      entityType: 'SCHEME_VERSION',
      entityId: String(version._id),
      after: version.toObject(),
    });

    res.status(200).json({
      success: true,
      data: version,
      message: 'Scheme version approved successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const publishScheme = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const scheme = await SchemeService.publishScheme(id);

    await logAuditAction({
      req,
      action: AuditAction.SCHEME_PUBLISHED,
      entityType: 'SCHEME',
      entityId: scheme.schemeCode,
      after: scheme.toObject(),
    });

    res.status(200).json({
      success: true,
      data: scheme,
      message: 'Scheme published successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const archiveScheme = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const scheme = await SchemeService.archiveScheme(id);

    await logAuditAction({
      req,
      action: AuditAction.SCHEME_ARCHIVED,
      entityType: 'SCHEME',
      entityId: scheme.schemeCode,
      after: scheme.toObject(),
    });

    res.status(200).json({
      success: true,
      data: scheme,
      message: 'Scheme archived successfully',
    });
  } catch (error) {
    next(error);
  }
};
