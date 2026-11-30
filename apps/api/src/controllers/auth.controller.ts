import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { registerSchema, loginSchema } from '@bharatsahay/validation';
import { authService } from '../services/auth.service';
import { ValidationError } from '../errors/AppError';
import { HTTP_STATUS } from '@bharatsahay/config';
import { IApiResponse, IAuthResponse, IUser } from '@bharatsahay/shared';
import { ZodError } from 'zod';

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      const details = (parseResult.error as ZodError).errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      throw new ValidationError('Validation failed for registration data', details);
    }

    const authResult = await authService.register(parseResult.data);
    const response: IApiResponse<IAuthResponse> = {
      success: true,
      data: authResult,
      message: 'User registered successfully',
    };

    res.status(HTTP_STATUS.CREATED).json(response);
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      const details = (parseResult.error as ZodError).errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      throw new ValidationError('Validation failed for login credentials', details);
    }

    const authResult = await authService.login(parseResult.data);
    const response: IApiResponse<IAuthResponse> = {
      success: true,
      data: authResult,
      message: 'Login successful',
    };

    res.status(HTTP_STATUS.OK).json(response);
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new ValidationError('User identification missing');
    }

    const profile = await authService.getProfile(req.user.id);
    const response: IApiResponse<IUser> = {
      success: true,
      data: profile,
    };

    res.status(HTTP_STATUS.OK).json(response);
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      throw new ValidationError('Email address is required');
    }

    const result = await authService.forgotPassword(email);
    const response: IApiResponse<{ message: string }> = {
      success: true,
      data: result,
      message: result.message,
    };

    res.status(HTTP_STATUS.OK).json(response);
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      throw new ValidationError('Reset token and new password are required');
    }

    const passwordCheck = z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .safeParse(password);

    if (!passwordCheck.success) {
      throw new ValidationError(
        'New password does not meet requirements',
        passwordCheck.error.errors.map((e) => ({ field: 'password', message: e.message }))
      );
    }

    const result = await authService.resetPassword(token, password);
    const response: IApiResponse<{ message: string }> = {
      success: true,
      data: result,
      message: result.message,
    };

    res.status(HTTP_STATUS.OK).json(response);
  } catch (error) {
    next(error);
  }
};
