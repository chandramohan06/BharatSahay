import { Router } from 'express';
import { authenticateJwt, authorizeRoles } from '../middleware/auth';
import { UserRole } from '@bharatsahay/shared';
import * as adminSourceController from '../controllers/adminSource.controller';
import * as adminSchemeController from '../controllers/adminScheme.controller';
import * as adminDocumentController from '../controllers/adminDocument.controller';
import * as adminIngestionController from '../controllers/adminIngestion.controller';
import * as adminAuditController from '../controllers/adminAudit.controller';
import {
  getAdminSchemeFeedback,
  updateFeedbackReview,
} from '../controllers/schemeFeedback.controller';

const router = Router();

// Protect ALL admin endpoints: JWT authentication + ADMIN role authorization
router.use(authenticateJwt);
router.use(authorizeRoles(UserRole.ADMIN));

// Sources APIs
router.get('/sources', adminSourceController.getSources);
router.post('/sources', adminSourceController.createSource);
router.get('/sources/:id', adminSourceController.getSourceById);
router.patch('/sources/:id', adminSourceController.updateSource);
router.post('/sources/:id/verify', adminSourceController.verifySource);

// Schemes APIs
router.get('/schemes', adminSchemeController.getSchemes);
router.post('/schemes', adminSchemeController.createScheme);
router.get('/schemes/:id', adminSchemeController.getSchemeById);
router.patch('/schemes/:id', adminSchemeController.updateScheme);

// Scheme Versioning & Status Workflow APIs
router.post('/schemes/:id/versions', adminSchemeController.createSchemeVersion);
router.post('/schemes/:id/versions/:versionId/submit', adminSchemeController.submitVersionForReview);
router.post('/schemes/:id/versions/:versionId/approve', adminSchemeController.approveVersion);
router.post('/schemes/:id/publish', adminSchemeController.publishScheme);
router.post('/schemes/:id/archive', adminSchemeController.archiveScheme);

// Document Ingestion APIs
router.get('/documents', adminDocumentController.getDocuments);
router.post('/documents/ingest', adminDocumentController.ingestDocument);
router.get('/documents/:id', adminDocumentController.getDocumentById);

// Ingestion Jobs APIs
router.get('/ingestion/jobs', adminIngestionController.getIngestionJobs);
router.post('/ingestion/jobs', adminIngestionController.createIngestionJob);
router.get('/ingestion/jobs/:id', adminIngestionController.getIngestionJobById);

// Audit Logs API
router.get('/audit-logs', adminAuditController.getAuditLogs);

// Citizen Feedback Review APIs (Strictly ADMIN only)
router.get('/feedback', getAdminSchemeFeedback);
router.patch('/feedback/:feedbackId', updateFeedbackReview);

export default router;
