import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { Request, Response } from "express";
import sql from "../../config/database.config.js";

import { validateFields } from "../../utils/validateFields.js";
import ApiResponse from "../../utils/apiResponse.js";

import { TokenService } from "../../services/tokenService.js";
import { authenticateUser, setAuthCookies } from "./auth.service.js";


export const login = async (req: Request, res: Response) => {

  try {

    const { error, data } = validateFields(req.body,
      ["email", "password"]
    );

    if (error) {
      return ApiResponse.error(res, error, 400);
    }

    const user =
      await authenticateUser(
        data.email,
        data.password
      );

    const payload = {
      user_id: user.user_id,
      employee_id: user.employee_id,
      role: user.role
    };

    const accessToken = TokenService.generateAccessToken(
      payload
    );

    const refreshToken = TokenService.generateRefreshToken({
      user_id: user.user_id
    });

    await sql`
      INSERT INTO refresh_tokens (
        user_id, refresh_token, expires_at
      )
      VALUES (
        ${user.user_id},
        ${refreshToken},
        (
          DATE_TRUNC(
            'day',
            NOW() AT TIME ZONE 'Asia/Kolkata'
          ) + INTERVAL '1 day'
        )
      )
    `;

    setAuthCookies(
      res,
      accessToken, refreshToken
    );

    return ApiResponse.success(
      res,
      "Login successful",
      {
        user: {
          user_id: user.user_id,
          employee_id : user.employee_id,
          email: data.email,
          profile_image:  user.profile_image,
          first_name: user.first_name,
          last_name: user.last_name,
          role: user.role
        }
      }
    );

  } catch (err: any) {

    console.log(err);
    return ApiResponse.error( res, err.message, 500 );
  }
};

export const refreshToken = async (  req: Request, res: Response ) => {

  try {

    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return ApiResponse.error( res, "No refresh token", 401 );
    }

    const tokenData = await sql`
      SELECT user_id
      FROM refresh_tokens
      WHERE refresh_token = ${refreshToken}
      LIMIT 1
    `;

    if (!tokenData.length) {
      return ApiResponse.error(  res, "Invalid refresh token", 403);
    }

    const decoded: any = TokenService.verifyRefreshToken(
        refreshToken
      );

    const userData = await sql`
      SELECT 
        e.employee_id,  e.first_name,
        e.last_name, e.email, e.profile_image,
        u.user_id,
        r.name AS role
      FROM employees e
      JOIN users u
        ON e.employee_id =
           u.employee_id
      JOIN roles r
        ON u.role_id =
           r.role_id
      WHERE u.user_id =
        ${decoded.user_id}
        AND u.is_active = TRUE
        AND e.status = 'active'
      LIMIT 1
    `;

    if (!userData.length) {
      return ApiResponse.error( res, "Unauthorized", 401 );
    }

    const user = userData[0];

    const newAccessToken =  TokenService.generateAccessToken({
        user_id: user.user_id,
        employee_id: user.employee_id,
        role: user.role
      });

    res.cookie( "accessToken", newAccessToken,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 15 * 60 * 1000,
      }
    );

    return ApiResponse.success( res, "Token refreshed",
      {
        accessToken: newAccessToken,
        user: {
          user_id:user.user_id,
          employee_id: user.employee_id,
          first_name:user.first_name,
          last_name: user.last_name,
          email:  user.email,
          profile_image: user.profile_image,
          role: user.role
        }
      }
    );

  } catch (error: any) {

    console.error(  "refreshToken error:", error);
    return ApiResponse.error( res, "Invalid refresh token", 403 );
  }
};

export const logout = async ( req: Request, res: Response ) => {

  try {

    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {

      await sql`
        DELETE FROM refresh_tokens
        WHERE refresh_token = ${refreshToken}
      `;
    }

    res.clearCookie( "accessToken",
      {
        httpOnly: true,
        secure: process.env.NODE_ENV ===  "production",
        sameSite: "lax",
        path: "/",
      }
    );

    res.clearCookie( "refreshToken",
      {
        httpOnly: true,
        secure:  process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      }
    );

    return ApiResponse.success(  res,"Logged out successfully", 200 );

  } catch (error: any) {

    console.error( "logout error:", error);
    return ApiResponse.error( res, error.message || "Logout failed",  500);
  }
};

export const changePassword = async (req: Request, res: Response) => {
  try {
    const body = validateFields(req.body, [
      "email", "old_password", "new_password",
    ]);

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }

    const data = body.data;

    const user = await sql`
      SELECT user_id, email, password_hash
      FROM users
      WHERE email = ${data.email}
    `;

    if (user.length === 0) {
      return ApiResponse.error(res, "User not found.", 404);
    }

    const existingUser = user[0];

    const isPasswordValid = await bcrypt.compare(
      data.old_password,
      existingUser.password_hash
    );

    if (!isPasswordValid) {
      return ApiResponse.error(res, "Old password is incorrect.", 400);
    }

    const hashedPassword = await bcrypt.hash(data.new_password, 10);

    await sql`
      UPDATE users
      SET password_hash = ${hashedPassword}
      WHERE user_id = ${existingUser.user_id}
    `;

    return ApiResponse.success(
      res,
      "Password changed successfully.",
      {}
    );

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const body = validateFields(req.body, ["email"]);

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }

    const data = body.data;

    const user = await sql`
      SELECT user_id, email
      FROM users
      WHERE email = ${data.email}
    `;

    if (user.length === 0) {
      return ApiResponse.error(res, "User not found.", 404);
    }

    const defaultPassword = "Bheema@123";

    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    await sql`
      UPDATE users
      SET password_hash = ${hashedPassword}
      WHERE email = ${data.email}
    `;

    return ApiResponse.success(
      res,
      "Password reset successfully.",
      {
        email: data.email,
        default_password: defaultPassword,
      }
    );

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};