"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTeamDetails = exports.getAttendance = exports.createDailyTask = exports.createRequest = exports.getLeaveSummary = exports.checkLeaveStatus = exports.applyLeave = void 0;
const apiResponse_js_1 = __importDefault(require("../../utilis/apiResponse.js"));
const validateFields_js_1 = require("../../utilis/validateFields.js");
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const commonFilter_service_js_1 = require("../../services/commonFilter.service.js");
const applyLeave = async (req, res) => {
    try {
        const user_id = req.user?.user_id;
        if (!user_id) {
            return apiResponse_js_1.default.error(res, "Unauthorized.", 401);
        }
        const body = (0, validateFields_js_1.validateFields)(req.body, [
            "leave_type_id", "start_date", "end_date", "total_days", "reason",
        ]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        const checkEmployee = await (0, database_config_js_1.default) `
      SELECT e.employee_id
      FROM users u
      JOIN employees e ON u.employee_id = e.employee_id
      WHERE u.user_id = ${user_id}
    `;
        if (checkEmployee.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found for this user.", 404);
        }
        const employee_id = checkEmployee[0].employee_id;
        const start = new Date(data.start_date);
        const end = new Date(data.end_date);
        if (start > end) {
            return apiResponse_js_1.default.error(res, "Start date cannot be after end date", 400);
        }
        const total_days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const leave = await (0, database_config_js_1.default) `
      INSERT INTO leaves 
      (employee_id, leave_type_id, start_date, end_date, total_days, reason)
      VALUES (
        ${employee_id},
        ${data.leave_type_id},
        ${data.start_date},
        ${data.end_date},
        ${total_days},
        ${data.reason}
      )
      RETURNING *
    `;
        return apiResponse_js_1.default.success(res, "Leave applied successfully.", {
            leave: leave[0],
        });
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.applyLeave = applyLeave;
const checkLeaveStatus = async (req, res) => {
    try {
        const user_id = req.user?.user_id;
        if (!user_id) {
            return apiResponse_js_1.default.error(res, "Unauthorized.", 401);
        }
        const checkEmployee = await (0, database_config_js_1.default) `
      SELECT e.employee_id
      FROM users u
      JOIN employees e ON u.employee_id = e.employee_id
      WHERE u.user_id = ${user_id}
    `;
        if (checkEmployee.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found for this user.", 404);
        }
        const employee_id = checkEmployee[0].employee_id;
        const leaves = await (0, database_config_js_1.default) `
      SELECT 
        start_date, end_date, total_days, reason, 
        status,  applied_at,  approved_at
      FROM leaves
      WHERE employee_id = ${employee_id}
      ORDER BY applied_at DESC
    `;
        return apiResponse_js_1.default.success(res, "Leave status fetched", {
            data: leaves
        });
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.checkLeaveStatus = checkLeaveStatus;
const getLeaveSummary = async (req, res) => {
    try {
        const user_id = req.user?.user_id;
        if (!user_id) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const employeeData = await (0, database_config_js_1.default) `
      SELECT employee_id
      FROM users
      WHERE user_id = ${user_id}
    `;
        if (employeeData.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found", 404);
        }
        const employee_id = employeeData[0].employee_id;
        const summary = await (0, database_config_js_1.default) `
  SELECT 
    lt.leave_type_id,
    lt.name as leave_type,

    COALESCE(
      lb.remaining_days,
      lt.max_days_per_year - COALESCE(l.taken_days, 0)
    ) as remaining_days,

    COALESCE(l.taken_days, 0) as taken_days

  FROM leave_types lt

  LEFT JOIN (
    SELECT leave_type_id, remaining_days
    FROM leave_balances
    WHERE employee_id = ${employee_id}
  ) lb 
    ON lt.leave_type_id = lb.leave_type_id

  LEFT JOIN (
    SELECT leave_type_id, SUM(total_days) as taken_days
    FROM leaves
    WHERE employee_id = ${employee_id}
      AND status = 'approved'
    GROUP BY leave_type_id
  ) l 
    ON lt.leave_type_id = l.leave_type_id
`;
        return apiResponse_js_1.default.success(res, "Leave summary fetched", {
            data: summary
        }, 200);
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getLeaveSummary = getLeaveSummary;
const createRequest = async (req, res) => {
    try {
        const user_id = req.user?.user_id;
        if (!user_id) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        // type = requirement, feedback, complaint
        const body = (0, validateFields_js_1.validateFields)(req.body, [
            "type", "title", "description"
        ]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        const employee = await (0, database_config_js_1.default) `
      SELECT employee_id FROM users WHERE user_id = ${user_id}
    `;
        const request = await (0, database_config_js_1.default) `
      INSERT INTO employee_requests 
      (employee_id, type, title, description)
      VALUES (
        ${employee[0].employee_id},
        ${data.type},
        ${data.title || null},
        ${data.description}
      )
      RETURNING *
    `;
        return apiResponse_js_1.default.success(res, "Request submitted", {
            request: request[0]
        }, 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.createRequest = createRequest;
const createDailyTask = async (req, res) => {
    try {
        const user_id = req.user?.user_id;
        console.log(req.body);
        if (!user_id) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const body = (0, validateFields_js_1.validateFields)(req.body, ["project_name", "task_title", "description"]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const employee = await (0, database_config_js_1.default) `
      SELECT employee_id FROM users WHERE user_id = ${user_id}
    `;
        if (employee.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found", 404);
        }
        const employee_id = employee[0].employee_id;
        const data = body.data;
        const task = await (0, database_config_js_1.default) `
      INSERT INTO employee_tasks 
      (employee_id, project_name, task_title, description)
      VALUES (
        ${employee_id},
        ${data.project_name},
        ${data.task_title},
        ${data.description || null}
      )
      RETURNING *
    `;
        return apiResponse_js_1.default.success(res, "Daily task added", {
            task: task[0]
        }, 200);
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.createDailyTask = createDailyTask;
const getAttendance = async (req, res) => {
    const user_id = req.user?.user_id;
    if (!user_id) {
        return apiResponse_js_1.default.error(res, "Unauthorized", 401);
    }
    try {
        const body = (0, validateFields_js_1.validateFields)(req.query, ["filter", "start", "end"]);
        const condition = (0, commonFilter_service_js_1.buildDateFilter)(body.data?.filter, body.data?.start, body.data?.end, "check_in");
        const attendance = await (0, database_config_js_1.default) `
      SELECT 
       u.employee_id,
       a.attendance_date, a.check_in, a.check_out, a.total_hours, a.status
      FROM users u
      JOIN attendance a ON u.employee_id = a.employee_id
      WHERE 1=1
      AND u.user_id = ${user_id}
      ${condition}
      ORDER BY a.check_in DESC
    `;
        return apiResponse_js_1.default.success(res, "Attendance fetched", attendance);
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getAttendance = getAttendance;
const getTeamDetails = async (req, res) => {
    const user_id = req.user?.user_id;
    if (!user_id) {
        return apiResponse_js_1.default.error(res, "Unauthorized", 401);
    }
    try {
        const user = await (0, database_config_js_1.default) `
            SELECT employee_id
            FROM users
            WHERE user_id = ${user_id}
            LIMIT 1
        `;
        if (!user.length || !user[0].employee_id) {
            return apiResponse_js_1.default.error(res, "Employee not linked with user", 404);
        }
        const employee_id = user[0].employee_id;
        const teams = await (0, database_config_js_1.default) `
            SELECT
                tm.team_member_id, tm.role, tm.joined_at,
                tm.left_at, tm.status AS member_status,

                t.team_id, t.team_name, t.project_name,
                t.description, t.start_date, t.end_date,
                t.status AS team_status

            FROM team_members tm

            INNER JOIN teams t
            ON t.team_id = tm.team_id

            WHERE tm.employee_id = ${employee_id}
            AND tm.status = 'Active'
        `;
        return apiResponse_js_1.default.success(res, "Teams fetched successfully", teams, 200);
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Something went wrong", 500);
    }
};
exports.getTeamDetails = getTeamDetails;
