import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { EJSON } from 'bson';
import { BackupManifest } from './backupDatabase';

function sanitizeDbIdentity(uri: string): { host: string; database: string; isAtlas: boolean } {
  const normalized = uri.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://');
  const parsed = new URL(normalized);
  return {
    host: parsed.hostname,
    database: parsed.pathname.replace(/^\//, '').split('?')[0] || 'bharatsahay',
    isAtlas: uri.includes('mongodb+srv://'),
  };
}

export async function verifyAndRestoreBackup(
  backupDir: string,
  targetUri: string,
  options: { confirmProduction?: boolean; cleanStaging?: boolean } = {}
): Promise<{
  verifiedFiles: number;
  restoredCollections: Record<string, number>;
}> {
  const manifestPath = path.join(backupDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Backup manifest not found at ${manifestPath}`);
  }

  const manifest: BackupManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const targetIdentity = sanitizeDbIdentity(targetUri);

  // Safety Guard: Refuse restoring over Atlas or production DB without explicit confirmation
  if ((targetIdentity.isAtlas || process.env.NODE_ENV === 'production') && !options.confirmProduction) {
    throw new Error(
      `SAFETY BLOCK: Refusing to restore onto Atlas/production database (${targetIdentity.host}/${targetIdentity.database}) without --confirm-production`
    );
  }

  // 1. Verify integrity checksums of all backup files BEFORE writing anything
  let verifiedFiles = 0;
  const parsedCollections: { name: string; documents: any[]; indexes: any[] }[] = [];

  for (const colMeta of manifest.collections) {
    const filePath = path.join(backupDir, colMeta.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing collection backup file: ${filePath}`);
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const actualHash = crypto.createHash('sha256').update(raw).digest('hex');
    if (actualHash !== colMeta.sha256) {
      throw new Error(`Checksum mismatch in ${colMeta.file}! Expected ${colMeta.sha256}, got ${actualHash}`);
    }

    const parsed = EJSON.parse(raw) as { documents: any[]; indexes: any[] };
    if (parsed.documents.length !== colMeta.count) {
      throw new Error(`Count mismatch in ${colMeta.file}! Expected ${colMeta.count}, got ${parsed.documents.length}`);
    }
    parsedCollections.push({
      name: colMeta.collection,
      documents: parsed.documents,
      indexes: parsed.indexes || [],
    });
    verifiedFiles++;
  }

  // 2. Restore into target database
  await mongoose.connect(targetUri);
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Failed to connect to target database');
  }

  const restoredCollections: Record<string, number> = {};

  try {
    for (const colData of parsedCollections) {
      const col = db.collection(colData.name);

      if (options.cleanStaging && !targetIdentity.isAtlas && targetIdentity.database.includes('staging')) {
        await col.deleteMany({});
      }

      if (colData.documents.length > 0) {
        for (const doc of colData.documents) {
          await col.updateOne({ _id: doc._id }, { $setOnInsert: doc }, { upsert: true });
        }
      }

      // Restore custom indexes
      for (const idx of colData.indexes) {
        if (idx.name === '_id_') continue;
        const idxOpts: Record<string, unknown> = { name: idx.name };
        if (idx.unique) idxOpts.unique = true;
        if (idx.sparse) idxOpts.sparse = true;
        await col.createIndex(idx.key, idxOpts).catch(() => {});
      }

      restoredCollections[colData.name] = await col.countDocuments();
    }

    return { verifiedFiles, restoredCollections };
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  const backupDirArg = process.argv.find((a) => a.startsWith('--backup='))?.split('=')[1];
  const uriArg = process.argv.find((a) => a.startsWith('--uri='))?.split('=')[1];
  const cleanStaging = process.argv.includes('--clean-staging');
  const confirmProduction = process.argv.includes('--confirm-production');

  if (!backupDirArg || !uriArg) {
    console.error('Usage: ts-node restoreDatabase.ts --backup=<dir> --uri=<targetUri> [--clean-staging]');
    process.exit(1);
  }

  verifyAndRestoreBackup(backupDirArg, uriArg, { cleanStaging, confirmProduction })
    .then((res) => {
      console.log('\n=== BACKUP VERIFY & RESTORE COMPLETED ===');
      console.log(`Files Verified: ${res.verifiedFiles}`);
      console.log('Restored Counts:', res.restoredCollections);
      console.log('=========================================\n');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Restore failed:', err);
      process.exit(1);
    });
}
