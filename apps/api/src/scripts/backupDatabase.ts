import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { EJSON } from 'bson';
import { env } from '../config/env';

export interface CollectionBackupMeta {
  collection: string;
  count: number;
  sha256: string;
  file: string;
  indexCount: number;
}

export interface BackupManifest {
  createdAt: string;
  environment: string;
  host: string;
  database: string;
  isAtlas: boolean;
  collections: CollectionBackupMeta[];
  identifiers: {
    userEmails: { id: string; email: string; role: string }[];
    schemeCodes: string[];
    sourceIds: string[];
    ingestionJobIds: string[];
  };
}

function sanitizeDbIdentity(uri: string): { host: string; database: string; isAtlas: boolean } {
  const normalized = uri.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://');
  const parsed = new URL(normalized);
  return {
    host: parsed.hostname,
    database: parsed.pathname.replace(/^\//, '').split('?')[0] || 'bharatsahay',
    isAtlas: uri.includes('mongodb+srv://'),
  };
}

export async function createDatabaseBackup(mongoUri: string, outBaseDir?: string): Promise<{
  backupDir: string;
  manifest: BackupManifest;
}> {
  const identity = sanitizeDbIdentity(mongoUri);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const rootDir = outBaseDir || path.resolve(__dirname, '../../../../backups');
  const backupDir = path.join(rootDir, `${identity.database}-${timestamp}`);

  fs.mkdirSync(backupDir, { recursive: true });

  await mongoose.connect(mongoUri);
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Failed to acquire MongoDB database handle');
  }

  try {
    const collections = await db.listCollections().toArray();
    const colMetas: CollectionBackupMeta[] = [];

    for (const colInfo of collections) {
      const colName = colInfo.name;
      if (colName.startsWith('system.')) continue;

      const col = db.collection(colName);
      const docs = await col.find({}).toArray();
      const indexes = await col.indexes();

      const payload = EJSON.stringify({ documents: docs, indexes }, undefined, 2);
      const fileName = `${colName}.ejson`;
      const filePath = path.join(backupDir, fileName);
      fs.writeFileSync(filePath, payload, 'utf8');

      const sha256 = crypto.createHash('sha256').update(payload).digest('hex');
      colMetas.push({
        collection: colName,
        count: docs.length,
        sha256,
        file: fileName,
        indexCount: indexes.length,
      });
    }

    const users = await db
      .collection('users')
      .find({}, { projection: { _id: 1, email: 1, role: 1 } })
      .toArray();
    const schemes = await db
      .collection('schemes')
      .find({}, { projection: { schemeCode: 1 } })
      .toArray();
    const sources = await db
      .collection('sources')
      .find({}, { projection: { sourceId: 1 } })
      .toArray();
    const jobs = await db
      .collection('ingestion_jobs')
      .find({}, { projection: { jobId: 1 } })
      .toArray();

    const manifest: BackupManifest = {
      createdAt: new Date().toISOString(),
      environment: env.NODE_ENV,
      host: identity.host,
      database: identity.database,
      isAtlas: identity.isAtlas,
      collections: colMetas,
      identifiers: {
        userEmails: users.map((u) => ({
          id: String(u._id),
          email: String(u.email),
          role: String(u.role),
        })),
        schemeCodes: schemes.map((s) => String(s.schemeCode)),
        sourceIds: sources.map((s) => String(s.sourceId)),
        ingestionJobIds: jobs.map((j) => String(j.jobId)),
      },
    };

    fs.writeFileSync(path.join(backupDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

    return { backupDir, manifest };
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  const uriArg = process.argv.find((a) => a.startsWith('--uri='))?.split('=')[1];
  const targetUri = uriArg || process.env.BACKUP_MONGODB_URI || env.MONGODB_URI;

  createDatabaseBackup(targetUri)
    .then(({ backupDir, manifest }) => {
      console.log('\n=== DATABASE BACKUP COMPLETED ===');
      console.log(`Environment: ${manifest.environment}`);
      console.log(`Host:        ${manifest.host}`);
      console.log(`Database:    ${manifest.database}`);
      console.log(`Backup Dir:  ${backupDir}`);
      console.log('Collections:');
      for (const c of manifest.collections) {
        console.log(`  - ${c.collection}: ${c.count} docs, ${c.indexCount} indexes (sha256: ${c.sha256.slice(0, 12)}...)`);
      }
      console.log('=================================\n');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Backup failed:', err);
      process.exit(1);
    });
}
