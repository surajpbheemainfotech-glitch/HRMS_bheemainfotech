import { Request, Response, NextFunction } from "express";
import  sql  from "../config/database.config.js";
import ApiResponse from "../utilis/apiResponse.js";

export const checkRole = (roleName: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.user_id;

      if (!userId) {
        return ApiResponse.error(res, "Unauthorized", 401);
      }

      const result = await sql`
        SELECT u.employee_id
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.employee_id = ${userId}
        AND LOWER(r.name) = ${roleName.toLowerCase()}
      `;

      if (result.length === 0) {
        return ApiResponse.error(res, `Only ${roleName} allowed`, 403);
      }

      next();

    } catch (error) {
      console.error(error);
      return ApiResponse.error(res, "Server error", 500);
    }
  };
};