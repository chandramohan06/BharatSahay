import mongoose from 'mongoose';
import { Request, Response, NextFunction } from 'express';
import { createSourceSchema, updateSourceSchema } from '@bharatsahay/validation';
import { SourceModel } from '../models/Source.model';
import { SourceStatus, AuditAction, IApiResponse } from '@bharatsahay/shared';
import { ValidationError, NotFoundError, ConflictError } from '../errors/AppError';
import { logAuditAction } from '../utils/auditLogger';

const getSourceFilter = (id: string) => {
  return mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { sourceId: id }] }
    : { sourceId: id };
};

export const createSource = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseResult = createSourceSchema.safeParse(req.body);
    if (!parseResult.success) {
      throw new ValidationError('Validation failed for source data', parseResult.error.errors);
    }

    const existingUrl = await SourceModel.findOne({ officialUrl: parseResult.data.officialUrl });
    if (existingUrl) {
      throw new ConflictError(`Source with official URL '${parseResult.data.officialUrl}' already exists.`);
    }

    const sourceId = `src_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const source = await SourceModel.create({
      ...parseResult.data,
      sourceId,
    });

    await logAuditAction({
      req,
      action: AuditAction.SOURCE_CREATED,
      entityType: 'SOURCE',
      entityId: source.sourceId,
      after: source.toObject(),
    });

    const response: IApiResponse = {
      success: true,
      data: source,
      message: 'Official source registered successfully',
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

export const getSources = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, organization, state, search } = req.query;
    const filter: Record<string, unknown> = {};

    if (status) filter.status = status;
    if (organization) filter.organization = { $regex: String(organization), $options: 'i' };
    if (state) filter.state = { $regex: String(state), $options: 'i' };
    if (search) {
      filter.$or = [
        { name: { $regex: String(search), $options: 'i' } },
        { officialUrl: { $regex: String(search), $options: 'i' } },
        { organization: { $regex: String(search), $options: 'i' } },
      ];
    }

    const sources = await SourceModel.find(filter).sort({ createdAt: -1 }).lean();
    res.status(200).json({
      success: true,
      data: sources,
    });
  } catch (error) {
    next(error);
  }
};

export const getSourceById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const source = await SourceModel.findOne(getSourceFilter(id));
    if (!source) {
      throw new NotFoundError(`Source '${id}' not found`);
    }

    res.status(200).json({
      success: true,
      data: source,
    });
  } catch (error) {
    next(error);
  }
};

export const updateSource = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const parseResult = updateSourceSchema.safeParse(req.body);
    if (!parseResult.success) {
      throw new ValidationError('Validation failed for source update', parseResult.error.errors);
    }

    const source = await SourceModel.findOne(getSourceFilter(id));
    if (!source) {
      throw new NotFoundError(`Source '${id}' not found`);
    }

    const beforeObj = source.toObject();
    Object.assign(source, parseResult.data);
    await source.save();

    await logAuditAction({
      req,
      action: AuditAction.SOURCE_UPDATED,
      entityType: 'SOURCE',
      entityId: source.sourceId,
      before: beforeObj,
      after: source.toObject(),
    });

    res.status(200).json({
      success: true,
      data: source,
      message: 'Source updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const verifySource = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const source = await SourceModel.findOne(getSourceFilter(id));
    if (!source) {
      throw new NotFoundError(`Source '${id}' not found`);
    }

    const beforeObj = source.toObject();
    source.status = SourceStatus.VERIFIED_OFFICIAL;
    source.lastCheckedAt = new Date();
    await source.save();

    await logAuditAction({
      req,
      action: AuditAction.SOURCE_VERIFIED,
      entityType: 'SOURCE',
      entityId: source.sourceId,
      before: beforeObj,
      after: source.toObject(),
    });

    res.status(200).json({
      success: true,
      data: source,
      message: 'Source status updated to VERIFIED_OFFICIAL',
    });
  } catch (error) {
    next(error);
  }
};
