import jwt from 'jsonwebtoken';
import { userRepository, UserRepository } from '../repositories/user.repository';
import { env } from '../config/env';
import { AppError, AuthenticationError, ValidationError } from '../errors/AppError';
import { RegisterInput, LoginInput } from '@bharatsahay/validation';
import { IAuthResponse, IUser, UserRole } from '@bharatsahay/shared';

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

    const isPasswordValid = await user.comparePassword(input.password);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password');
    }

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
}

export const authService = new AuthService();
