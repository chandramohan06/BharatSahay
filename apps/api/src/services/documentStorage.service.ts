import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { ValidationError, AppError } from '../errors/AppError';

export interface IFileValidationResult {
  valid: boolean;
  fileHash: string;
  mimeType: string;
  fileSize: number;
  sanitizedFileName: string;
  storageReference: string;
  fullPath: string;
}

export interface IFileScanner {
  scanBuffer(buffer: Buffer, filename: string): Promise<{ clean: boolean; threat?: string }>;
}

export class MockFileScanner implements IFileScanner {
  async scanBuffer(buffer: Buffer, _filename: string): Promise<{ clean: boolean; threat?: string }> {
    // EICAR test string or simulated malware signature check
    const content = buffer.toString('utf-8', 0, Math.min(buffer.length, 1024));
    if (content.includes('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*')) {
      return { clean: false, threat: 'EICAR_TEST_VIRUS' };
    }
    return { clean: true };
  }
}

export class DocumentStorageService {
  private storageDir: string;
  private scanner: IFileScanner;
  private readonly maxSizeBytes: number;

  constructor(
    storageDir = path.resolve(__dirname, '../../uploads/temp_documents'),
    scanner: IFileScanner = new MockFileScanner()
  ) {
    this.storageDir = storageDir;
    this.scanner = scanner;
    this.maxSizeBytes = (env.DOCUMENT_MAX_SIZE_MB || 10) * 1024 * 1024;
    this.ensureDirectoryExists();
  }

  private ensureDirectoryExists(): void {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
  }

  /**
   * Sanitizes filename to prevent path traversal, control chars, and stored XSS.
   */
  public sanitizeFileName(originalName: string): string {
    const base = path.basename(originalName);
    // Strip dangerous characters, keep only alphanumerics, dots, underscores, dashes
    const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_');
    return cleaned.substring(0, 100) || 'document.pdf';
  }

  /**
   * Validates file size, MIME type, magic bytes, and scans for malware.
   */
  public async validateAndStore(
    buffer: Buffer,
    originalName: string,
    claimedMimeType: string
  ): Promise<IFileValidationResult> {
    const fileSize = buffer.length;

    if (fileSize === 0) {
      throw new ValidationError('Uploaded file is empty (0 bytes)');
    }

    if (fileSize > this.maxSizeBytes) {
      throw new ValidationError(
        `File size (${(fileSize / (1024 * 1024)).toFixed(2)} MB) exceeds limit of ${env.DOCUMENT_MAX_SIZE_MB || 10} MB`
      );
    }

    // Magic Byte validation
    const detectedMime = this.detectMimeFromSignature(buffer);
    if (!detectedMime) {
      throw new ValidationError(
        'File signature validation failed. Only genuine PDF, JPEG, and PNG documents are allowed.'
      );
    }

    // Verify claimed MIME matches detected type
    const normalizedClaimed = claimedMimeType.toLowerCase().trim();
    if (
      normalizedClaimed !== detectedMime &&
      !(normalizedClaimed === 'image/jpg' && detectedMime === 'image/jpeg')
    ) {
      logger.warn(`MIME mismatch detected: claimed="${claimedMimeType}", detected="${detectedMime}"`);
      // Use detected MIME for safety
    }

    // Malware scanning
    const scanResult = await this.scanner.scanBuffer(buffer, originalName);
    if (!scanResult.clean) {
      logger.warn(`Security alert: Malware scanner rejected file "${this.sanitizeFileName(originalName)}": ${scanResult.threat}`);
      throw new AppError('File security scan failed. File contains malicious content.', 400, 'MALICIOUS_FILE_DETECTED');
    }

    // Compute SHA-256
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Generate cryptographically random storage reference (no path traversal)
    const storageReference = `doc_${Date.now()}_${crypto.randomBytes(12).toString('hex')}.dat`;
    const fullPath = path.join(this.storageDir, storageReference);

    // Write file securely
    await fs.promises.writeFile(fullPath, buffer, { mode: 0o600 });

    const sanitizedFileName = this.sanitizeFileName(originalName);

    return {
      valid: true,
      fileHash,
      mimeType: detectedMime,
      fileSize,
      sanitizedFileName,
      storageReference,
      fullPath,
    };
  }

  /**
   * Detects MIME type by inspecting leading magic bytes.
   */
  public detectMimeFromSignature(buffer: Buffer): string | null {
    if (buffer.length < 4) return null;

    // PDF: %PDF- (0x25 0x50 0x44 0x46)
    if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
      return 'application/pdf';
    }

    // PNG: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return 'image/png';
    }

    // JPEG: 0xFF 0xD8 0xFF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }

    return null;
  }

  /**
   * Retrieves file buffer securely by storage reference.
   */
  public async getFileBuffer(storageReference: string): Promise<Buffer> {
    // Prevent path traversal
    const safeRef = path.basename(storageReference);
    const fullPath = path.join(this.storageDir, safeRef);

    if (!fs.existsSync(fullPath)) {
      throw new AppError('Underlying document storage file not found or expired', 404, 'FILE_NOT_FOUND');
    }

    return fs.promises.readFile(fullPath);
  }

  /**
   * Deletes temporary document from disk securely.
   */
  public async deleteFile(storageReference: string): Promise<void> {
    try {
      const safeRef = path.basename(storageReference);
      const fullPath = path.join(this.storageDir, safeRef);
      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
      }
    } catch (err) {
      logger.warn(`Failed to unlink storageReference "${storageReference}":`, err);
    }
  }

  public getStorageDirectory(): string {
    return this.storageDir;
  }
}

export const documentStorageService = new DocumentStorageService();
