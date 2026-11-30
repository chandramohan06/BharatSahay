import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { userRepository, UserRepository } from '../repositories/user.repository';
import { env } from '../config/env';
import { AppError, AuthenticationError, ValidationError } from '../errors/AppError';
import { RegisterInput, LoginInput } from '@bharatsahay/validation';
import { IAuthResponse, IUser, UserRole } from '@bharatsahay/shared';
import { UserModel } from '../models/User.model';

export class AuthService {
  constructor(private userRepo: UserRepository = userRepository) {}

  public generateToken(user: { id: string; email: string; role: UserRole }): string {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      env.JWT_SECRET,
      {
        expiresIn: env.JWT_EXPIRES_IN,
      } as jwt.SignOptions
    );
  }

  public formatUser(doc: { _id: unknown; fullName: string; email: string; role: UserRole; createdAt: Date; updatedAt: Date }): IUser {
    return {
      id: String(doc._id),
      fullName: doc.fullName,
      email: doc.email,
      role: doc.role,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  async register(input: RegisterInput): Promise<IAuthResponse> {
    const existingUser = await this.userRepo.findByEmail(input.email);
    if (existingUser) {
      throw new ValidationError('A user with this email address already exists');
    }

    const createdUser = await this.userRepo.create({
      fullName: input.fullName,
      email: input.email,
      password: input.password,
      role: UserRole.CITIZEN,
    });

    const userDto = this.formatUser(createdUser);
    const token = this.generateToken({
      id: userDto.id,
      email: userDto.email,
      role: userDto.role,
    });

    return { user: userDto, token };
  }

  async login(input: LoginInput): Promise<IAuthResponse> {
    const user = await this.userRepo.findByEmail(input.email, true);
    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Brute-force protection: check if account is temporarily locked
    if (user.isLocked()) {
      throw new AuthenticationError(
        'Account temporarily locked due to too many failed login attempts. Please try again after 15 minutes.'
      );
    }

    const isPasswordValid = await user.comparePassword(input.password);
    if (!isPasswordValid) {
      await user.incrementLoginAttempts();
      throw new AuthenticationError('Invalid email or password');
    }

    // Reset failed attempts on successful login
    await user.resetLoginAttempts();

    const userDto = this.formatUser(user);
    const token = this.generateToken({
      id: userDto.id,
      email: userDto.email,
      role: userDto.role,
    });

    return { user: userDto, token };
  }

  async getProfile(userId: string): Promise<IUser> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new AppError('User profile not found', 404, 'NOT_FOUND');
    }
    return this.formatUser(user);
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const successMessage = 'If an account with that email exists, a password reset link has been sent.';
    const user = await this.userRepo.findByEmail(email);

    if (!user) {
      // Always return success to prevent email enumeration
      return { message: successMessage };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await (user as any).updateOne({
      $set: {
        passwordResetToken: hashedToken,
        passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    // Email integration deferred to later phase.
    // In production, the resetToken would be sent via email.
    return { message: successMessage };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await UserModel.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires +password');

    if (!user) {
      throw new AuthenticationError('Invalid or expired password reset token');
    }

    user.password = newPassword;
    user.passwordResetToken = undefined as any;
    user.passwordResetExpires = undefined as any;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined as any;
    await user.save();

    return { message: 'Password has been reset successfully. You can now log in with your new password.' };
  }
}

export const authService = new AuthService();
