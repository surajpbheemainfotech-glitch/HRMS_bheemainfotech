"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatePayroll = void 0;
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const employee_service_js_1 = require("../employee/employee.service.js");
const fetchPolicies = async () => {
    try {
        const rows = await (0, database_config_js_1.default) `
        SELECT
            policy_key,
            policy_value
        FROM policies
        WHERE is_active = true
        `;
        const policies = {};
        for (const row of rows) {
            policies[row.policy_key] =
                row.policy_value;
        }
        return {
            pfPercentage: parseFloat((policies['PF POLICY'] || '0').replace('%', '')),
            paidLeaves: parseInt(policies['Employee Paid Leave Policy'] || '0'),
            casualLeaves: parseInt(policies['EMPLOYEE Casual LEAVE POLICY'] || '0')
        };
    }
    catch (error) {
        console.error('Get policies error:', error);
        throw error;
    }
};
const fetchYearlyLeavesByEmployee = async (employeeId) => {
    const result = await (0, database_config_js_1.default) `

        SELECT
            COALESCE(
                SUM(total_days),
                0
            ) AS yearly_leaves

        FROM leaves
        WHERE employee_id = ${employeeId}
            AND status = 'approved'
            AND EXTRACT(YEAR FROM start_date) =  EXTRACT(YEAR FROM CURRENT_DATE)
    `;
    return Number(result[0]?.yearly_leaves || 0);
};
const generatePayroll = async () => {
    const policies = await fetchPolicies();
    const employees = await (0, employee_service_js_1.getActiveEmployees)();
    const totalAllowedLeaves = policies.paidLeaves + policies.casualLeaves;
    for (const employee of employees) {
        const yearlyLeaves = await fetchYearlyLeavesByEmployee(employee.employee_id);
        const unpaidLeaves = Math.max(yearlyLeaves - totalAllowedLeaves, 0);
        const pfDeduction = Number(employee.salary) * policies.pfPercentage / 100;
        const leaveDeduction = unpaidLeaves * (Number(employee.salary) / 30);
        const totalDeductions = pfDeduction + leaveDeduction;
        const netSalary = Number(employee.salary) - totalDeductions;
        await (0, database_config_js_1.default) `
            INSERT INTO payroll (
                employee_id, month, year, base_salary, bonus, deductions,net_salary
            )

            VALUES (
                ${employee.employee_id}, EXTRACT(MONTH FROM CURRENT_DATE),EXTRACT(YEAR FROM CURRENT_DATE),
                ${employee.salary}, ${0}, ${totalDeductions}, ${netSalary}
            )
            ON CONFLICT (
                employee_id,
                month,
                year
            )
            DO NOTHING`;
    }
    return {
        success: true,
        message: 'Payroll generated successfully'
    };
};
exports.generatePayroll = generatePayroll;
