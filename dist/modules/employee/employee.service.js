"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getActiveEmployees = void 0;
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const getActiveEmployees = async () => {
    const employees = await (0, database_config_js_1.default) `
        SELECT
            e.employee_id, e.first_name, e.last_name, e.salary,
            u.role_id,
            r.name AS role_name

        FROM employees e
        LEFT JOIN users u
            ON u.employee_id = e.employee_id

        LEFT JOIN roles r
            ON r.role_id = u.role_id

        WHERE
            e.status = 'active'
            AND r.name NOT IN (
                'super_admin',
                'admin'
            )`;
    return employees;
};
exports.getActiveEmployees = getActiveEmployees;
