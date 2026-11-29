import { UserModel, IUserDocument } from '../models/User.model';
import { UserRole } from '@bharatsahay/shared';

export interface CreateUserData {
  fullName: string;
  email: string;
  password: string;
  role?: UserRole;
}

export class UserRepository {
  async findByEmail(email: string, includePassword = false): Promise<IUserDocument | null> {
    const query = UserModel.findOne({ email: email.toLowerCase() });
    if (includePassword) {
      query.select('+password');
    }
    return query.exec();
  }

  async findById(id: string): Promise<IUserDocument | null> {
    return UserModel.findById(id).exec();
  }

  async create(data: CreateUserData): Promise<IUserDocument> {
    const user = new UserModel({
      fullName: data.fullName,
      email: data.email.toLowerCase(),
      password: data.password,
      role: data.role || UserRole.CITIZEN,
    });
    return user.save();
  }
}

export const userRepository = new UserRepository();
