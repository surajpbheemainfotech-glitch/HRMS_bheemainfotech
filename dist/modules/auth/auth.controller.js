"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logout = exports.refreshToken = exports.login = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const validateFields_js_1 = require("../../utilis/validateFields.js");
const apiResponse_js_1 = __importDefault(require("../../utilis/apiResponse.js"));
const tokenService_js_1 = require("../../services/tokenService.js");
const auth_service_js_1 = require("./auth.service.js");
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const data = (0, validateFields_js_1.validateFields)(req.body, ["email", "password"]);
        if (data.error) {
            return apiResponse_js_1.default.error(res, data.error, 400);
        }
        const userData = await (0, database_config_js_1.default) `
          SELECT 
           e.employee_id, e.first_name, e.last_name,e.profile_image,
           u.user_id, u.password_hash, u.is_attendance_required,
           r.name as role
          FROM employees e
          JOIN users u ON e.employee_id = u.employee_id
          JOIN roles r ON u.role_id = r.role_id
          WHERE e.email = ${email}
          AND u.is_active = TRUE
          AND e.status = 'active'
         `;
        if (userData.length === 0) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const user = userData[0];
        const isMatch = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isMatch) {
            return apiResponse_js_1.default.error(res, "Invalid password", 401);
        }
        let payload = {
            user_id: user.user_id,
            employee_id: user.employee_id,
            role: user.role
        };
        let login_time;
        if (user.is_attendance_required) {
            const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
                req.socket.remoteAddress ||
                "unknown";
            login_time = await (0, auth_service_js_1.autoCheckIn)(user.employee_id, ip);
        }
        const accessToken = tokenService_js_1.TokenService.generateAccessToken(payload);
        const refreshToken = tokenService_js_1.TokenService.generateRefreshToken({
            user_id: user.user_id
        });
        await (0, database_config_js_1.default) `
        INSERT INTO refresh_tokens (
        user_id, refresh_token,  expires_at
        )
       VALUES (
        ${user.user_id}, ${refreshToken}, (DATE_TRUNC('day', NOW() AT TIME ZONE 'Asia/Kolkata') + INTERVAL '1 day')
       )
      `;
        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 15 * 60 * 1000,
        });
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 24 * 60 * 60 * 1000,
        });
        return apiResponse_js_1.default.success(res, "Login successful", {
            user: {
                user_id: user.user_id,
                email: email,
                profile_image: user.profile_image,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role,
                login_time: login_time
            }
        });
    }
    catch (err) {
        console.log(err);
        return apiResponse_js_1.default.error(res, err.message, 500);
    }
};
exports.login = login;
const refreshToken = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) {
            return apiResponse_js_1.default.error(res, "No refresh token", 401);
        }
        const tokenData = await (0, database_config_js_1.default) `
      SELECT * FROM refresh_tokens
      WHERE refresh_token = ${refreshToken}
    `;
        if (tokenData.length === 0) {
            return apiResponse_js_1.default.error(res, "Invalid refresh token", 403);
        }
        const decoded = jsonwebtoken_1.default.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const userData = await (0, database_config_js_1.default) `
    SELECT 
     e.employee_id, e.first_name, e.last_name, e.email,
     u.user_id,
     r.name AS role
    FROM employees e
    JOIN users u ON e.employee_id = u.employee_id
    JOIN roles r ON u.role_id = r.role_id
    WHERE u.user_id = ${decoded.user_id}
    AND u.is_active = TRUE
    AND e.status = 'active'
    `;
        const user = userData[0];
        const newAccessToken = jsonwebtoken_1.default.sign({
            user_id: decoded.user_id,
            role: decoded.role,
            employee_id: decoded.employee_id,
        }, process.env.JWT_SECRET, { expiresIn: "15m" });
        res.cookie("accessToken", newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 15 * 60 * 1000,
        });
        return apiResponse_js_1.default.success(res, "Token refreshed", {
            accessToken: newAccessToken,
            user: {
                id: user.user_id,
                name: `${user.first_name} ${user.last_name}`,
                email: user.email,
                role: user.role
            }
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Invalid refresh token", 403);
    }
};
exports.refreshToken = refreshToken;
const logout = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        const user_id = req.user?.user_id;
        const { total_hours } = req.body;
        if (!total_hours ||
            typeof total_hours.hours !== "number" ||
            typeof total_hours.minutes !== "number" ||
            typeof total_hours.seconds !== "number") {
            return apiResponse_js_1.default.error(res, "Try again", 400);
        }
        const hours = total_hours.hours +
            total_hours.minutes / 60 +
            total_hours.seconds / 3600;
        const totalHoursDecimal = Number(hours.toFixed(2));
        const userData = await (0, database_config_js_1.default) `
          SELECT 
           e.employee_id, e.first_name, e.last_name,
           u.user_id, u.is_attendance_required
          FROM employees e
          JOIN users u ON e.employee_id = u.employee_id
          WHERE u.user_id = ${user_id}
          AND u.is_active = TRUE
          AND e.status = 'active'
         `;
        if (userData.length === 0) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const user = userData[0];
        if (user?.is_attendance_required) {
            const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
                req.socket.remoteAddress ||
                "unknown";
            try {
                await (0, auth_service_js_1.autoCheckOut)(user.employee_id, ip, totalHoursDecimal);
            }
            catch (err) {
                console.log("Auto checkout failed:", err?.message);
            }
        }
        if (refreshToken) {
            await (0, database_config_js_1.default) `
        DELETE FROM refresh_tokens
        WHERE refresh_token = ${refreshToken}
      `;
        }
        res.clearCookie("accessToken");
        res.clearCookie("refreshToken");
        return res.json({ message: "Logged out successfully" });
    }
    catch (error) {
        return res.status(500).json({
            message: error.message || "Logout failed",
        });
    }
};
exports.logout = logout;
