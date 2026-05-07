"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_controller_js_1 = require("./auth.controller.js");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const authRouter = express_1.default.Router();
authRouter.post('/login', auth_controller_js_1.login);
authRouter.get("/refresh", auth_controller_js_1.refreshToken);
authRouter.post("/logout", auth_middleware_js_1.authorization, auth_controller_js_1.logout);
exports.default = authRouter;
