"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const mail_controller_js_1 = require("./mail.controller.js");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const checkrole_middleware_js_1 = require("../../middlewares/checkrole.middleware.js");
const mailRouter = express_1.default.Router();
mailRouter.use(auth_middleware_js_1.authorization, (0, checkrole_middleware_js_1.checkRole)(["hr", "admin"]));
mailRouter.post("/send", mail_controller_js_1.sendMails);
exports.default = mailRouter;
