"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllPayrolls = exports.getTeams = exports.getAuditLogs = exports.addPolicy = exports.addTeamMembers = exports.createTeam = exports.removeStaff = exports.addStaff = void 0;
const validateFields_js_1 = require("../../utilis/validateFields.js");
const apiResponse_js_1 = __importDefault(require("../../utilis/apiResponse.js"));
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const audit_logs_js_1 = require("../../utilis/audit.logs.js");
const commonFilter_service_js_1 = require("../../services/commonFilter.service.js");
const addStaff = async (req, res) => {
    try {
        const manager_id = req.user?.user_id;
        if (!manager_id) {
            return apiResponse_js_1.default.error(res, "Access denied.", 400);
        }
        const result = (0, validateFields_js_1.validateFields)(req.body, [
            "first_name", "last_name", "email", "phone", "password", "hire_date",
            "job_title", "department_id", "salary", "date_of_birth", "profile_image", "profile_public_key"
        ]);
        if (result.error) {
            return apiResponse_js_1.default.error(res, result.error, 400);
        }
        const data = result.data;
        const existing = await (0, database_config_js_1.default) `
      SELECT employee_id FROM employees WHERE email = ${data.email}
    `;
        if (existing.length > 0) {
            return apiResponse_js_1.default.error(res, "Email already exists", 400);
        }
        const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
        const emp = await (0, database_config_js_1.default) `
      INSERT INTO employees (
        first_name, last_name, email, phone, hire_date,
        job_title, department_id, salary, manager_id, profile_image, profile_public_key, date_of_birth
      )
      VALUES (
        ${data.first_name}, ${data.last_name}, ${data.email}, ${data.phone}, ${data.hire_date},
        ${data.job_title}, ${data.department_id}, ${data.salary}, ${manager_id}, ${data.profile_image}, 
        ${data.profile_public_key}, ${data.date_of_birth}
      )
      RETURNING employee_id
    `;
        const employeeId = emp[0].employee_id;
        const roleMap = await (0, database_config_js_1.default) `
      SELECT role_id
      FROM department_roles
      WHERE department_id = ${data.department_id}
    `;
        if (roleMap.length === 0) {
            return apiResponse_js_1.default.error(res, "No role mapped for this department", 500);
        }
        const role_id = roleMap[0].role_id;
        await (0, database_config_js_1.default) `
      INSERT INTO users (
        employee_id,
        email,
        password_hash,
        role_id
      )
      VALUES (
        ${employeeId},
        ${data.email},
        ${hashedPassword},
        ${role_id}
      )
    `;
        return apiResponse_js_1.default.success(res, "Staff added successfully", {
            employee_id: employeeId
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, error.message || "Server error.", 500);
    }
};
exports.addStaff = addStaff;
const removeStaff = async (req, res) => {
    try {
        const { employee_id } = req.params;
        const userId = req.user?.user_id;
        if (!employee_id) {
            return apiResponse_js_1.default.error(res, "Employee ID is required", 400);
        }
        const employee = await (0, database_config_js_1.default) `
      SELECT employee_id, status
      FROM employees
      WHERE employee_id = ${employee_id}
    `;
        if (employee.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found", 404);
        }
        if (employee[0].status === "inactive") {
            return apiResponse_js_1.default.error(res, "Employee already inactive", 400);
        }
        await (0, database_config_js_1.default) `
      UPDATE users
      SET is_active = false
      WHERE employee_id = ${employee_id}
    `;
        await (0, database_config_js_1.default) `
      UPDATE employees
      SET status = 'inactive'
      WHERE employee_id = ${employee_id}
    `;
        if (userId) {
            await (0, audit_logs_js_1.createAuditLog)(userId, "DEACTIVATE_STAFF", "employees", Number(employee_id));
        }
        return apiResponse_js_1.default.success(res, "Staff deactivated successfully", {
            employee_id
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, error.message || "Server error.", 500);
    }
};
exports.removeStaff = removeStaff;
const createTeam = async (req, res) => {
    try {
        const manager_id = req.user?.user_id;
        if (!manager_id) {
            return apiResponse_js_1.default.error(res, "Access denied.", 400);
        }
        const body = (0, validateFields_js_1.validateFields)(req.body, [
            "team_name", "project_name", "team_lead_id", "description", "start_date", "end_date"
        ]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        const employee = await (0, database_config_js_1.default) `
      SELECT employee_id, status
      FROM employees
      WHERE employee_id = ${data.team_lead_id}
      AND status = 'active'
    `;
        if (employee.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found", 404);
        }
        const team = await (0, database_config_js_1.default) `INSERT INTO teams (
    team_name, project_name, team_lead_id, description, start_date, end_date
    )
    VALUES(
    ${data.team_name}, ${data.project_name}, ${data.team_lead_id}, ${data.description}, ${data.start_date}, ${data.end_date}
    )
    RETURNING team_id`;
        return apiResponse_js_1.default.success(res, "Team created successfully .", team[0], 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error .", 500);
    }
};
exports.createTeam = createTeam;
const addTeamMembers = async (req, res) => {
    try {
        const manager_id = req.user?.user_id;
        const { team_id } = req.params;
        if (!manager_id) {
            return apiResponse_js_1.default.error(res, "Access denied.", 400);
        }
        const body = (0, validateFields_js_1.validateFields)(req.body, ["employee_id", "role"]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        const employee = await (0, database_config_js_1.default) `
      SELECT employee_id, status
      FROM employees
      WHERE employee_id = ${data.employee_id}
      AND status = 'active'
    `;
        if (employee.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found", 404);
        }
        await (0, database_config_js_1.default) `INSERT INTO team_members 
    (team_id, employee_id, role) VALUES(
    ${team_id}, ${data.employee_id}, ${data.role}
    )
     RETURNING team_member_id `;
        return apiResponse_js_1.default.success(res, "Team member added .", 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error .", 500);
    }
};
exports.addTeamMembers = addTeamMembers;
const addPolicy = async (req, res) => {
    const manager_id = req.user?.user_id;
    if (!manager_id) {
        return apiResponse_js_1.default.error(res, "Access denied.", 400);
    }
    const body = (0, validateFields_js_1.validateFields)(req.body, ["policy_key", "policy_value", "description"]);
    if (body.error) {
        return apiResponse_js_1.default.error(res, body.error, 400);
    }
    try {
        const data = body.data;
        const policy = await (0, database_config_js_1.default) `
    INSERT INTO policies (policy_key, policy_value, description) VALUES (${data.policy_key}, ${data.policy_value}, ${data.description})
    RETURNING policy_id`;
        return apiResponse_js_1.default.success(res, "Policy publised successfully .", policy[0], 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error .", 500);
    }
};
exports.addPolicy = addPolicy;
const getAuditLogs = async (req, res) => {
    try {
        const { filter, from, to } = req.query;
        const dateFilter = (0, commonFilter_service_js_1.buildDateFilter)(filter, from, to, "created_at", "l");
        const result = await (0, database_config_js_1.default) `
  SELECT 
    l.log_id, l.action, l.table_name, 
    l.record_id, l.created_at,
    u.email, 
    e.first_name, e.last_name

  FROM audit_logs l
  LEFT JOIN users u ON u.user_id = l.user_id
  LEFT JOIN employees e ON e.employee_id = u.employee_id

  WHERE 1=1
  ${dateFilter}

  ORDER BY l.created_at DESC
`;
        return apiResponse_js_1.default.success(res, "logs", { data: result }, 200);
    }
    catch (err) {
        console.error("Audit logs error:", err);
        return apiResponse_js_1.default.error(res, "Internal server error", 500);
    }
};
exports.getAuditLogs = getAuditLogs;
const getTeams = async (req, res) => {
    try {
        const teams = await (0, database_config_js_1.default) `
    SELECT 
      t.team_id, t.team_name, t.project_name, t.description,
      t.start_date, t.end_date, t.status, t.created_at, t.updated_at,

      tl.employee_id AS team_lead_id,
      tl.first_name || ' ' || tl.last_name AS team_lead_name,

      COALESCE(
        json_agg(
          json_build_object(
            'team_member_id', tm.team_member_id,
            'employee_id', e.employee_id,
            'name', e.first_name || ' ' || e.last_name,
            'role', tm.role,
            'status', tm.status,
            'joined_at', tm.joined_at,
            'left_at', tm.left_at
          )
        ) FILTER (WHERE tm.team_member_id IS NOT NULL),
        '[]'
      ) AS members

    FROM teams t

    LEFT JOIN employees tl
      ON tl.employee_id = t.team_lead_id

    LEFT JOIN team_members tm
      ON tm.team_id = t.team_id

    LEFT JOIN employees e
      ON e.employee_id = tm.employee_id

    GROUP BY 
      t.team_id,
      tl.employee_id

    ORDER BY t.created_at DESC
  `;
        return apiResponse_js_1.default.success(res, "Teams", teams, 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Internal server error .", 500);
    }
};
exports.getTeams = getTeams;
const getAllPayrolls = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const { month, year } = req.query;
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const payrolls = await (0, database_config_js_1.default) `
      SELECT 
        p.payroll_id,
        p.employee_id,
        e.first_name,
        e.phone,
        p.month,
        p.year,
        p.base_salary,
        p.bonus,
        p.deductions,
        p.net_salary,
        p.generated_at
      FROM payroll p
      JOIN employees e ON p.employee_id = e.employee_id
      WHERE 
        (${month}::int IS NULL OR p.month = ${month})
        AND (${year}::int IS NULL OR p.year = ${year})
      ORDER BY p.year DESC, p.month DESC
    `;
        return apiResponse_js_1.default.success(res, "Payrolls fetched successfully", payrolls);
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getAllPayrolls = getAllPayrolls;
