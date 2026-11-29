import { Request, Response, NextFunction } from 'express';
import { createIngestionJobSchema } from '@bharatsahay/validation';
import { IngestionService } from '../services/ingestionService';
import { IngestionJobModel } from '../models/IngestionJob.model';
import { ValidationError, NotFoundError } from '../errors/AppError';

export const createIngestionJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseResult = createIngestionJobSchema.safeParse(req.body);
    if (!parseResult.success) {
      throw new ValidationError('Validation failed for ingestion job payload', parseResult.error.errors);
    }

    const job = await IngestionService.createJob(parseResult.data);
    res.status(201).json({
      success: true,
      data: job,
      message: 'Ingestion job created successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getIngestionJobs = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const jobs = await IngestionJobModel.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({
      success: true,
      data: jobs,
    });
  } catch (error) {
    next(error);
  }
};

export const getIngestionJobById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const job = await IngestionJobModel.findOne({ $or: [{ _id: id }, { jobId: id }] }).lean();
    if (!job) {
      throw new NotFoundError(`Ingestion job '${id}' not found`);
    }

    res.status(200).json({
      success: true,
      data: job,
    });
  } catch (error) {
    next(error);
  }
};
