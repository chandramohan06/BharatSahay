import mongoose from 'mongoose';
import { env } from '../config/env';
import { UserModel } from '../models/User.model';
import { UserRole } from '@bharatsahay/shared';
import logger from '../utils/logger';

export const seedAdmin = async (): Promise<void> => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD || env.ADMIN_PASSWORD;

    if (!adminEmail) {
      throw new Error('ADMIN_EMAIL environment variable is required to seed the admin user.');
    }

    if (!adminPassword || adminPassword === 'CHANGE_ME' || adminPassword.length < 8) {
      throw new Error(
        'ADMIN_PASSWORD environment variable must be explicitly set (at least 8 characters, not CHANGE_ME) to seed the admin user.'
      );
    }

    const existingAdmin = await UserModel.findOne({ email: adminEmail.toLowerCase() });
    if (existingAdmin) {
      logger.info(`Admin user '${adminEmail}' already exists. Skipping admin creation.`);
      return;
    }

    await UserModel.create({
      fullName: 'System Administrator',
      email: adminEmail,
      password: adminPassword,
      role: UserRole.ADMIN,
    });

    logger.info(`Successfully provisioned development admin user: ${adminEmail}`);
  } catch (error) {
    logger.error('Error seeding admin user:', error);
    throw error;
  }
};

if (require.main === module) {
  mongoose
    .connect(env.MONGODB_URI)
    .then(async () => {
      await seedAdmin();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      logger.error('MongoDB connection error in seedAdmin:', err);
      process.exit(1);
    });
}
