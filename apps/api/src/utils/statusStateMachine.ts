import { SchemeStatus, SchemeVersionStatus } from '@bharatsahay/shared';
import { ValidationError } from '../errors/AppError';

/**
 * Valid Scheme Status Transitions:
 * DRAFT -> UNDER_REVIEW, ARCHIVED
 * UNDER_REVIEW -> DRAFT, APPROVED, ARCHIVED, SUSPENDED
 * APPROVED -> PUBLISHED, DRAFT, ARCHIVED
 * PUBLISHED -> ARCHIVED, SUSPENDED
 * SUSPENDED -> UNDER_REVIEW, ARCHIVED
 * ARCHIVED -> DRAFT
 */
const VALID_SCHEME_TRANSITIONS: Record<SchemeStatus, SchemeStatus[]> = {
  [SchemeStatus.DRAFT]: [SchemeStatus.UNDER_REVIEW, SchemeStatus.ARCHIVED],
  [SchemeStatus.UNDER_REVIEW]: [SchemeStatus.DRAFT, SchemeStatus.APPROVED, SchemeStatus.ARCHIVED, SchemeStatus.SUSPENDED],
  [SchemeStatus.APPROVED]: [SchemeStatus.PUBLISHED, SchemeStatus.DRAFT, SchemeStatus.ARCHIVED],
  [SchemeStatus.PUBLISHED]: [SchemeStatus.ARCHIVED, SchemeStatus.SUSPENDED],
  [SchemeStatus.SUSPENDED]: [SchemeStatus.UNDER_REVIEW, SchemeStatus.ARCHIVED],
  [SchemeStatus.ARCHIVED]: [SchemeStatus.DRAFT],
};

/**
 * Valid Scheme Version Transitions:
 * DRAFT -> REVIEW
 * REVIEW -> DRAFT, APPROVED
 * APPROVED -> SUPERSEDED
 * SUPERSEDED -> []
 */
const VALID_VERSION_TRANSITIONS: Record<SchemeVersionStatus, SchemeVersionStatus[]> = {
  [SchemeVersionStatus.DRAFT]: [SchemeVersionStatus.REVIEW],
  [SchemeVersionStatus.REVIEW]: [SchemeVersionStatus.DRAFT, SchemeVersionStatus.APPROVED],
  [SchemeVersionStatus.APPROVED]: [SchemeVersionStatus.SUPERSEDED],
  [SchemeVersionStatus.SUPERSEDED]: [],
};

export const validateSchemeStatusTransition = (currentStatus: SchemeStatus, targetStatus: SchemeStatus): void => {
  if (currentStatus === targetStatus) return;
  const allowed = VALID_SCHEME_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    throw new ValidationError(
      `Invalid scheme status transition from '${currentStatus}' to '${targetStatus}'. Allowed target statuses: [${allowed.join(', ')}]`
    );
  }
};

export const validateVersionStatusTransition = (
  currentStatus: SchemeVersionStatus,
  targetStatus: SchemeVersionStatus
): void => {
  if (currentStatus === targetStatus) return;
  const allowed = VALID_VERSION_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    throw new ValidationError(
      `Invalid version status transition from '${currentStatus}' to '${targetStatus}'. Allowed target statuses: [${allowed.join(', ')}]`
    );
  }
};
