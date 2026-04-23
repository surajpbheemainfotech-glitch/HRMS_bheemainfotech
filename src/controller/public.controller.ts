import sql from "../config/database.config.js";
import ApiResponse from "../utilis/apiResponse.js";
import { Request, Response } from "express";

export const getAnnouncements = async (req: Request, res: Response) => {
  try {
    const userRole = req.user?.role?.toLowerCase();

    if (!userRole) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const announcements = await sql`
      SELECT *
      FROM announcements
      WHERE is_active = TRUE
      AND (
        target_role IS NULL
        OR LOWER(target_role) = 'all'
        OR LOWER(target_role) = ${userRole}
      )
      ORDER BY created_at DESC
    `;

    return ApiResponse.success(res, "Announcements fetched", {
      announcements
    });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const getDepartments = async ( req: Request, res : Response) =>{

  try {

    const departments = await sql`SELECT * FROM departments `

    if(departments.length === 0){
      return ApiResponse.error(res, "Departments data not fetched .", 400)
    }

    return ApiResponse.success(res, "All departments", {data: departments}, 200)
    
  } catch (error) {
     return ApiResponse.error(res, "Server error.", 500)
  }
}