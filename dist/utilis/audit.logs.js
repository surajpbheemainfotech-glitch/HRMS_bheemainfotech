"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAuditLog = void 0;
const database_config_js_1 = __importDefault(require("../config/database.config.js"));
const createAuditLog = async (user_id, action, table_name, record_id) => {
    await (0, database_config_js_1.default) `
    INSERT INTO audit_logs (user_id, action, table_name, record_id)
    VALUES (${user_id}, ${action}, ${table_name}, ${record_id})
  `;
};
exports.createAuditLog = createAuditLog;
