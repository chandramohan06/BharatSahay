import { Router } from 'express';
import multer from 'multer';
import { documentController } from '../controllers/document.controller';
import { authenticateJwt } from '../middleware/auth';
import {
  documentUploadRateLimiter,
  documentProcessRateLimiter,
} from '../middleware/rateLimiter';
import { ValidationError } from '../errors/AppError';
import { env } from '../config/env';

const router = Router();

// Configure Multer in-memory upload with strict limits
const maxSizeBytes = (env.DOCUMENT_MAX_SIZE_MB || 10) * 1024 * 1024;
const allowedMimes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxSizeBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (allowedMimes.includes(file.mimetype.toLowerCase())) {
      cb(null, true);
    } else {
      cb(
        new ValidationError(
          `Invalid file format (${file.mimetype}). Only PDF, JPEG, and PNG documents are allowed.`
        )
      );
    }
  },
});

// All document endpoints strictly require authenticated citizen access (IDOR protected)
router.use(authenticateJwt);

// Upload citizen document
router.post(
  '/upload',
  documentUploadRateLimiter,
  upload.single('file'),
  (req, res, next) => documentController.handleUpload(req, res, next)
);

// List citizen's documents
router.get('/', (req, res, next) =>
  documentController.handleGetDocuments(req, res, next)
);

// Get single document
router.get('/:id', (req, res, next) =>
  documentController.handleGetDocumentById(req, res, next)
);

// Trigger processing & OCR
router.post(
  '/:id/process',
  documentProcessRateLimiter,
  (req, res, next) => documentController.handleProcess(req, res, next)
);

// Get extracted fields & confidence
router.get('/:id/extraction', (req, res, next) =>
  documentController.handleGetExtraction(req, res, next)
);

// Verify extracted fields
router.post('/:id/verify', (req, res, next) =>
  documentController.handleVerify(req, res, next)
);

// Reject extraction
router.post('/:id/reject', (req, res, next) =>
  documentController.handleReject(req, res, next)
);

// Delete document securely
router.delete('/:id', (req, res, next) =>
  documentController.handleDelete(req, res, next)
);

// Evaluate scheme eligibility using verified document profile
router.post('/:id/evaluate-eligibility', (req, res, next) =>
  documentController.handleEvaluateEligibility(req, res, next)
);

export default router;
