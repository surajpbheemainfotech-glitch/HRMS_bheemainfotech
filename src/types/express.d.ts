import { User } from "../modules/auth/auth.types.ts";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export {};