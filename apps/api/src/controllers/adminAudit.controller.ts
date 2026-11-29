import { Request, Response, NextFunction } from 'express';
import { AuditLogModel } from '../models/AuditLog.model';

export const getAuditLogs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { action, entityType, userId, limit = 50 } = req.query;
    const filter: Record<string, unknown> = {};

    if (action) filter.action = String(action);
    if (entityType) filter.entityType = String(entityType);
    if (userId) filter.userId = String(userId);

    const logs = await AuditLogModel.find(filter)
      .sort({ timestamp: -1 })
      .limit(Number(limit))
      .lean();

    res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};
