import { Request, Response, NextFunction } from 'express';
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
