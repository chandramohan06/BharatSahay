import { Request } from 'express';
import { AuditLogModel } from '../models/AuditLog.model';
import { AuditAction, UserRole } from '@bharatsahay/shared';
import logger from './logger';

export interface LogAuditOptions {
  req?: Request;
  userId?: string;
  userEmail?: string;
  role?: UserRole;
  action: AuditAction;
  entityType: 'SCHEME' | 'SCHEME_VERSION' | 'SOURCE' | 'DOCUMENT' | 'INGESTION_JOB';
  entityId: string;
  before?: unknown;
  after?: unknown;
}

export const logAuditAction = async (options: LogAuditOptions): Promise<void> => {
  try {
    const userId = options.req?.user?.id || options.userId || 'SYSTEM';
    const userEmail = options.req?.user?.email || options.userEmail;
    const role = options.req?.user?.role || options.role || UserRole.ADMIN;
    const ipAddress = options.req?.ip || options.req?.socket?.remoteAddress;

    await AuditLogModel.create({
      userId,
      userEmail,
      role,
      action: options.action,
      entityType: options.entityType,
      entityId: options.entityId,
      before: options.before,
      after: options.after,
      timestamp: new Date(),
      ipAddress,
    });
  } catch (error) {
    logger.error('Failed to save audit log record:', error);
  }
};
