"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRole = void 0;
const database_config_js_1 = __importDefault(require("../config/database.config.js"));
const apiResponse_js_1 = __importDefault(require("../utilis/apiResponse.js"));
const checkRole = (roles) => {
    return async (req, res, next) => {
        try {
            const userId = req.user?.user_id;
            if (!userId) {
                return apiResponse_js_1.default.error(res, "Unauthorized", 401);
            }
            const result = await (0, database_config_js_1.default) `
        SELECT r.name
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.user_id = ${userId}
      `;
            if (result.length === 0) {
                return apiResponse_js_1.default.error(res, "Role not found", 403);
            }
            const userRole = result[0].name.toLowerCase();
            const isAllowed = roles.map(r => r.toLowerCase()).includes(userRole);
            if (!isAllowed) {
                return apiResponse_js_1.default.error(res, `Only ${roles.join(", ")} allowed`, 403);
            }
            next();
        }
        catch (error) {
            console.error(error);
            return apiResponse_js_1.default.error(res, "Server error", 500);
        }
    };
};
exports.checkRole = checkRole;
