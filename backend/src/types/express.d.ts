import { UserRole } from './enums';

declare global {
  namespace Express {
    interface AuthUser {
      id: string;
      email: string;
      role: UserRole;
      name: string;
    }

    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
