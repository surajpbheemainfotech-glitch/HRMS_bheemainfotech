"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMail = void 0;
const mail_config_js_1 = __importDefault(require("../../config/mail.config.js"));
const sendMail = async ({ to, subject, html, attachments = [], }) => {
    return await mail_config_js_1.default.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        html,
        attachments,
    });
};
exports.sendMail = sendMail;
