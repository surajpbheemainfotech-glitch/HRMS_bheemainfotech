import bcrypt from "bcryptjs";
import sql from "../../config/database.config.js";
import { Response } from "express";

export const authenticateUser = async (
  email: string,
  password: string
) => {

  const userData = await sql`
    SELECT 
      e.employee_id, e.first_name,
      e.last_name, e.profile_image,
      u.user_id, u.password_hash, u.is_attendance_required,
      r.name as role

    FROM employees e
    JOIN users u
      ON e.employee_id = u.employee_id

    JOIN roles r
      ON u.role_id = r.role_id

    WHERE e.email = ${email}
      AND u.is_active = TRUE
      AND e.status = 'active'
  `;

  if (userData.length === 0) {
    throw new Error("Unauthorized");
  }

  const user = userData[0];

  const isMatch = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!isMatch) {
    throw new Error("Invalid password");
  }

  return user;
};

export const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string
) => {

  res.cookie( "accessToken", accessToken,
    {
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60 * 1000,
    }
  );

  res.cookie( "refreshToken", refreshToken,
    {
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge:
        24 * 60 * 60 * 1000,
    }
  );
};