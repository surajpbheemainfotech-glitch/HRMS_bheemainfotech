"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteFile = exports.getEmployeeDailyTask = exports.getCompanyPolicies = exports.getAllEmployeesAttendance = exports.getAllEmployees = exports.getAllLeavesForHR = exports.getDepartments = exports.getAnnouncements = void 0;
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const commonFilter_service_js_1 = require("../../services/commonFilter.service.js");
const apiResponse_js_1 = __importDefault(require("../../utilis/apiResponse.js"));
const validateFields_js_1 = require("../../utilis/validateFields.js");
const cloud_config_js_1 = __importDefault(require("../../config/cloud.config.js"));
const getAnnouncements = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const userRoleRes = await (0, database_config_js_1.default) `
      SELECT r.name AS role
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ${userId}
    `;
        const role = userRoleRes[0]?.role?.toLowerCase();
        let announcements;
        if (role === "hr") {
            announcements = await (0, database_config_js_1.default) `
        SELECT *
        FROM announcements
        WHERE is_active = TRUE
        ORDER BY created_at DESC
      `;
        }
        else {
            announcements = await (0, database_config_js_1.default) `
        SELECT *
        FROM announcements
        WHERE is_active = TRUE
        AND (
          target_role IS NULL
          OR LOWER(target_role) = 'all'
          OR LOWER(target_role) = ${role}
        )
        ORDER BY created_at DESC
      `;
        }
        return apiResponse_js_1.default.success(res, "Announcements fetched", {
            announcements
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getAnnouncements = getAnnouncements;
const getDepartments = async (req, res) => {
    try {
        const departments = await (0, database_config_js_1.default) `SELECT * FROM departments `;
        if (departments.length === 0) {
            return apiResponse_js_1.default.error(res, "Departments data not fetched .", 400);
        }
        return apiResponse_js_1.default.success(res, "All departments", { data: departments }, 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error.", 500);
    }
};
exports.getDepartments = getDepartments;
const getAllLeavesForHR = async (req, res) => {
    try {
        const result = await (0, database_config_js_1.default) `
  SELECT 
    l.leave_id, l.employee_id,

    e.first_name, e.last_name, e.profile_image,

    u.user_id, u.is_attendance_required,

    r.name AS role,

    l.start_date, l.end_date,l.status,

    lt.name AS leave_type

  FROM leaves l

  LEFT JOIN employees e 
    ON e.employee_id = l.employee_id

  LEFT JOIN users u 
    ON u.employee_id = l.employee_id

  LEFT JOIN roles r 
    ON r.role_id = u.role_id

  LEFT JOIN leave_types lt 
    ON lt.leave_type_id = l.leave_type_id

  WHERE l.status = 'approved'

  ORDER BY e.first_name NULLS LAST, l.start_date
`;
        const employeesMap = new Map();
        result.forEach((row) => {
            if (!employeesMap.has(row.employee_id)) {
                employeesMap.set(row.employee_id, {
                    id: String(row.employee_id),
                    name: `${row.first_name} ${row.last_name}`,
                    profile_img: String(row.profile_image),
                    role: row.role || "Employee",
                });
            }
        });
        const employees = Array.from(employeesMap.values());
        const leaves = result.map((row) => ({
            id: String(row.leave_id),
            employeeId: String(row.employee_id),
            startDate: row.start_date,
            endDate: row.end_date,
            type: row.leave_type.toLowerCase(),
        }));
        return apiResponse_js_1.default.success(res, "HR leaves fetched", { employees, leaves }, 200);
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getAllLeavesForHR = getAllLeavesForHR;
const getAllEmployees = async (req, res) => {
    const access_id = req.user?.user_id;
    if (!access_id) {
        return apiResponse_js_1.default.error(res, "Access denied.", 400);
    }
    try {
        const userData = await (0, database_config_js_1.default) `
      SELECT r.name AS role
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ${access_id}
      LIMIT 1
    `;
        const role = userData[0]?.role;
        if (!role) {
            return apiResponse_js_1.default.error(res, "Role not found", 403);
        }
        let roleFilter = (0, database_config_js_1.default) ``;
        if (role === "hr") {
            roleFilter = (0, database_config_js_1.default) `
        WHERE r.name NOT IN ('admin', 'super_admin', 'hr')
      `;
        }
        if (role !== "admin" && role !== "super_admin" && role !== "hr") {
            return apiResponse_js_1.default.error(res, "Unauthorized", 403);
        }
        const employees = await (0, database_config_js_1.default) `
      SELECT 
        e.employee_id, e.first_name, e.last_name, e.email,
        e.phone, e.job_title, e.salary, e.status, e.profile_image,
        e.date_of_birth, e.hire_date,

        d.name AS department_name,
        r.name AS role_name

      FROM employees e

      LEFT JOIN departments d 
        ON e.department_id = d.department_id

      LEFT JOIN users u 
        ON e.employee_id = u.employee_id

      LEFT JOIN roles r 
        ON u.role_id = r.role_id

      ${roleFilter}

      ORDER BY e.employee_id DESC
    `;
        return apiResponse_js_1.default.success(res, "Employees fetched successfully", employees);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, error.message || "Failed to fetch employees", 500);
    }
};
exports.getAllEmployees = getAllEmployees;
const getAllEmployeesAttendance = async (req, res) => {
    const access_id = req.user?.user_id;
    if (!access_id) {
        return apiResponse_js_1.default.error(res, "Access denied.", 400);
    }
    try {
        const { employee_id, filter, from, to } = req.query;
        const userData = await (0, database_config_js_1.default) `
      SELECT r.name AS role
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ${access_id}
      LIMIT 1
    `;
        const role = userData[0]?.role;
        if (!["admin", "super_admin", "hr"].includes(role)) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 403);
        }
        const dateFilter = (0, commonFilter_service_js_1.buildDateFilter)(filter, from, to, "check_in", "a");
        let roleFilter = (0, database_config_js_1.default) ``;
        let roleFilterCTE = (0, database_config_js_1.default) ``;
        if (role === "admin") {
            roleFilter = (0, database_config_js_1.default) `AND LOWER(r.name) NOT IN ('admin','super_admin')`;
            roleFilterCTE = (0, database_config_js_1.default) `AND LOWER(r2.name) NOT IN ('admin','super_admin')`;
        }
        else if (role === "hr") {
            roleFilter = (0, database_config_js_1.default) `AND LOWER(r.name) = 'employee'`;
            roleFilterCTE = (0, database_config_js_1.default) `AND LOWER(r2.name) = 'employee'`;
        }
        let employeeFilter = (0, database_config_js_1.default) `WHERE 1=1`;
        if (employee_id) {
            employeeFilter = (0, database_config_js_1.default) `${employeeFilter} AND e.employee_id = ${employee_id}`;
        }
        const employeesAttendance = await (0, database_config_js_1.default) `
      SELECT DISTINCT ON (e.employee_id)
        e.employee_id,
        e.first_name,
        e.last_name,
        a.check_in,
        a.check_out,
        CASE 
          WHEN a.employee_id IS NOT NULL THEN 'present'
          ELSE 'absent'
        END AS status
      FROM employees e
      LEFT JOIN users u     ON u.employee_id = e.employee_id
      LEFT JOIN roles r     ON r.role_id = u.role_id
      LEFT JOIN attendance a
        ON a.employee_id = e.employee_id
        ${dateFilter}
      ${employeeFilter}
      ${roleFilter}
      ORDER BY e.employee_id, a.check_in DESC
    `;
        const summaryData = await (0, database_config_js_1.default) `
      SELECT 
        COUNT(DISTINCT e.employee_id) AS total,
        COUNT(DISTINCT a.employee_id) AS present
      FROM employees e
      LEFT JOIN users u     ON u.employee_id = e.employee_id
      LEFT JOIN roles r     ON r.role_id = u.role_id
      LEFT JOIN attendance a
        ON a.employee_id = e.employee_id
        ${dateFilter}
      ${employeeFilter}
      ${roleFilter}
    `;
        const trendData = await (0, database_config_js_1.default) `
  WITH employee_total AS (
    SELECT COUNT(DISTINCT e2.employee_id) AS total
    FROM employees e2
    LEFT JOIN users u2 ON u2.employee_id = e2.employee_id
    LEFT JOIN roles r2 ON r2.role_id = u2.role_id
    WHERE 1=1
    ${roleFilterCTE}
    ${employee_id ? (0, database_config_js_1.default) `AND e2.employee_id = ${employee_id}` : (0, database_config_js_1.default) ``}
  )
  SELECT
    TO_CHAR(DATE(a.check_in), 'YYYY-MM-DD') AS date,
    COUNT(DISTINCT a.employee_id) AS present,
    (SELECT total FROM employee_total) AS total
  FROM attendance a
  LEFT JOIN employees e ON e.employee_id = a.employee_id
  LEFT JOIN users u     ON u.employee_id = e.employee_id
  LEFT JOIN roles r     ON r.role_id = u.role_id
  WHERE a.check_in IS NOT NULL
  ${roleFilter}
  ${employee_id ? (0, database_config_js_1.default) `AND a.employee_id = ${employee_id}` : (0, database_config_js_1.default) ``}
  ${dateFilter}
  GROUP BY DATE(a.check_in)
  ORDER BY date ASC
`;
        const total = Number(summaryData[0].total);
        const present = Number(summaryData[0].present);
        return apiResponse_js_1.default.success(res, "Attendance fetched", {
            attendance: employeesAttendance,
            summary: {
                present,
                absent: total - present,
            },
            trend: trendData.map((t) => ({
                date: t.date,
                present: Number(t.present),
                total: Number(t.total),
            })),
        });
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, error.message || "Failed to fetch attendance", 500);
    }
};
exports.getAllEmployeesAttendance = getAllEmployeesAttendance;
const getCompanyPolicies = async (req, res) => {
    const Access_id = req.user?.user_id;
    if (!Access_id) {
        return apiResponse_js_1.default.error(res, "Access denied.", 400);
    }
    try {
        const policies = await (0, database_config_js_1.default) `SELECT  
      policy_id, policy_key, policy_value, description, is_active, created_at AS publised_at
       FROM policies`;
        return apiResponse_js_1.default.success(res, "All policies", policies, 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Internal server error .", 500);
    }
};
exports.getCompanyPolicies = getCompanyPolicies;
const getEmployeeDailyTask = async (req, res) => {
    const manager_id = req.user?.user_id;
    if (!manager_id) {
        return apiResponse_js_1.default.error(res, "Access denied.", 400);
    }
    try {
        const body = (0, validateFields_js_1.validateFields)(req.query, ["filter", "from", "to"]);
        const condition = (0, commonFilter_service_js_1.buildDateFilter)(body.data?.filter || "today", body.data?.from, body.data?.to, "task_date");
        const tasks = await (0, database_config_js_1.default) `
      SELECT 
        et.task_id, et.employee_id, et.project_name,
        et.task_title, et.description, et.task_date,
        e.first_name, e.last_name, e.email
      FROM employee_tasks et
      JOIN employees e 
        ON et.employee_id = e.employee_id
      WHERE 1=1
      ${condition}
      ORDER BY et.task_date DESC
    `;
        return apiResponse_js_1.default.success(res, "Tasks fetched successfully", tasks, 200);
    }
    catch (error) {
        console.error("getEmployeeDailyTask error:", error);
        return apiResponse_js_1.default.error(res, "Failed to fetch tasks", 500);
    }
};
exports.getEmployeeDailyTask = getEmployeeDailyTask;
const deleteFile = async (req, res) => {
    try {
        const { public_id } = req.body;
        const result = await cloud_config_js_1.default.uploader.destroy(public_id);
        return apiResponse_js_1.default.success(res, "cleaned", result, 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Internal server error", 500);
    }
};
exports.deleteFile = deleteFile;
