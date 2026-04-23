import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { Request, Response } from "express";
import sql from "../config/database.config.js";

import { validateFields } from "../utilis/validateFields.js";
import ApiResponse from "../utilis/apiResponse.js";

import { TokenService } from "../services/tokenService.js";
import { autoCheckIn } from "../services/attendance.service.js";


export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const data = validateFields(req.body, ["email", "password"]);
        if (data.error) {
            return ApiResponse.error(res, data.error, 400);
        }

        const userData = await sql`
          SELECT 
           e.employee_id, e.first_name, e.last_name,
           u.user_id, u.password_hash,
           r.name as role
          FROM employees e
          JOIN users u ON e.employee_id = u.employee_id
          JOIN roles r ON u.role_id = r.role_id
          WHERE e.email = ${email}
          AND u.is_active = TRUE
          AND e.status = 'active'
         `;

        if (userData.length === 0) {
            return ApiResponse.error(res, "Unauthorized", 401);
        }

        const user = userData[0];

        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return ApiResponse.error(res, "Invalid password", 401);
        }

        let payload = {
            user_id: user.user_id,
            employee_id: user.employee_id,
            role: user.role
        };

        if (user.is_attendance_required) {
            const ip =
                req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
                req.socket.remoteAddress ||
                "unknown";

            await autoCheckIn(user.employee_id, ip);
        }


        const accessToken = TokenService.generateAccessToken(payload);

        const refreshToken = TokenService.generateRefreshToken({
            user_id: user.user_id
        });

        await sql`
        INSERT INTO refresh_tokens (
        user_id, refresh_token,  expires_at
        )
       VALUES (
        ${user.user_id}, ${refreshToken}, (DATE_TRUNC('day', NOW()) + INTERVAL '1 day')
       )
      `;

        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 15 * 60 * 1000,
        });

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 24 * 60 * 60 * 1000,
        });

        return ApiResponse.success(res, "Login successful", {
            user: {
                 user_id : user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role
            }
        });

    } catch (err: any) {
        return ApiResponse.error(res, err.message, 500);
    }
};

export const refreshToken  = async ( req : Request, res : Response) =>{
    try {

        const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return ApiResponse.error(res, "No refresh token", 401)
    }

    const tokenData = await sql`
      SELECT * FROM refresh_tokens
      WHERE refresh_token = ${refreshToken}
    `;

    if (tokenData.length === 0) {
      return ApiResponse.error(res , "Invalid refresh token", 403)
    }

     const decoded: any = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET as string
    );

    const newAccessToken = jwt.sign(
      {
        user_id: decoded.user_id,
        role: decoded.role,
        employee_id: decoded.employee_id
      },
      process.env.JWT_SECRET as string,
      { expiresIn: "15m" }
    );

     res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
    });

    return ApiResponse.success(res, "Token refreshed" , 200)
        
    } catch (error:any) {
        return ApiResponse.error(res, "Invalid refresh token" , 403 )
    }
}

export const logout = async (req: any, res: any) => {
  const refreshToken = req.cookies?.refreshToken;

  if (refreshToken) {
    await sql`
      DELETE FROM refresh_tokens
      WHERE refresh_token = ${refreshToken}
    `;
  }

  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");

  return res.json({ message: "Logged out" });
};