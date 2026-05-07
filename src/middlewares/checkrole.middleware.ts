import { Request, Response, NextFunction } from "express";
import  sql  from "../config/database.config.js";
import ApiResponse from "../utilis/apiResponse.js";

export const checkRole = (roles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.user_id;
      if (!userId) {
        return ApiResponse.error(res, "Unauthorized", 401);
      }

      const result = await sql`
        SELECT r.name
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.user_id = ${userId}
      `;

      if (result.length === 0) {
        return ApiResponse.error(res, "Role not found", 403);
      }

      const userRole = result[0].name.toLowerCase();

      const isAllowed = roles.map(r => r.toLowerCase()).includes(userRole);

      if (!isAllowed) {
        return ApiResponse.error(res, `Only ${roles.join(", ")} allowed`, 403);
      }

      next();

    } catch (error) {
      console.error(error);
      return ApiResponse.error(res, "Server error", 500);
    }
  };
};