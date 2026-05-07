"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TokenService = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const getSecrets = () => {
    const access = process.env.JWT_SECRET;
    const refresh = process.env.JWT_REFRESH_SECRET;
    if (!access || !refresh) {
        throw new Error("JWT secrets are missing in environment variables");
    }
    return { access, refresh };
};
class TokenService {
    static generateAccessToken(payload) {
        const { access } = getSecrets();
        return jsonwebtoken_1.default.sign(payload, access, { expiresIn: "15m" });
    }
    static generateRefreshToken(payload) {
        const { refresh } = getSecrets();
        return jsonwebtoken_1.default.sign(payload, refresh, { expiresIn: "7d" });
    }
    static verifyAccessToken(token) {
        const { access } = getSecrets();
        return jsonwebtoken_1.default.verify(token, access);
    }
    static verifyRefreshToken(token) {
        const { refresh } = getSecrets();
        return jsonwebtoken_1.default.verify(token, refresh);
    }
}
exports.TokenService = TokenService;
