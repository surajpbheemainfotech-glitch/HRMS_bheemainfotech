"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDocumentByEmployeeId = exports.removeEmployeeDocument = exports.uploadEmployeeDocument = exports.finalizeInterview = exports.getAllInterviews = exports.scheduleInterview = exports.getapplicants = exports.getBirthdays = exports.createAnnouncement = exports.getDashboardSummary = exports.updateLeaveStatus = exports.getPendingLeaveRequests = exports.updateRequestStatus = exports.getAllRequests = exports.addEmployee = void 0;
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const apiResponse_js_1 = __importDefault(require("../../utilis/apiResponse.js"));
const validateFields_js_1 = require("../../utilis/validateFields.js");
const audit_logs_js_1 = require("../../utilis/audit.logs.js");
const cloud_config_js_1 = __importDefault(require("../../config/cloud.config.js"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const hr_service_js_1 = require("./hr.service.js");
//employees
const addEmployee = async (req, res) => {
    try {
        const Access_id = req.user?.user_id;
        if (!Access_id) {
            return apiResponse_js_1.default.error(res, "Access denied.", 400);
        }
        const requiredFields = [
            "first_name", "last_name", "email", "phone", "password",
            "hire_date", "employee_type", "job_title", "department_id",
            "date_of_birth", "profile_image", "profile_public_key",
        ];
        if (req.body.employee_type === "EMPLOYEE") {
            requiredFields.push("salary");
        }
        if (req.body.employee_type === "INTERN") {
            requiredFields.push("internship_type");
            if (req.body.internship_type === "PAID") {
                requiredFields.push("stipend");
            }
        }
        const result = (0, validateFields_js_1.validateFields)(req.body, requiredFields);
        if (result.error) {
            return apiResponse_js_1.default.error(res, result.error, 400);
        }
        const data = result.data;
        if (data.employee_type === "EMPLOYEE") {
            data.stipend = null;
            data.internship_type = null;
        }
        if (data.employee_type === "INTERN" &&
            data.internship_type === "PAID" &&
            (!data.stipend || data.stipend <= 0)) {
            return apiResponse_js_1.default.error(res, "Valid stipend is required for paid interns", 400);
        }
        const existing = await (0, database_config_js_1.default) `
      SELECT employee_id
      FROM employees
      WHERE email = ${data.email}
    `;
        if (existing.length > 0) {
            return apiResponse_js_1.default.error(res, "Email already exists", 400);
        }
        const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
        const employeeId = await (0, hr_service_js_1.add_as_employee)(data, Access_id);
        let internId = null;
        if (data.employee_type === "INTERN") {
            internId = await (0, hr_service_js_1.add_as_intern)(data, employeeId);
        }
        const role_id = await (0, hr_service_js_1.mapRole)(data.employee_type, data.department_id);
        await (0, database_config_js_1.default) `
      INSERT INTO users (
        employee_id, email, password_hash, role_id
      )
      VALUES (
        ${employeeId}, ${data.email}, ${hashedPassword}, ${role_id}
      )
    `;
        await (0, database_config_js_1.default) `
      INSERT INTO leave_balances (
        employee_id, leave_type_id, remaining_days
      )
      SELECT
        ${employeeId}, leave_type_id, max_days_per_year
      FROM leave_types
    `;
        await (0, audit_logs_js_1.createAuditLog)(Access_id, "ADD_EMPLOYEE", "employee, intern, leave", employeeId);
        return apiResponse_js_1.default.success(res, "Employee added successfully", {
            employee_id: employeeId,
            intern_id: internId,
        });
    }
    catch (err) {
        console.error("ERROR:", err);
        console.error("STACK:", err.stack);
        return apiResponse_js_1.default.error(res, err.message || "Server error.", 500);
    }
};
exports.addEmployee = addEmployee;
const getAllRequests = async (req, res) => {
    try {
        const { type } = req.query;
        let requests;
        if (!type || type === "all") {
            requests = await (0, database_config_js_1.default) `
        SELECT r.*, e.first_name, e.last_name
        FROM employee_requests r
        JOIN employees e ON r.employee_id = e.employee_id
        ORDER BY r.created_at DESC
      `;
        }
        else {
            requests = await (0, database_config_js_1.default) `
        SELECT r.*, e.first_name, e.last_name
        FROM employee_requests r
        JOIN employees e ON r.employee_id = e.employee_id
        WHERE LOWER(r.type) = LOWER(${type})
        ORDER BY r.created_at DESC
      `;
        }
        return apiResponse_js_1.default.success(res, "All requests fetched", { requests });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getAllRequests = getAllRequests;
const updateRequestStatus = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const { request_id } = req.params;
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Acess denied", 401);
        }
        const body = (0, validateFields_js_1.validateFields)(req.body, ["status", "response"]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        const updated = await (0, database_config_js_1.default) `
      UPDATE employee_requests
      SET 
        status = ${data.status},
        response = ${data.response || null},
        handled_by = ${userId},
        updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ${request_id}
      RETURNING *
    `;
        await (0, audit_logs_js_1.createAuditLog)(userId, "UPDATED_EMPLOYEE_REQUEST", "employee_requests", Number(request_id));
        return apiResponse_js_1.default.success(res, "Request updated", {
            request: updated[0]
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.updateRequestStatus = updateRequestStatus;
const getPendingLeaveRequests = async (req, res) => {
    try {
        const leaves = await (0, database_config_js_1.default) `
      SELECT 
        l.leave_id, l.employee_id, l.start_date, l.end_date,
        l.total_days, l.reason, l.status, l.applied_at,
        e.first_name, e.last_name
      FROM leaves l
      JOIN employees e ON l.employee_id = e.employee_id
      WHERE l.status = 'pending'
      ORDER BY l.applied_at DESC
    `;
        return apiResponse_js_1.default.success(res, "Pending leave requests fetched", {
            count: leaves.length,
            data: leaves
        });
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getPendingLeaveRequests = getPendingLeaveRequests;
const updateLeaveStatus = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const { leave_id } = req.params;
        const { status } = req.body;
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        if (!["approved", "rejected"].includes(status)) {
            return apiResponse_js_1.default.error(res, "Invalid status", 400);
        }
        const leaveData = await (0, database_config_js_1.default) `
      SELECT employee_id, leave_type_id, total_days, status
      FROM leaves
      WHERE leave_id = ${leave_id}
    `;
        if (leaveData.length === 0) {
            return apiResponse_js_1.default.error(res, "Leave not found", 404);
        }
        const leave = leaveData[0];
        if (leave.status !== "pending") {
            return apiResponse_js_1.default.error(res, "Leave already processed", 400);
        }
        if (status === "approved") {
            const balance = await (0, database_config_js_1.default) `
        SELECT remaining_days
        FROM leave_balances
        WHERE employee_id = ${leave.employee_id}
        AND leave_type_id = ${leave.leave_type_id}
      `;
            if (balance.length === 0 ||
                balance[0].remaining_days < leave.total_days) {
                return apiResponse_js_1.default.error(res, "Insufficient leave balance", 400);
            }
            await (0, database_config_js_1.default) `
        UPDATE leave_balances
        SET 
          remaining_days = remaining_days - ${leave.total_days},
          updated_at = CURRENT_TIMESTAMP
        WHERE employee_id = ${leave.employee_id}
        AND leave_type_id = ${leave.leave_type_id}
      `;
        }
        const updatedLeave = await (0, database_config_js_1.default) `
      UPDATE leaves
      SET 
        status = ${status},
        approved_by = ${userId},
        approved_at = CURRENT_TIMESTAMP
      WHERE leave_id = ${leave_id}
      RETURNING *
    `;
        await (0, audit_logs_js_1.createAuditLog)(userId, "UPDATE_LEAVE_STATUS", "leaves", Number(leave_id));
        return apiResponse_js_1.default.success(res, "Leave status updated", {
            leave: updatedLeave[0]
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.updateLeaveStatus = updateLeaveStatus;
//hr 's tasks
const getDashboardSummary = async (req, res) => {
    try {
        const [employeeRes, interviewRes, attendanceRes, requestRes] = await Promise.all([
            (0, database_config_js_1.default) `
        SELECT COUNT(*)::int AS total
        FROM employees
        WHERE job_title != 'Super Admin'
        AND job_title != 'Admin';
        `,
            (0, database_config_js_1.default) `
        SELECT 
          COUNT(*) FILTER (WHERE status = 'scheduled')::int AS scheduled,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
          COUNT(*)::int AS total
        FROM interviews
      `,
            (0, database_config_js_1.default) `
          SELECT
            COUNT(DISTINCT e.employee_id)::int                                    AS total,
            COUNT(DISTINCT a.employee_id)::int                                    AS present,
            (COUNT(DISTINCT e.employee_id) - COUNT(DISTINCT a.employee_id))::int  AS absent
          FROM employees e
          LEFT JOIN users u     ON u.employee_id = e.employee_id
          LEFT JOIN roles r     ON r.role_id = u.role_id
          LEFT JOIN attendance a
          ON  a.employee_id = e.employee_id
          AND DATE(a.check_in) = CURRENT_DATE
          WHERE LOWER(r.name) NOT IN ('admin', 'super_admin')
        `,
            (0, database_config_js_1.default) `
        SELECT COUNT(*)::int AS total
        FROM employee_requests
        WHERE status = 'pending'
      `
        ]);
        return apiResponse_js_1.default.success(res, "Dashboard summary", {
            employees: employeeRes[0]?.total || 0,
            interviews: {
                scheduled: interviewRes[0]?.scheduled || 0,
                completed: interviewRes[0]?.completed || 0,
                total: interviewRes[0]?.total || 0,
            },
            attendance: {
                present: attendanceRes[0]?.present || 0,
                absent: attendanceRes[0]?.absent || 0,
                total: attendanceRes[0]?.total || 0,
            },
            requests: requestRes[0]?.total || 0,
        }, 200);
    }
    catch (error) {
        console.log(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getDashboardSummary = getDashboardSummary;
const createAnnouncement = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const body = (0, validateFields_js_1.validateFields)(req.body, ["title", "message", "expires_at", "target_roles"]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        const result = await (0, database_config_js_1.default) `
      INSERT INTO announcements (title, message, announced_by, expires_at, target_role)
      VALUES (${data.title}, ${data.message}, ${userId}, ${data.expires_at}, ${data.target_role})
      RETURNING *
    `;
        const announcementId = result[0].announcement_id;
        await (0, audit_logs_js_1.createAuditLog)(userId, "CREATE_ANNOUNCEMENT", "announcements", announcementId);
        return apiResponse_js_1.default.success(res, "Announcement created", {
            announcement: result[0]
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error .", 500);
    }
};
exports.createAnnouncement = createAnnouncement;
const getBirthdays = async (req, res) => {
    try {
        const Access_id = req.user?.user_id;
        if (!Access_id) {
            return apiResponse_js_1.default.error(res, "Access denied", 400);
        }
        const birthdays = await (0, database_config_js_1.default) `
        SELECT employee_id, first_name, last_name, date_of_birth
        FROM employees
        WHERE 
        EXTRACT(DAY FROM date_of_birth) = EXTRACT(DAY FROM CURRENT_DATE)
        AND EXTRACT(MONTH FROM date_of_birth) = EXTRACT(MONTH FROM CURRENT_DATE)
    `;
        return apiResponse_js_1.default.success(res, "Today's birthdays", {
            count: birthdays.length,
            birthdays
        });
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getBirthdays = getBirthdays;
const getapplicants = async (req, res) => {
    const Access_id = req.user?.user_id;
    if (!Access_id) {
        return apiResponse_js_1.default.error(res, "Access denied", 400);
    }
    try {
        const applicants = await (0, database_config_js_1.default) `SELECT
      application_id, application_type, full_name, email, phone,
      current_company, experience, expected_salary, notice_period,
       resume_url, cover_letter, created_at AS applied_at
       FROM job_applications`;
        return apiResponse_js_1.default.success(res, applicants, 200);
    }
    catch (error) {
        return apiResponse_js_1.default.error(res, "Internal server error", 500);
    }
};
exports.getapplicants = getapplicants;
const scheduleInterview = async (req, res) => {
    try {
        const body = (0, validateFields_js_1.validateFields)(req.body, [
            "candidate_name", "job_id", "interview_type", "interview_mode",
            "interviewer_id", "scheduled_at", "status", "location", "candidate_email"
        ]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        const interview = await (0, database_config_js_1.default) `
      INSERT INTO interviews (
        candidate_name,
        candidate_email,
        job_id,
        interview_type,
        interview_mode,
        interviewer_id,
        scheduled_at,
        status,
        location
      )
      VALUES (
        ${data.candidate_name},
        ${data.job_id},
        ${data.interview_type},
        ${data.interview_mode},
        ${data.interviewer_id},
        ${data.scheduled_at},
        ${data.status},
        ${data.location},
        ${data.candidate_email}
      )
      RETURNING interview_id
    `;
        return apiResponse_js_1.default.success(res, "Interview scheduled successfully", { interview_id: interview[0].interview_id }, 200);
    }
    catch (error) {
        console.log(error);
        return apiResponse_js_1.default.error(res, "Internal server error", 500);
    }
};
exports.scheduleInterview = scheduleInterview;
const getAllInterviews = async (req, res) => {
    try {
        const interviews = await (0, database_config_js_1.default) `
      SELECT 
        i.*,
        j.title AS job_title,
        e.first_name,
        e.last_name
      FROM interviews i
      LEFT JOIN jobs j ON i.job_id = j.job_id
      LEFT JOIN employees e ON i.interviewer_id = e.employee_id
      ORDER BY i.scheduled_at DESC
    `;
        return apiResponse_js_1.default.success(res, "All interviews", {
            interviews
        }, 200);
    }
    catch (error) {
        console.log(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getAllInterviews = getAllInterviews;
const finalizeInterview = async (req, res) => {
    try {
        const { interview_id } = req.params;
        console.log(req.body);
        const body = (0, validateFields_js_1.validateFields)(req.body, [
            "status",
            "started_at",
            "ended_at",
            "result",
            "feedback",
            "rating",
            "interview_mode"
        ]);
        if (body.error) {
            return apiResponse_js_1.default.error(res, body.error, 400);
        }
        const data = body.data;
        if (data.interview_mode === "Offline" && !req.body.location) {
            return apiResponse_js_1.default.error(res, "Location required for offline interview", 400);
        }
        const updated = await (0, database_config_js_1.default) `
      UPDATE interviews
      SET
        status = 'Completed',
        started_at = ${data.started_at},
        ended_at = ${data.ended_at},
        result = ${data.result},
        feedback = ${data.feedback},
        rating = ${data.rating},
        interview_mode = ${data.interview_mode},
        location = ${req.body.location || null},
        updated_at = CURRENT_TIMESTAMP
      WHERE interview_id = ${interview_id}
      AND status = 'scheduled'
      RETURNING *
    `;
        if (updated.length === 0) {
            return apiResponse_js_1.default.error(res, "Already finalized or not found", 400);
        }
        return apiResponse_js_1.default.success(res, "Interview finalized", updated[0], 200);
    }
    catch (error) {
        console.log(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.finalizeInterview = finalizeInterview;
//Document
const uploadEmployeeDocument = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const result = (0, validateFields_js_1.validateFields)(req.body, ["employee_id", "document_type", "file_public_key", "file_url"]);
        if (result.error) {
            return apiResponse_js_1.default.error(res, result.error, 400);
        }
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        const data = result.data;
        const employeeExists = await (0, database_config_js_1.default) `
      SELECT employee_id 
      FROM employees 
      WHERE employee_id = ${data.employee_id}
    `;
        if (employeeExists.length === 0) {
            return apiResponse_js_1.default.error(res, "Employee not found.", 404);
        }
        const document = await (0, database_config_js_1.default) `
      INSERT INTO documents 
      (employee_id, file_url, file_public_key, document_type) 
      VALUES (${data.employee_id}, ${data.file_url}, ${data.file_public_key}, ${data.document_type})
      RETURNING document_id, employee_id, file_url, file_public_key, document_type, uploaded_at
    `;
        const documentId = document[0].document_id;
        await (0, audit_logs_js_1.createAuditLog)(userId, "UPLOAD_DOCUMENT", "documents", documentId);
        return apiResponse_js_1.default.success(res, "Document uploaded successfully.", {
            document: document[0]
        });
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.uploadEmployeeDocument = uploadEmployeeDocument;
const removeEmployeeDocument = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const { document_id } = req.params;
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        if (!document_id) {
            return apiResponse_js_1.default.error(res, "Document ID is required", 400);
        }
        const docResult = await (0, database_config_js_1.default) `
      SELECT document_id, file_public_key
      FROM documents
      WHERE document_id = ${document_id}
    `;
        if (docResult.length === 0) {
            return apiResponse_js_1.default.error(res, "Document not found", 404);
        }
        const { file_public_key } = docResult[0];
        if (file_public_key) {
            await cloud_config_js_1.default.uploader.destroy(file_public_key, {
                resource_type: "raw",
            });
        }
        await (0, database_config_js_1.default) `
      DELETE FROM documents
      WHERE document_id = ${document_id}
    `;
        await (0, audit_logs_js_1.createAuditLog)(userId, "DELETE_DOCUMENT", "documents", Number(document_id));
        return apiResponse_js_1.default.success(res, "Document deleted successfully");
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.removeEmployeeDocument = removeEmployeeDocument;
const getDocumentByEmployeeId = async (req, res) => {
    try {
        const userId = req.user?.user_id;
        const { employee_id } = req.params;
        if (!userId) {
            return apiResponse_js_1.default.error(res, "Unauthorized", 401);
        }
        if (!employee_id) {
            return apiResponse_js_1.default.error(res, "Employee ID is required", 400);
        }
        const documents = await (0, database_config_js_1.default) `
      SELECT 
        d.document_id,
        d.file_url,
        d.file_public_key,
        d.uploaded_at,
        e.employee_id,
        e.first_name,
        e.phone
      FROM documents d
      JOIN employees e ON d.employee_id = e.employee_id
      WHERE d.employee_id = ${employee_id}
      ORDER BY d.uploaded_at DESC
    `;
        if (documents.length === 0) {
            return apiResponse_js_1.default.success(res, "No documents found", []);
        }
        return apiResponse_js_1.default.success(res, "Documents fetched successfully", documents);
    }
    catch (error) {
        console.error(error);
        return apiResponse_js_1.default.error(res, "Server error", 500);
    }
};
exports.getDocumentByEmployeeId = getDocumentByEmployeeId;
